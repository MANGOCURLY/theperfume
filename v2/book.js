// 예약 신청 화면 (시안). 입력한 내용은 화면 안에서만 쓰고 어디에도 보내거나 저장하지 않습니다.
(()=>{
/* 고칠 때 보는 곳 */
const DEPOSIT=15000;                 // 예약금
const HOURS=[11,12,13,14,15,16,17,18,19];   // 신청 받는 시각
const BOTH=[11,13,14,17];            // 탈색과 염색을 함께 할 때 받는 시각
const AHEAD=3;                       // 당일 예약은 몇 시간 전까지
const DAYS=60;                       // 며칠 뒤까지 고를 수 있는지
const WHO=[{name:'향기',post:'대표원장',off:[0],rest:'매주 일요일 휴무'},{name:'여름',post:'실장',off:[0,3],rest:'매주 수요일, 일요일 휴무'}];   // 0 일요일, 3 수요일
// 시술별 마감 시각과 가격은 index.html의 가격표에서 읽습니다 (data-last, data-ahead, data-both, data-call)

const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>[...p.querySelectorAll(s)];
const box=$('#book'), page=$('.page',box), ask=$('#ask'), sum=$('#sum'), back=$('#back'), next=$('#next'), desk=$('.desk',box);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const raw=e=>[...e.childNodes].filter(n=>n.nodeType===3).map(Tongue.raw).join('').trim();   // 번역되기 전 한국어
const fresh=()=>({step:0,who:null,item:null,date:null,time:null,both:false,name:'',how:'phone',to:'',memo:'',month:0});
let S=fresh();

/* 가격표에서 시술 목록 만들기 */
const MENU=[0,1].map(w=>$$('#p'+(w+1)+'>div').map(g=>({title:raw($('h3',g)),rows:$$('dl>div',g).map(r=>({name:raw($('dt',r)),note:$('small',r)?raw($('small',r)):'',won:raw($('dd',r)),...r.dataset}))})));

/* 날짜는 모두 한국 시간 */
const now=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date).map(x=>[x.type,x.value]));return {day:Date.UTC(p.year,p.month-1,p.day),h:+p.hour+p.minute/60}};
const D=864e5, fmt=(t,o)=>new Intl.DateTimeFormat(Tongue.tag,{timeZone:'UTC',...o}).format(t);
const longDay=t=>fmt(t,{year:'numeric',month:'long',day:'numeric',weekday:'short'});
const item=()=>S.item&&MENU[S.who][S.item[0]].rows[S.item[1]];
const slots=t=>{   // 그 날 신청할 수 있는 시각
  const n=now(), i=item(); if(t<n.day||t>n.day+DAYS*D||WHO[S.who].off.includes(new Date(t).getUTCDay()))return [];
  if('ahead' in i&&t===n.day)return [];
  return HOURS.filter(h=>(!S.both||BOTH.includes(h))&&(!i.last||h<=+i.last)&&(t>n.day||h>=n.h+AHEAD))};

const rows=()=>`<dl class="slip">
  <div><dt>${T('디자이너')}</dt><dd>${T(WHO[S.who].name+' '+WHO[S.who].post)}</dd></div>
  <div><dt>${T('시술')}</dt><dd>${T(item().name)}${S.both?`<small>${T('탈색과 염색')}</small>`:''}</dd></div>
  <div><dt>${T('표시 가격')}</dt><dd>${T(item().won)}</dd></div>
  <div><dt>${T('날짜와 시간')}</dt><dd>${longDay(S.date)} ${S.time}:00<small>${T('한국 시간 기준입니다.')}</small></dd></div>`;
const road=n=>`<ol class="road">${['예약 신청','매장 확인','예약금','예약 완료'].map((s,i)=>`<li class="${i<n?'ok':i===n?'on':''}"><i></i>${T(s)}</li>`).join('')}</ol>`;
const HOW={phone:['전화번호','tel','tel'],email:['이메일 주소','email','email'],insta:['인스타그램 아이디','text','off']};

