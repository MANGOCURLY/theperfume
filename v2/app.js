// 화면 움직임과 버튼. 문구와 링크는 index.html에 있습니다.
(() => {
const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>[...p.querySelectorAll(s)];
const root=document.documentElement, still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t, ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const home=$('#home'), pin=$('.pin',home), inside=$('.inside'), room=$('#interior'), notice=$('#people'), bar=$('#bar');
const photos=$$('.rail li:not(.bust) img'), N=photos.length+1, S=[.62,.86];   // N번째 아치가 Designer 자리
const folk=$('#people'), bust=$('#bust');
const caps=$$('.vinyl>div'), ticks=$$('.clock li');
let W=0,H=0,LH=0,wide=false,M={},Y={}, A=null,B=null, q=1;
let cam=0,ex=0,ey=0,px=0,py=0,intro=still?1:0,t0=0;

/* 1. 자리 계산 */
function layout(){
  W=root.clientWidth; H=pin.clientHeight; LH=$('#wall').clientHeight||H; wide=W>H*1.05;
  const css=getComputedStyle(bar), m=parseFloat(css.paddingLeft), cut=parseFloat(css.paddingTop)||0, K=.0403;   // K: 새긴 글자 그림의 여백
  const signW=wide?Math.min(W*.44,H*.8):Math.min(W-m*2,H*.5), k=signW/(1-2*K), sy=wide?H*.30:(W<600?82:96)+cut;
  M={m,aw:wide?Math.min(W*.255,H*.46):Math.min(W*.72,H*.46),k,signEnd:m+signW,tr:[m-k*K,sy-k*K,k,k*505/1400],spread:45.17/1400*k,th:signW*.020};
  M.gap=wide?Math.min(W*.36,H*.62):Math.min(W*.935-m,M.aw*1.34); M.first=wide?W*.68:m+M.aw/2;
  M.top=wide?H*.15:84+cut; M.bot=wide?H*.86:H-88; M.top0=wide?M.top:sy+k*.28+34;
  M.D=M.aw*.32; M.R=M.aw*.31; M.F=Math.max(W,H)*(wide?.92:1.02);
  const sz=Math.min((M.bot-M.top0)*1.02,M.aw*1.62); M.st=[M.first+sz*.03,M.bot,sz,M.D*.45];
  M.walk=Math.round((N)*(wide?Math.min(M.gap*.62,H*.42):Math.min(W*.8,H*.46)));
  M.enter=Math.round(H*.95); M.day=Math.round(H*(wide?2.2:2.5));
  M.dw=wide?Math.min(W*.17,H*.36):Math.min(W*.36,H*.3); M.dt=H*.17;          // 매장으로 들어가는 문
  M.zmax=Math.max(.53*W/(1-.18*W/M.F)/M.dw,LH/(H*.43)/1.05);              // 문이 화면보다 커질 때까지 다가감
  root.style.setProperty('--walk',M.walk+'px'); root.style.setProperty('--enter',M.enter+'px'); root.style.setProperty('--day',M.day+'px');
  M.cap=caps.map(c=>{const i=+c.dataset.at,lead=wide&&!i;return {i,x:lead?m:M.first+i*M.gap-M.aw/2,y:lead?M.bot-54:M.bot+15}});
  const at=e=>e.getBoundingClientRect().top+scrollY;
  Y={home:at(home),inside:at(inside),about:at($('#about')),room:at(room),notice:at(notice),end:at($('.arcade')),h:{}};
  for(const n of ['about','people','notice','price','map']) Y.h[n]=at($('#'+n+' h2'))-Math.max(bar.offsetHeight+64,H*.15);   // 제목이 위쪽 줄에 가리지 않는 자리
  Y.folk=[at(folk),folk.offsetHeight];
  M.wy=H+(Y.room-Y.inside); const p=H*1.35, n=Math.round(M.wy/p); M.py=p; M.par=(M.wy-n*p)/(M.wy-H);
  const d=devicePixelRatio||1, most=wide?5.2e6:3e6; M.q=Math.min(d,wide?2:2.6,Math.sqrt(most/(W*LH)));
  resize();
}
const resize=()=>{const d=Math.max(1,M.q*q); A&&A.size(W,LH,d); B&&B.size(W,LH,d); need=true};

/* 2. 빛: 아주 천천히 흐르고, 구름이 지나가듯 옅어졌다 돌아옴 */
function light(now){
  const t=still?0:(now-t0)/1000, a=1-Math.pow(1-intro,3), c=still?1:1-.42*ss(.35,1,Math.sin(t*.27-1.2)*.6+Math.sin(t*.11+.4)*.4);
  return {S,sunOn:a*c,seed:1.3,py:M.py,
    sx:[(wide?W*.235:-W*.30)+t*3+cam*.16-(1-a)*W*.20,H*(wide?1.55:1.28),H*(wide?.80:.70),H*.012],
    sy:[H*(wide?-.16:-.30)+H*.02*Math.sin(t*.05),.52,H*(wide?.95:.92),H*.020]};
}

/* 3. 벽을 따라 걷기. 아치 앞마다 잠깐 머묾 */
const walk=u=>{const x=u*N,i=Math.floor(x),f=x-i,hold=still?0:wide?.5:.8;return (i+f-hold*Math.sin(Math.PI*2*f)/(Math.PI*2))*M.gap};
// 아치에 가려질 벽은 그리지 않음 (빈칸 목록: 왼쪽, 오른쪽, 위, 아래)
function bricks(P,holes){
  const t=Math.max(0,...holes.map(h=>h[2])), b=Math.min(LH,...holes.map(h=>h[3]));
  if(!holes.length||b-t<20){P.set({rect:[0,0,W,LH]}).quad();return}
  P.set({rect:[0,0,W,t]}).quad(); if(b<LH)P.set({rect:[0,b,W,LH]}).quad();
  let x=0; for(const h of holes){if(h[0]>x)P.set({rect:[x,t,h[0],b]}).quad();x=Math.max(x,h[1])} if(x<W)P.set({rect:[x,t,W,b]}).quad();
}
function drawWall(L){
  const c={res:[W,LH],cam:[cam,0],eye:[W*(.5+ex*.10),H*(.52+ey*.08)],dpr:A.dpr,F:M.F,...L};
  const see=[]; for(let i=0;i<=N;i++){const x=M.first+i*M.gap;if(x+M.aw/2>cam-4&&x-M.aw/2<cam+W+4)see.push(i)}
  A.blend(false).use(A.wall).bind(A.sign).set({...c,txt:0,tr:M.tr,spread:M.spread,th:M.th});
  bricks(A,see.map(i=>{const x=M.first+i*M.gap-cam;return [Math.floor(x-M.aw/2)+4,Math.ceil(x+M.aw/2)-4,Math.ceil((i?M.top:M.top0)+M.R)+2,Math.floor(M.bot)-4]}));
  A.blend(true).use(A.arch);
  for(const i of see){
    const x=M.first+i*M.gap,h=M.aw/2;
    const g=i&&i<N?A.hair[i-1]:null, top=i?M.top:M.top0, ar=M.aw/(M.bot-top), ia=.64;
    A.bind(g||A.statue,A.nrm).set({...c,rect:[x-h-3-cam,top-3,x+h+3-cam,M.bot+3],box:[x,top,M.bot,h],R:M.R,D:M.D,kind:g?1:0,img:0,nrm:1,
      crop:ar<ia?[(1-ar/ia)/2,0,ar/ia,1]:[0,(1-ia/ar)*.2,1,ia/ar],st:i?[0,0,0,0]:M.st}).quad();
  }
}

/* 4. 벽이 이어지다 문을 지나 매장으로. 스크롤이 곧 시간 (영업시간 11시에서 20시) */
let hour=11, flip=18, flipN=18;   // 위쪽 줄과 시각 눈금을 흰색으로 바꿀 시각
function drawRoom(L,y){
  const s=y-Y.inside, r=y-Y.room, e=clamp(r/M.enter), tt=clamp((r-M.enter)/M.day/.96), cy=H+clamp(s,0,Y.room-Y.inside), cx=N*M.gap;
  hour=11+10*tt;
  const ee=e*e*(1.6-.6*e), z=Math.exp(Math.log(M.zmax)*ee), fx=W/2, fy=H*.6, X=v=>cx+fx+(v-cx-fx)*z, V=v=>cy+fy+(v-cy-fy)*z;
  const box=[cx+W/2,V(M.wy+M.dt),V(M.wy+H*4),M.dw*z], R=M.dw*.62*z, open=e>=1;
  const c={res:[W,LH],cam:[cx,cy],eye:[W*(.5+ex*.06),H*.55],dpr:B.dpr,F:M.F,...L,py:M.py*z,
    sx:[X(L.sx[0]),L.sx[1]*z,L.sx[2]*z,L.sx[3]*z], sy:[V(L.sy[0]+M.par*(cy-H)),L.sy[1],L.sy[2]*z,L.sy[3]*z]};
  if(!open){B.blend(false).use(B.wall).bind(B.blank).set({...c,txt:0,tr:[-1e6,-1e6,1,1],spread:1,th:1}); const l=Math.floor(box[0]-cx-box[3])+4,rr=Math.ceil(box[0]-cx+box[3])-4,t=Math.ceil(box[1]-cy+R)+2; bricks(B,B.photo&&t<LH-20?[[Math.max(0,l),Math.min(W,rr),Math.max(0,t),LH]]:[])}
  if(B.photo&&(open||box[1]-cy<LH)){
    const PW=2218,PH=1601, sc=Math.max(W/PW,LH/PH)*mix(1.0,1.06,ee), vw=W/sc, vh=LH/sc, h=hour, u=ss(11,17,h);
    const beam=(X,Y0)=>Y0>100+.1014*X&&Y0<430+.0939*X;
    const pan=vw<PW*.9?mix(.10,1,still?tt:ss(0,.94,tt)):.72+ex*.3, top=Math.max(0,box[1]-cy-3);
    {const vx=clamp(pan)*(PW-vw),vy=(PH-vh)*(wide?.70:.5)+36/sc,nx=vx+(M.m+30)/sc; flip=wide&&beam(vx+vw*.1,vy)&&beam(vx+vw*.7,vy)?15.6:18; flipN=nx>790&&nx<1600?16.8:18}
    B.blend(!open).use(B.day).bind(B.photo,B.mask).set({res:[W,LH],rect:open?[0,0,W,LH]:[Math.max(0,W/2-box[3]-3),top,Math.min(W,W/2+box[3]+3),LH],cam:[0,0],S,dpr:B.dpr,sunOn:1,seed:2.1,py:1e5,room:0,mask:1,
      box:open?[W/2,-1e5,1e5,1e5]:[W/2,box[1]-cy,box[2]-cy,box[3]],R:open?10:R,
      view:[clamp(pan)*(PW-vw),(PH-vh)*(wide?.70:.5),1/sc,1-ss(20.72,20.98,h)],
      lit:[mix(.06,1,1-ss(15.9,18.7,h))*(1-.8*ss(20.5,20.9,h)),mix(1,L.sunOn,.5)*(1-ss(15.5,17.1,h)),ss(17.1,18.5,h)*(1-ss(20.55,20.9,h)),1],
      sx:[mix(-1270,80,u),6000,870,15],sy:[mix(-330,-640,u),mix(.64,.34,u),1080,17+16*u]}).quad();
  }
  if(!open){
    B.blend(true).use(B.arch).bind(B.blank,B.blank).set({...c,rect:[Math.max(0,box[0]-cx-box[3]-3),Math.max(0,box[1]-cy-3),Math.min(W,box[0]-cx+box[3]+3),LH],box,R,D:M.dw*.34*z,kind:2,img:0,nrm:1,crop:[0,0,1,1],st:[0,0,0,1-ss(.45,.98,e)]}).quad();
  }
}

/* 5. 글자, 단추, 시계 */
let lastY=-1, dirY=0;
function ui(y){
  if(root.classList.contains('flat')){const n=notice.getBoundingClientRect().top;root.classList.toggle('dt',n<40);root.classList.toggle('db',n<innerHeight-30);root.classList.toggle('end',n<innerHeight*.5);return}
  const r=y-Y.room, inRoom=r>M.enter*.93, eve=hour>18;
  caps.forEach((c,n)=>{const p=M.cap[n],d=p.i-cam/M.gap,o=clamp(d>0||!wide?1.5-Math.abs(d)*1.7:2.4+d*1.2);c.style.transform=`translate3d(${p.x-cam}px,${p.y}px,0)`;c.style.opacity=o;c.style.visibility=o?'':'hidden'});
  const on=(c,v)=>root.classList.toggle(c,!!v);
  on('past',cam>(wide?M.signEnd*.55:M.signEnd*.5)||y>Y.inside-H*.5); on('in',inRoom); on('eve',eve); on('num',hour>flipN);
  const night=y+40>=Y.notice, dark=night||(inRoom&&hour>flip&&y<Y.notice);
  on('dt',dark); if(dark!==ui.d){ui.d=dark;$('meta[name=theme-color]').content=dark?'#000000':'#cbcac8'} on('db',y+H-30>=Y.notice||(inRoom&&eve)); on('dk',y>Y.about-H*.45&&y+H<Y.end+6); on('end',y+H*.5>Y.notice);
  if(inRoom){room.style.setProperty('--t',(hour-11)/10); const n=Math.round((hour-11)*.9);   // 화면 속 빛은 10칸, 눈금은 11시부터 20시까지 9칸
    ticks.forEach((e,i)=>e.classList.toggle('on',i===n))}
  // 위쪽 줄: 글이 지나갈 때는 비켜 있다가 위로 올리면 나타남
  if(lastY>=0&&Math.abs(y-lastY)>2){dirY=y>lastY?1:-1}
  const text=(y>Y.about+H*.05&&r<-H*.2)||y>Y.notice-H+4;
  bar.classList.toggle('up',text&&dirY>0); bar.classList.toggle('solid',text);
  lastY=y;
}

/* 6. 그리기 순환. 보이는 것만, 바뀔 때만 */
let raf=0,last=0,drawn=0,need=true,slow=16,busy=false;
const wake=()=>{if(!raf){raf=requestAnimationFrame(tick)}};
function tick(now){
  raf=0; const raw=now-last, dt=Math.min(64,raw); last=now;
  const y=Math.max(0,scrollY), see=A&&y<Y.inside+2, see2=B&&y+LH>Y.inside&&y<Y.notice;
  const to=walk(clamp((y-Y.home)/M.walk)), c0=cam, k=still?1:1-Math.exp(-dt/85);
  cam+=(to-cam)*k; if(Math.abs(to-cam)<.06)cam=to;
  const e0=ex; ex+=(px-ex)*(1-Math.exp(-dt/260)); ey+=(py-ey)*(1-Math.exp(-dt/260)); if(Math.abs(px-ex)<.0008)ex=px; if(Math.abs(py-ey)<.0008)ey=py;
  if(A&&intro<1)intro=Math.min(1,intro+dt/2800);
  const move=cam!==c0||y!==lastY||ex!==e0||intro<1;
  if(y!==lastY||cam!==c0||need){ui(y);if(!A&&!B)lastY=y}
  // 느린 기기에서는 그림 해상도를 조금 낮춤
  if(busy&&move&&raw<70&&now-t0>4000){slow=slow*.95+raw*.05; if(slow>26&&M.q*q>Math.min(M.q,1.7)){q*=.84;slow=16;resize()}}
  if((see||see2)&&(move||need||(!still&&now-drawn>46))){
    const L=light(now); if(see)drawWall(L); if(see2){drawRoom(L,y);ui(y)}
    drawn=now; need=false; busy=move;
  }else busy=false;
  if(move||((see||see2)&&!still))wake();
}
addEventListener('scroll',wake,{passive:true});
if(matchMedia('(hover:hover) and (pointer:fine)').matches&&!still) addEventListener('pointermove',e=>{px=(e.clientX/W-.5)*2;py=(e.clientY/H-.5)*2;px*=.5;py*=.5;wake()},{passive:true});

// 아치 줄을 옆으로 밀어도 걸어감
const seek=c=>{let a=0,b=1;for(let i=0;i<26;i++){const m=(a+b)/2;walk(m)<c?a=m:b=m}return Math.round(Y.home+a*M.walk)};
let drag=null,glide=0,dragged=-1e4;
const slide=to=>{const a=scrollY,t=performance.now(),d=still?1:480,id=++glide,f=n=>{if(id!==glide)return;const p=clamp((n-t)/d);scrollTo({top:a+(to-a)*(1-Math.pow(1-p,3)),behavior:'instant'});if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
pin.addEventListener('pointerdown',e=>{glide++; if(!A||e.button||e.target.closest('a'))return; drag={x:e.clientX,c:walk(clamp((scrollY-Y.home)/M.walk)),v:0,lx:e.clientX,lt:e.timeStamp}});
addEventListener('pointermove',e=>{
  if(!drag)return; const dx=e.clientX-drag.x; if(!drag.on){if(Math.abs(dx)<7)return;drag.on=true;drag.x=e.clientX;pin.classList.add('drag');return}
  const dt=Math.max(1,e.timeStamp-drag.lt); drag.v=drag.v*.6+(e.clientX-drag.lx)/dt*.4; drag.lx=e.clientX; drag.lt=e.timeStamp;
  scrollTo({top:seek(clamp(drag.c-dx,0,N*M.gap)),behavior:'instant'});
},{passive:true});
const drop=e=>{if(!drag)return; const d=drag; drag=null; pin.classList.remove('drag'); if(d.on)dragged=performance.now(); if(!d.on||e.type==='pointercancel')return;
  const i=clamp(Math.round((cam-d.v*190)/M.gap),0,N); slide(Math.round(Y.home+M.walk*i/N))};
addEventListener('pointerup',drop); addEventListener('pointercancel',drop);
pin.addEventListener('wheel',e=>{glide++; if(A&&Math.abs(e.deltaX)>Math.abs(e.deltaY)*1.2){e.preventDefault();scrollBy({top:e.deltaX,behavior:'instant'})}},{passive:false});

/* 7. 메뉴에서 자리로 이동 */
const spot={home:()=>0,style:()=>Y.home+M.walk/N,designer:()=>Y.h.people,about:()=>Y.h.about,interior:()=>Y.room+M.enter+M.day*.10,notice:()=>Y.h.notice,price:()=>Y.h.price,map:()=>Y.h.map};
const main=$('#main'), menu=$('#menu');
function go(id,soft){
  const f=spot[id]; if(!f)return; const to=Math.round(f());
  const jump=()=>{scrollTo({top:to,behavior:'instant'}); cam=walk(clamp((to-Y.home)/M.walk)); need=true; dirY=-1; wake()};
  if(!soft||still) return jump();
  if(Math.abs(to-scrollY)<H*1.6) return scrollTo({top:to,behavior:'smooth'});
  main.animate([{opacity:1},{opacity:0}],{duration:220,fill:'forwards'}).finished.then(a=>{jump();main.animate([{opacity:0},{opacity:1}],{duration:420,easing:'ease-out'});a.cancel()});
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]'); if(!a||root.classList.contains('flat')&&!menu.open)return;
  const id=a.getAttribute('href').slice(1); if(!spot[id])return;
  if(root.classList.contains('flat')){menu.close();return}
  e.preventDefault(); const m=menu.open; go(id,!m); if(m)menu.close(); if(a.classList.contains('skip')){const h=$('#about h2');h.tabIndex=-1;h.focus({preventScroll:true})}
});
$('#open').onclick=()=>menu.showModal(); $('.x',menu).onclick=()=>menu.close();

/* 아치를 누르면 그 사진이 앞으로 다가오고, 닫으면 제자리로 */
const look=$('#look'), big=$('img',look); let li=0, closing=false;
const from=()=>{   // 아치 자리에서 큰 사진 자리까지의 차이
  if(!A)return null; const b=big.getBoundingClientRect(), x=M.first+(li+1)*M.gap-M.aw/2-cam, k=M.aw/b.width, cut=Math.max(0,b.height-(M.bot-M.top)/k), r=M.R/k;
  return {transform:`translate(${x-b.left}px,${M.top-b.top}px) scale(${k})`,clipPath:`inset(0 0 ${cut}px round ${r}px ${r}px 0 0)`}};
const end=()=>{const r=getComputedStyle(big).borderTopLeftRadius;return {transform:'none',clipPath:`inset(0 0 0px round ${r} ${r} 0 0)`}};
const ease={duration:still?1:780,easing:'cubic-bezier(.5,.05,.12,1)'};
const names=photos.map(p=>(Tongue.attr(p,'alt')||p.alt).replace(/ 뒷모습$/,''));
const face=()=>{big.src=photos[li].getAttribute('src');$('#lookname').textContent=T(names[li])};
function openLook(i){if(look.open)return;li=i;closing=false;face();look.showModal();look.focus();const f=from();if(f)big.animate([f,end()],ease);requestAnimationFrame(()=>look.classList.add('on'))}
function shutLook(){if(!look.open||closing)return;closing=true;look.classList.remove('on');const f=from(),z=()=>{look.close();closing=false};if(!f)return z();const a=big.animate([end(),f],{...ease,duration:still?1:620,fill:'forwards'});a.finished.then(()=>{z();a.cancel()})}
function turn(d){
  if(closing)return; li=(li+d+photos.length)%photos.length; face(); if(!still)big.animate([{opacity:0},{opacity:1}],{duration:420});
  if(A){scrollTo({top:Math.round(Y.home+M.walk*(li+1)/N),behavior:'instant'});cam=(li+1)*M.gap;need=true;wake()}   // 닫을 때 그 아치 앞으로
}
photos.forEach((p,i)=>{const b=p.parentNode; b.onclick=()=>openLook(i); b.onfocus=()=>{if(A&&b.matches(':focus-visible')){scrollTo({top:Math.round(Y.home+M.walk*(i+1)/N),behavior:'instant'});wake()}}});
pin.addEventListener('click',e=>{   // 벽은 그림이라 누른 자리로 어느 아치인지 찾음
  if(!A||e.target.closest('a,button')||performance.now()-dragged<250)return; const i=Math.round((e.clientX+cam-M.first)/M.gap);
  if(i>0&&i<N&&Math.abs(e.clientX+cam-M.first-i*M.gap)<M.aw/2&&e.clientY>M.top&&e.clientY<M.bot)openLook(i-1)});
look.addEventListener('cancel',e=>{e.preventDefault();shutLook()}); $('.x',look).onclick=shutLook;
$$('[data-go]',look).forEach(b=>b.onclick=()=>turn(+b.dataset.go));
look.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')turn(-1);if(e.key==='ArrowRight')turn(1)});
let sx=null; look.addEventListener('pointerdown',e=>{sx=e.target.closest('a,button')?null:e.clientX}); look.addEventListener('pointerup',e=>{if(sx!==null&&Math.abs(e.clientX-sx)>45)turn(e.clientX<sx?1:-1);sx=null});

/* 가격: 디자이너 고르기 */
const tabs=$$('.tabs button'), pick=(b,f)=>{tabs.forEach(t=>{const o=t===b;t.setAttribute('aria-selected',o);t.tabIndex=o?0:-1;$('#'+t.getAttribute('aria-controls')).hidden=!o});if(f)b.focus();if(A){layout();wake()}};
tabs.forEach((t,i)=>{t.onclick=()=>pick(t);t.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight')pick(tabs[1-i],true)}}); pick(tabs[0]);

$$('[data-tab]').forEach(a=>a.addEventListener('click',()=>pick(tabs[+a.dataset.tab])));

/* 석고상: 스크롤하면 다가감 (img/bust 폴더의 사진 45장) */
const shots=[], SN=45, bx=bust.getContext('2d'); let shot=-1, called=false;
function call(){if(called)return;called=true;for(let i=0;i<SN;i++){const m=new Image;m.onload=()=>{shots[i]=m;shot=-1;near(scrollY)};m.src='img/bust/'+String(i).padStart(2,'0')+'.webp'}}
function near(y){
  if(!Y.folk)return; const [a,h]=Y.folk; if(y+H*2.5>a&&y<a+h)call(); if(y+H<a||y>a+h)return;
  const p=clamp((y-a+H*.35)/Math.max(1,h-H*.5)), f=still?22:Math.round(p*(SN-1)); folk.style.setProperty('--lamp',still?1:ss(-.55,-.08,(y-a)/H).toFixed(3)); const t=(y-a)/H; folk.style.setProperty('--hush',(ss(.06,.24,t)*(1-ss(.66,.9,t))).toFixed(3));
  if(f===shot)return; let m=null; for(let d=0;d<SN&&!m;d++)m=shots[f-d]||shots[f+d]; if(m){bx.drawImage(m,0,0,720,967);if(m===shots[f])shot=f}
}
addEventListener('scroll',()=>near(scrollY),{passive:true});

/* 언어를 바꾸면 자리를 다시 계산하고, 보던 곳을 지킴 */
addEventListener('tongue',()=>requestAnimationFrame(()=>{layout();need=true;wake();near(scrollY)}));

/* 8. 주소 복사 */
const ADDR='대구 중구 공평로 43 1층';
$('#copy').onclick=async e=>{
  const b=e.currentTarget, s=ADDR; let ok=false;
  try{await navigator.clipboard.writeText(s);ok=true}catch{
    const t=document.createElement('textarea');t.value=s;t.style.cssText='position:fixed;opacity:0';document.body.append(t);t.select();try{ok=document.execCommand('copy')}catch{}t.remove();b.focus()}
  if(!ok) getSelection().selectAllChildren($('#addr'));
  b.textContent=T(ok?'복사했습니다':'주소를 길게 눌러 복사해 주세요'); setTimeout(()=>b.textContent=T('주소 복사'),2400);
};
new IntersectionObserver((v,o)=>v.forEach(x=>{if(x.isIntersecting){x.target.classList.add('on');o.disconnect()}}),{threshold:.3}).observe($('.plan'));

/* 9. 시작 */
const img=s=>new Promise((r,j)=>{const i=new Image;i.onload=()=>r(i);i.onerror=()=>j(Error(s));i.src=s});
const P=Wall.painter;
async function start(){
  A=null; const a=P($('#wall')); a.wall=a.prog(Wall.WALL); a.arch=a.prog(Wall.ARCH); a.hair=[];
  const [g,s,n]=await Promise.all(['sign.png','statue.webp','statue-n.png'].map(f=>img('img/'+f)));
  a.sign=a.tex(g); a.statue=a.tex(s,{mip:true}); a.nrm=a.tex(n,{rgb:true}); A=a;
  layout(); if(!t0)t0=performance.now(); root.classList.add('gl'); need=true; wake();
  photos.forEach((p,i)=>img(p.getAttribute('src')).then(m=>{a.hair[i]=a.tex(m,{mip:true});need=true;wake()}).catch(()=>{}));
}
async function second(){
  B=null; const b=P($('#room')); b.wall=b.prog(Wall.WALL); b.arch=b.prog(Wall.ARCH); b.day=b.prog(Wall.ROOM);
  b.blank=b.tex(new ImageData(new Uint8ClampedArray(4),1,1)); B=b; resize(); wake();
  const [p,m]=await Promise.all(['room.webp','room-m.webp'].map(f=>img('img/'+f)));
  b.mask=b.tex(m,{rgb:true}); b.photo=b.tex(p,{mip:true}); need=true; wake();
}
const flat=()=>{caps[1].id='style';A=B=null;root.classList.remove('gl');root.classList.add('flat','past','dk');layout();ui(scrollY);near(scrollY)};
for(const [c,f] of [['#wall',start],['#room',second]]){const e=$(c);e.addEventListener('webglcontextlost',v=>{v.preventDefault();c==='#wall'?A=null:B=null});e.addEventListener('webglcontextrestored',()=>f().catch(flat))}
layout();
if('scrollRestoration' in history) history.scrollRestoration='manual';
const here=location.hash.slice(1);
start().then(()=>{if(spot[here]){let mine=true;for(const e of ['wheel','touchstart','keydown','pointerdown'])addEventListener(e,()=>mine=false,{once:true,passive:true});const again=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>mine&&go(here)));go(here);document.fonts.ready.then(again);document.readyState==='complete'?again():addEventListener('load',()=>setTimeout(again,60))}near(scrollY);return second()}).catch(e=>{console.warn(e.message);flat()});
let rw=0,rh=0,rt; const re=()=>{clearTimeout(rt);rt=setTimeout(()=>{const w=root.clientWidth,h=pin.clientHeight;if(w!==rw||h!==rh){const f=M.walk&&scrollY<Y.home+M.walk?(scrollY-Y.home)/M.walk:-1;rw=w;rh=h;layout();if(f>0)scrollTo({top:Y.home+f*M.walk,behavior:'instant'});wake()}},120)};
rw=W;rh=H; addEventListener('resize',re); document.fonts&&document.fonts.ready.then(()=>{if(A){layout();wake()}});
addEventListener('load',()=>{if(A){layout();wake()}});
})();
