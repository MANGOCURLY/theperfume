// 벽, 아치, 햇빛, 매장 조명을 그리는 부분. 문구나 링크는 index.html에 있습니다.
window.Wall = (() => {
const COMMON = `
precision highp float;
varying vec2 P;
uniform vec2 cam, eye, S;
uniform float dpr, F, sunOn, seed, py;
uniform vec4 sx;   // 창빛: 시작 x, 창 간격, 창 폭, 창살 두께
uniform vec4 sy;   // 창빛: 위, 기울기, 높이, 번짐
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float band(float x,float a,float b,float s){return smoothstep(a-s,a+s,x)*(1.-smoothstep(b-s,b+s,x));}
float sunAt(vec2 w,float z){
  float q=w.x-sx.x,k=floor(q/sx.y),u=q-k*sx.y;
  float v=w.y-(sy.x+sy.y*u); v-=floor(v/py+.12)*py;
  float s=sy.w*(.55+1.1*clamp(u/sx.z,0.,1.))+z*.09;
  float m=band(u,s,sx.z-s,s)*band(v,0.,sy.z,s*1.25);
  float c=abs(u-sx.z*.5);
  m*=mix(1.,smoothstep(sx.w-s*.75,sx.w+s*.75,c),.9*clamp(1.6-s/sx.w*.5,0.,1.));
  float r=abs(v-sy.z*.5);
  m*=mix(1.,smoothstep(sx.w-s*.85,sx.w+s*.85,r),.85*clamp(1.6-s/sx.w*.5,0.,1.));
  return m*sunOn;
}
vec4 outc(vec3 c,float a){
  c=pow(max(c,0.),vec3(1./2.2));
  c+=(hash(gl_FragCoord.xy+seed)-.5)/255.*1.6;
  return vec4(max(c,0.)*a,a);
}
const vec3 AMB=vec3(.722,.717,.706);
const vec3 SUN=vec3(.410,.398,.376);
`;
const BOX = `
uniform vec4 box; uniform float R;   // 아치: 가운데 x, 위, 아래, 반폭, 모서리
float arch(vec2 p){vec2 v=vec2(abs(p.x-box.x)-(box.w-R),box.y+R-p.y);float d=length(max(v,0.))+min(max(v.x,v.y),0.)-R;return max(d,p.y-box.z);}
`;
// 회벽과 벽에 새긴 이름
const WALL = COMMON + `
uniform sampler2D txt; uniform vec4 tr; uniform float spread, th;
float sd(vec2 w){vec2 u=(w-tr.xy)/tr.zw; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) return -spread; return (texture2D(txt,u).r-.5)*2.*spread;}
void main(){
  vec2 w=P+cam;
  float n=vn(w*.011)*.6+vn(w*.031+7.)*.4;
  float g=hash(floor(gl_FragCoord.xy)+.5)-.5;
  float alb=.84+.016*(n-.5)+.012*g;
  float sun=sunAt(w,0.), sun0=sun;
  float d=sd(w), e=0.;
  if(d>-spread*.98){
    float inn=smoothstep(-.5/dpr,.5/dpr,d);
    float j=hash(gl_FragCoord.xy+3.1), sh=0.;
    for(int i=0;i<14;i++){float t=(float(i)+j)/14.;float h=t*th;float b=.30+h*.16;sh=max(sh,smoothstep(-b,b,-sd(w-S*h)));}
    float ao=0.;for(int i=0;i<4;i++){float t=(float(i)+.5)*.25;ao+=smoothstep(-th*.55*t-.4,th*.55*t+.4,-sd(w-vec2(.10,.75)*th*t));}
    float edge=exp(-max(d,0.)/(th*.42));
    sun*=mix(1.,1.-sh,inn);
    alb*=1.-inn*(.17+.12*ao+.25*edge);
    vec2 q=vec2(1./dpr,0.);
    vec2 gr=vec2(sd(w+q.xy)-sd(w-q.xy),sd(w+q.yx)-sd(w-q.yx))*dpr*.5;
    e=-dot(gr,normalize(S))*exp(-pow((d-.35)/(.60+.45/dpr),2.));
  }
  vec3 c=alb*(AMB+SUN*sun);
  c*=1.+e*(.10+.20*sun0);
  gl_FragColor=outc(c,1.);
}`;
// 벽을 파낸 아치. kind 0 석고상 자리, 1 사진, 2 매장으로 들어가는 문
const ARCH = COMMON + BOX + `
uniform float D, kind;
uniform sampler2D img, nrm; uniform vec4 crop, st;   // st: 석고상 가운데 x, 아래, 크기, 깊이
void main(){
  vec2 w=P+cam, c0=cam+eye;
  float d0=arch(w);
  float a=1.-smoothstep(-.6/dpr,.6/dpr,d0);
  vec2 ray=(w-c0)/F, pb=w+ray*D; vec3 col=vec3(0.);
  vec2 uv=(pb-vec2(box.x-box.w,box.y))/vec2(box.w*2.,box.z-box.y); uv=crop.xy+uv*crop.zw;
  float T=texture2D(img,uv).r;
  if(d0>2.) discard;
  float g=hash(floor(gl_FragCoord.xy)+.5)-.5;
  float db=arch(pb), back=1.-smoothstep(-.55/dpr,.55/dpr,db); vec3 side=vec3(0.);
  if(back>0.){
    float dist=max(-db,0.);
    vec2 pw=pb-S*D; float soft=D*.10;
    float lit=(1.-smoothstep(-soft,soft,arch(pw)))*sunAt(pw,D);
    float ao=1.-.42*exp(-dist/(D*.42))-.10*exp(-dist/(D*1.6));
    ao*=1.-.18*exp(-max(pb.y-box.y,0.)/(D*1.4));
    if(kind<.5){
      float alb=.335+.010*(vn(pb*.02)-.5)+.008*g;
      if(st.z>0.){
        vec2 o=vec2(st.x-st.z*.5,st.y-st.z*.952);
        vec2 su=(pb-S*(D-st.w)-o)/st.z; float sh=0.;
        if(su.x>0.&&su.x<1.&&su.y>0.&&su.y<.999) sh=texture2D(nrm,su).b;
        lit*=1.-smoothstep(.30,.72,sh)*.96;
        vec2 s2=(pb-vec2(0.,D*.10)-o)/st.z; float so=0.;
        if(s2.x>0.&&s2.x<1.&&s2.y>0.&&s2.y<.999) so=texture2D(nrm,s2).b;
        ao*=1.-.30*so;
      }
      col=alb*(AMB*ao+SUN*1.15*lit);
    }else{
      float L=pow(T,2.2); L*=1.+.05*g; L+=.004*g;
      col=L*(vec3(1.06)*mix(1.,ao,.72)+vec3(.34,.33,.315)*lit);
    }
  }
  if(back<1.){
    float lo=0.,hi=D; for(int i=0;i<9;i++){float m=(lo+hi)*.5; if(arch(w+ray*m)<0.) lo=m; else hi=m;}
    vec2 q=w+ray*lo; vec2 e=vec2(.6,0.);
    vec2 n=-normalize(vec2(arch(q+e.xy)-arch(q-e.xy),arch(q+e.yx)-arch(q-e.yx))+1e-5);
    vec3 l=normalize(vec3(S,1.));
    float nl=max(0.,-dot(l.xy,n));
    vec2 pw=q-S*lo; float soft=.8+lo*.10;
    float lit=(1.-smoothstep(-soft,soft,arch(pw)))*sunAt(pw,lo);
    float up=max(0.,-n.y), dn=max(0.,n.y);
    float amb=(.80+.16*up-.20*dn)*(1.-.46*lo/D);
    float alb=mix(.80,.60,kind<.5?.55:0.)+.012*g;
    if(kind<.5&&up>.5&&st.z>0.){float dx=(q.x-st.x-st.z*.02)/(st.z*.30),dz=(lo-st.w)/(D*.34);amb*=1.-.55*exp(-pow(dx,4.)-dz*dz);float zz=lo-st.w;float fx=q.x-S.x*zz;lit*=1.-step(0.,zz)*exp(-pow((fx-st.x-st.z*.02)/(st.z*.27),6.));}
    side=alb*(AMB*amb+SUN*2.1*nl*lit);
  }
  if(kind>1.5){ gl_FragColor=vec4(outc(side,1.).rgb*(1.-back),1.-back+back*.34*st.w*exp(-max(-db,0.)/(D*.55)))*a; return; }
  col=mix(side,col,back);
  if(kind<.5&&st.z>0.){
    vec2 p=w+ray*st.w; vec2 u=(p-vec2(st.x-st.z*.5,st.y-st.z*.952))/st.z;
    if(u.x>.002&&u.x<.998&&u.y>.002&&u.y<.955&&p.y<st.y){
      float al=smoothstep(.12,.88,texture2D(img,vec2(.5+u.x*.5,u.y)).r);
      float L=pow(texture2D(img,vec2(u.x*.5,u.y)).r,2.2);
      vec2 nxy=texture2D(nrm,u).rg*2.-1.; float nz=sqrt(max(0.,1.-dot(nxy,nxy)));
      float ndl=dot(vec3(nxy,nz),normalize(vec3(-S,1.05)));
      vec2 pw=p-S*st.w; float soft=st.w*.10+1.;
      float lit=(1.-smoothstep(-soft,soft,arch(pw)))*sunAt(pw,st.w*.5);
      float amb=.80+.16*nz-.10*nxy.y;
      amb*=1.-.20*smoothstep(.70,.955,u.y);
      L=pow(L,1.18); float side=clamp(.32+.62*ndl,0.,1.2);
      vec3 sc=L*(AMB*(.70+.42*side)*amb*1.22+SUN*1.62*lit*smoothstep(.10,1.02,ndl));
      sc*=1.+.02*g;
      col=mix(col,sc,al);
    }
  }
  if(d0>-3.5){
    vec2 gA=vec2(arch(w+vec2(.5,0.))-arch(w-vec2(.5,0.)),arch(w+vec2(0.,.5))-arch(w-vec2(0.,.5)));
    col+=exp(-pow((d0+.7)/.75,2.))*dot(normalize(gA+1e-5),normalize(S))*(.05+.10*sunAt(w,0.));
  }
  gl_FragColor=outc(col,a);
}`;
// 매장 사진. 시간에 따라 창빛이 옮겨 가고 저녁에는 천장 조명이 켜짐
const ROOM = COMMON + BOX + `
uniform sampler2D room, mask;
uniform vec4 view;   // 사진 위치: 왼쪽 위 좌표, 배율, 전체 밝기
uniform vec4 lit;    // 바깥빛, 햇빛, 조명
float lamp(vec2 w,vec3 l,float c0,float c1){vec3 d=vec3(w-l.xy,l.z);float r=length(d);float c=max(d.y,0.)/r;return smoothstep(c0,c1,c)*l.z*l.z*l.z/(r*r*r);}
void main(){
  float a=1.-smoothstep(-.6/dpr,.6/dpr,arch(P));
  vec2 q=view.xy+P*view.z, uv=q/vec2(2232.,1601.);
  float L=pow(texture2D(room,uv).r,2.2);
  vec3 m=texture2D(mask,uv).rgb;
  if(a<=0.) discard;
  float k=(6855.-q.x)/5739.; vec2 w=vec2(q.x-1116.,q.y-1075.)/k;   // 벽면 좌표
  float wall=smoothstep(.40,.60,m.r), inn=smoothstep(-1.,1.,(m.g-.5)*180.), jamb=smoothstep(.4,.6,m.b), up=(1.-wall)*(1.-inn);
  vec3 E=AMB*1.40*lit.x*(1.+.20*inn);
  E+=SUN*1.30*lit.y*sunAt(w,0.)*wall;
  E+=SUN*2.6*lit.y*sunAt(vec2(611.,w.y),0.)*jamb;
  float pool=lamp(w,vec3(97.,-540.,358.),.60,.96)*8.6+lamp(w,vec3(1190.,-540.,400.),.66,.97)*7.4;
  float dl=length((q-vec2(1547.,441.))*vec2(1.,1.9));
  float K=pool*wall+.035*wall+(.030+.085*smoothstep(-300.,500.,w.y))*inn+pool*.36*jamb;
  K+=up*(.045+2.1*exp(-dl*dl/900.)+.44*exp(-dl/130.)+.10*smoothstep(700.,0.,q.y));
  E+=vec3(1.,.986,.962)*lit.z*K;
  vec3 c=L*E*view.w;
  c=c/(1.+max(c-.72,0.)*.55);
  gl_FragColor=outc(c,a);
}`;
const VS=`attribute vec2 a;uniform vec4 rect;uniform vec2 res;varying vec2 P;void main(){vec2 p=mix(rect.xy,rect.zw,a);P=p;gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0.,1.);}`;

function painter(cv){
  const o={alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'};
  const gl=cv.getContext('webgl2',o)||cv.getContext('webgl',o); if(!gl) throw Error('no webgl');
  const two=!!gl.createVertexArray, aniso=gl.getExtension('EXT_texture_filter_anisotropic');
  const buf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  const prog=fs=>{
    const p=gl.createProgram();
    for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
    gl.bindAttribLocation(p,0,'a'); gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const u={}; for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){const a=gl.getActiveUniform(p,i);u[a.name]=[gl.getUniformLocation(p,a.name),a.type]}
    return {p,u};
  };
  let cur=null;
  const T={cv,gl,W:0,H:0,dpr:1,
    prog,
    use(p){if(cur!==p){gl.useProgram(p.p);cur=p}return T},
    set(o){for(const k in o){const e=cur.u[k];if(!e)continue;const v=o[k];switch(e[1]){case gl.FLOAT:gl.uniform1f(e[0],v);break;case gl.FLOAT_VEC2:gl.uniform2f(e[0],v[0],v[1]);break;case gl.FLOAT_VEC4:gl.uniform4f(e[0],v[0],v[1],v[2],v[3]);break;case gl.SAMPLER_2D:gl.uniform1i(e[0],v)}}return T},
    tex(im,{rgb=false,mip=false}={}){
      const x=gl.createTexture(), f=rgb?gl.RGB:gl.LUMINANCE; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,x);
      gl.texImage2D(gl.TEXTURE_2D,0,f,f,gl.UNSIGNED_BYTE,im);
      for(const k of ['WRAP_S','WRAP_T'])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      if(mip&&two){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,2)}
      else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      return x},
    bind(a,b){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,a);if(b){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,b)}return T},
    size(w,h,d){const x=Math.round(w*d),y=Math.round(h*d);if(cv.width!==x||cv.height!==y){cv.width=x;cv.height=y;gl.viewport(0,0,x,y)}T.W=w;T.H=h;T.dpr=d},
    blend(on){on?gl.enable(gl.BLEND):gl.disable(gl.BLEND);return T},
    quad(){gl.drawArrays(gl.TRIANGLE_STRIP,0,4);return T}};
  return T;
}
return {painter,WALL,ARCH,ROOM};
})();