const PAGE=[
 {ask:'어느 디자이너에게 받으실까요?',ok:()=>S.who!==null,html:()=>`<div class="duo">${WHO.map((w,i)=>`<label class="gate"><input type="radio" name="who" value="${i}" ${S.who===i?'checked':''}><span><b>${T(w.name)}</b><em>${T(w.post)}</em><small>${T(w.rest)}</small></span></label>`).join('')}</div>`},
 {ask:'어떤 시술을 원하세요?',ok:()=>!!S.item,html:()=>`<div class="kinds">${MENU[S.who].map((g,i)=>`<a href="#k${i}">${T(g.title)}</a>`).join('')}</div>`+MENU[S.who].map((g,i)=>`<fieldset id="k${i}"><legend>${T(g.title)}</legend>${g.rows.map((r,j)=>{
   const call='call' in r, on=S.item&&S.item[0]===i&&S.item[1]===j;
   return `<label class="row${call?' no':''}"><input type="radio" name="item" value="${i}-${j}" ${on?'checked':''} ${call?'disabled':''}><span>${T(r.name)}${call?`<small>${T('전화로만 예약하실 수 있습니다.')} <a href="tel:+821087508248">${T('010-8750-8248')}</a></small>`:r.note?`<small>${T(r.note)}</small>`:''}</span><b>${T(r.won)}</b></label>`}).join('')}</fieldset>`).join('')},
 {ask:'언제 오실까요?',ok:()=>S.date!==null&&S.time!==null,html:()=>{
   const n=now(), d0=new Date(n.day), first=Date.UTC(d0.getUTCFullYear(),d0.getUTCMonth()+S.month,1), f=new Date(first), last=new Date(Date.UTC(f.getUTCFullYear(),f.getUTCMonth()+1,0)).getUTCDate();
   const mon=Tongue.now==='fr'?1:0, lead=(f.getUTCDay()-mon+7)%7, end=n.day+DAYS*D;
   const head=[...Array(7)].map((_,i)=>`<span>${fmt(Date.UTC(2026,1,1+i+mon),{weekday:Tongue.now==='en'||Tongue.now==='fr'?'short':'narrow'})}</span>`).join('');   // 2026년 2월 1일은 일요일
   const days=[...Array(last)].map((_,i)=>{const t=first+i*D;return `<button type="button" data-day="${t}" ${slots(t).length?'':'disabled'} aria-pressed="${S.date===t}" aria-label="${longDay(t)}">${i+1}</button>`}).join('');
   const s=S.date===null?null:slots(S.date);
   return `<label class="tick"><input type="checkbox" name="both" ${S.both?'checked':''}><span>${T('탈색과 염색을 함께 합니다')}<small>${T('함께 하시면 3~4시간이 걸려 하루 3팀만 받습니다. 오전 11시, 오후 1~2시, 오후 5시 중에서 예약해 주세요.')}</small></span></label>
   <div class="when"><div class="cal"><div class="month"><button type="button" data-month="-1" aria-label="${T('이전 달')}" ${S.month?'':'disabled'}></button><p aria-live="polite">${fmt(first,{year:'numeric',month:'long'})}</p><button type="button" data-month="1" aria-label="${T('다음 달')}" ${first+last*D<=end?'':'disabled'}></button></div>
   <div class="week" aria-hidden="true">${head}</div><div class="days" style="--lead:${lead+1}">${days}</div></div>
   <div class="time"><p>${s===null?T('날짜를 고르시면 시간이 나옵니다.'):longDay(S.date)+`<small>${T('한국 시간 기준입니다.')}</small>`}</p><div>${(s||[]).map(h=>`<button type="button" data-hour="${h}" aria-pressed="${S.time===h}">${h}:00</button>`).join('')}</div></div></div>`}},
 {ask:'어디로 연락드릴까요?',ok:()=>true,html:()=>`<label class="line"><span>${T('이름')}</span><input name="name" value="${esc(S.name)}" autocomplete="name" maxlength="60"></label>
   <fieldset class="how"><legend>${T('연락받을 방법')}</legend>${[['phone','전화'],['email','이메일'],['insta','인스타그램']].map(([v,s])=>`<label><input type="radio" name="how" value="${v}" ${S.how===v?'checked':''}><span>${v==='phone'?T('전화번호'):T(s)}</span></label>`).join('')}</fieldset>
   <label class="line"><span id="tolabel">${T(HOW[S.how][0])}</span><input name="to" type="${HOW[S.how][1]}" value="${esc(S.to)}" autocomplete="${HOW[S.how][2]}" maxlength="120" ${S.how==='phone'?'placeholder="+82"':''}></label>
   <label class="line"><span>${T('메모')}</span><textarea name="memo" rows="3" maxlength="600" placeholder="${T('원하시는 스타일이나 최근 3년 컬러 이력을 적어 주세요.')}">${esc(S.memo)}</textarea></label><p class="err" role="alert"></p>`},
 {ask:'이대로 신청할까요?',go:'예약 신청하기',ok:()=>true,html:()=>rows()+`<div><dt>${T('연락처')}</dt><dd>${esc(S.name)}<small>${esc(S.to)}</small></dd></div>${S.memo.trim()?`<div><dt>${T('메모')}</dt><dd>${esc(S.memo)}</dd></div>`:''}</dl><p class="tell">${T('매장에서 확인한 뒤 예약이 확정됩니다. 확정되면 24시간 안에 예약금 15,000원을 결제해 주세요.')}</p>`},
 {ask:'예약을 신청했습니다',go:'시안: 매장이 확정한 다음 화면 보기',end:true,ok:()=>true,html:()=>road(1)+`<p class="tell">${T('매장에서 시간을 확인하고 연락드립니다.')}</p>`+rows()+'</dl>'},
 {ask:'예약이 확정되었습니다',go:'예약금 결제하기',end:true,ok:()=>true,html:()=>road(2)+`<p class="cash">${T(DEPOSIT.toLocaleString('en-US')+'원')}</p><p class="tell">${T('24시간 안에 예약금을 결제하시면 예약이 완료됩니다.')} ${T('예약금은 시술 후 결제금액에서 차감해 드립니다.')}</p>`+rows()+'</dl>'},
 {ask:'예약이 완료되었습니다',go:'닫기',end:true,ok:()=>true,html:()=>road(4)+`<p class="tell">${T('예약일에 뵙겠습니다.')}</p>`+rows()+`<div><dt>Map</dt><dd>${T('대구 중구 공평로 43 1층')}${Tongue.now==='ko'?'':'<small lang="ko">대구 중구 공평로 43 1층</small>'}</dd></div></dl><p class="tell"><button type="button" data-again>${T('처음부터 다시')}</button></p>`},
];

const line=()=>{const a=[];if(S.who!==null)a.push(T(WHO[S.who].name));if(S.item)a.push(T(item().name));if(S.date!==null)a.push(fmt(S.date,{month:'short',day:'numeric'})+(S.time?` ${S.time}:00`:''));return a.join(', ')};
function foot(){const p=PAGE[S.step]; next.textContent=T(p.go||'다음'); next.disabled=!p.ok(); back.textContent=T('이전'); back.hidden=!S.step||p.end; sum.textContent=S.step<4?line():''}
function draw(move){
  const p=PAGE[S.step]; ask.textContent=T(p.ask); page.innerHTML=p.html(); foot(); $('.walk',box).hidden=!!p.end; box.classList.toggle('late',!!p.end);
  $$('.walk li',box).forEach((l,i)=>l.className=i<=S.step?'on':'');
  if(move){desk.scrollTop=0;box.scrollTop=0;ask.focus({preventScroll:true}); if(!matchMedia('(prefers-reduced-motion:reduce)').matches)for(const e of [ask,page])e.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:480,easing:'cubic-bezier(.22,.8,.24,1)'})}
}
const drawKeep=sel=>{const y=desk.scrollTop; draw(); desk.scrollTop=y; const e=sel&&$(sel,page); if(e)e.focus({preventScroll:true})};
const fix=()=>{if(S.date!==null&&(!S.item||!slots(S.date).includes(S.time))){S.time=null; if(!S.item||!slots(S.date).length)S.date=null}};
const pickWho=w=>{if(S.who!==w){S.who=w;S.item=null;S.both=false;fix()}};
function open(who){if(S.step>4)S=fresh(); if(who!=null){pickWho(who);if(S.step===0)S.step=1} draw(); if(!box.open)box.showModal(); desk.scrollTop=0; ask.focus({preventScroll:true})}

page.addEventListener('submit',e=>{e.preventDefault();next.click()});
page.addEventListener('change',e=>{
  const n=e.target.name, v=e.target.value;
  if(n==='who')pickWho(+v);
  if(n==='item'){S.item=v.split('-').map(Number);S.both='both' in item();fix()}
  if(n==='both'){S.both=e.target.checked;fix();return drawKeep('[name=both]')}
  if(n==='how'){S.how=v;S.to='';return drawKeep(`[name=how][value=${v}]`)}
  foot();
});
page.addEventListener('input',e=>{const n=e.target.name; if(['name','to','memo'].includes(n))S[n]=e.target.value; const m=$('.err',page); if(m)m.textContent=''});
page.addEventListener('click',e=>{
  const k=e.target.closest('.kinds a'); if(k){e.preventDefault();e.stopPropagation();const f=$(k.getAttribute('href'),page);f.scrollIntoView({behavior:'smooth',block:'start'});return}
  const b=e.target.closest('button'); if(!b)return;
  if(b.dataset.day){S.date=+b.dataset.day;if(!slots(S.date).includes(S.time))S.time=null;drawKeep(`[data-day="${S.date}"]`);const t=$('.time',page);if(t.getBoundingClientRect().bottom>innerHeight-90)t.scrollIntoView({behavior:'smooth',block:'center'})}
  if(b.dataset.month){S.month+=+b.dataset.month;drawKeep(`[data-month="${b.dataset.month}"]`)}
  if(b.dataset.hour){S.time=+b.dataset.hour;drawKeep(`[data-hour="${S.time}"]`)}
  if('again' in b.dataset){S=fresh();draw(true)}
});
next.onclick=()=>{
  if(S.step===3){   // 연락처 확인
    const to=S.to.trim(), good={phone:/^\+?[\d\s()-]{8,}$/,email:/^\S+@\S+\.\S+$/,insta:/^@?[\w.]{2,}$/}[S.how].test(to), m=!S.name.trim()||!to?'이름과 연락처를 적어 주세요.':good?'':'연락처를 다시 확인해 주세요.';
    if(m){$('.err',page).textContent=T(m);$(S.name.trim()?'[name=to]':'[name=name]',page).focus();return}
  }
  if(S.step===PAGE.length-1)return box.close();
  S.step++; draw(true);
};
back.onclick=()=>{S.step--;draw(true)};
$('.x',box).onclick=()=>box.close();
document.addEventListener('click',e=>{const a=e.target.closest('a[href="#book"]');if(!a)return;e.preventDefault();const m=$('#menu');if(m.open)m.close();open(a.dataset.who==null?null:+a.dataset.who)});
addEventListener('tongue',()=>{if(box.open)draw()});
if(location.hash==='#book')open(null);
})();
