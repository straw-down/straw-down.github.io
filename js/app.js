// 界面：计算器、我的牲口清单、日历、打印、导出导入。所有页共用，页面种类写在 body 的 data-sp（首页为空）
(function(){
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],T=SD.SPECIES,PAGE=document.body.dataset.sp||'',UP=document.body.dataset.up||'';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const KEY='strawdown.herd.v1',calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const say=(t,undo)=>{const b=$('#toast');b.replaceChildren(el('span','',t));if(undo){const u=el('button','','Undo');u.type='button';u.onclick=()=>{undo();b.classList.remove('on')};b.append(u)}b.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>b.classList.remove('on'),undo?9000:5000)};
// ---------- 存储 ----------
let herd=[],sample=false,canSave=true;
const good=a=>a&&T[a.sp]&&typeof a.name==='string'&&Number.isInteger(a.bred);
function stored(){try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(v)?v.filter(good):[]}catch{return[]}}
function load(){herd=stored()}
function save(){if(sample)return;try{localStorage.setItem(KEY,JSON.stringify(herd));canSave=true}catch{canSave=false;say('This browser is not saving. Download a copy before you close the page.')}}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
load();
// 别的标签页改了清单，这边跟着变，免得互相盖掉
addEventListener('storage',e=>{if(e.key===KEY&&!sample){load();drawHerd()}});

// ---------- 计算器 ----------
const C=$('#calc'),F=C&&C.elements,now=()=>SD.today();
let cur={sp:PAGE||'cow',bred:now(),to:null,days:null},editing=null,wheel=null,fromWheel=false;
try{const s=JSON.parse(sessionStorage.getItem('strawdown.calc')||'null');if(s&&Number.isInteger(s.bred)){cur.bred=s.bred;if(!PAGE&&T[s.sp])cur.sp=s.sp}}catch{}
const planOf=()=>SD.plan(cur.sp,cur.days);
function out(){
  const a=cur,d=SD.dates(a),S=T[a.sp],n=now(),two=a.sp==='cow'&&!planOf().own;
  $('#due').textContent=d.dueTo>d.due?SD.span(d.due,d.dueTo):SD.fmt(d.due);$('#due').classList.toggle('long',d.dueTo>d.due);
  $('#duelab').textContent=d.dueTo>d.due?`${cap(S.birth)} runs about`:`${S.young==='litter'?'Litter':cap(S.young)} due about`;
  const yr=x=>SD.parts(x).y,one=yr(d.lo)===yr(d.hi)&&yr(d.watch)===yr(d.due);$('#watch').textContent=one?SD.fmt(d.watch).replace(/, \d+$/,''):SD.fmt(d.watch,'year');$('#range').textContent=one?SD.fmt(d.lo,'short')+' to '+SD.fmt(d.hi,'short'):SD.span(d.lo,d.hi);
  $('#other').hidden=!two;if(two){const o=S.plans.find(x=>x.days!==d.p.days);$('#other').textContent=`Counting ${o.days} days instead: ${SD.fmt(a.bred+o.days,'year')}.`}
  $('#foal').textContent=SD.early(a);$('#foal').hidden=!SD.early(a);
  // 进度条：配种到平常范围结束
  const w=d.hi-a.bred,pc=x=>Math.max(0,Math.min(100,(x-a.bred)/w*100));const b=$('#bar');b.style.setProperty('--w',pc(d.watch)+'%');b.style.setProperty('--d',pc(d.due)+'%');b.style.setProperty('--n',pc(n)+'%');b.classList.toggle('early',n<a.bred||n>d.hi);
  $('#count').textContent=n<a.bred?'':SD.state({...a,born:0},n).t+'.';
  $$('[name=days]',C).forEach(r=>r.checked=+r.value===d.p.days);if(F.own&&document.activeElement!==F.own)F.own.value=d.p.own?d.p.days:'';
  if(document.activeElement!==F.bred)F.bred.value=SD.iso(a.bred);F.to.min=SD.iso(a.bred+1);
  $('#malelab').textContent=`Last day with the ${S.male}`;$('#herr').textContent='';
  try{sessionStorage.setItem('strawdown.calc',JSON.stringify({bred:a.bred,sp:a.sp}))}catch{}
  if(wheel){const p=d.p;wheel.plan(p);if(!fromWheel)wheel.day(a.bred)}
  $$('[data-pin=ma] b').forEach(x=>x.textContent=SD.fmt(a.bred,'short'));$$('[data-pin=kid] b').forEach(x=>x.textContent=SD.fmt(d.due,'short'));
  const wb=$('#wheel');if(wb){wb.setAttribute('aria-valuenow',a.bred);wb.setAttribute('aria-valuetext',`Bred ${SD.fmt(a.bred)}, due about ${SD.fmt(d.due)}`)}}
const cap=s=>s[0].toUpperCase()+s.slice(1);
function kind(k){cur.sp=k;cur.days=null;if(F.own)F.own.value='';ownBox();out();if(wheel)wheel.species(k).then(()=>wheel&&wheel.plan(planOf())).catch(()=>{})}
function ownBox(){const[lo,hi]=SD.limits(cur.sp);F.own.min=lo;F.own.max=hi;F.own.placeholder=T[cur.sp].plans[0].days}
function setDay(n){cur.bred=n;if(cur.to&&cur.to<=n){cur.to=null;F.to.value=''}out()}
if(C){
  $$('[name=sp]',C).forEach(r=>{r.checked=r.value===cur.sp;r.onchange=()=>kind(r.value)});ownBox();
  F.bred.oninput=()=>{const n=SD.parse(F.bred.value);$('#derr').textContent='';if(n!==null)setDay(n)};
  F.bred.onblur=()=>{if(SD.parse(F.bred.value)===null)F.bred.value=SD.iso(cur.bred)};
  $$('[data-step]',C).forEach(b=>b.onclick=()=>setDay(cur.bred+ +b.dataset.step));$('#today').onclick=()=>setDay(now());
  F.to.oninput=()=>{const n=SD.parse(F.to.value);$('#terr').textContent='';if(!F.to.value){cur.to=null;return out()}if(n===null)return;if(n<=cur.bred||n-cur.bred>366){cur.to=null;$('#terr').textContent=n<=cur.bred?'This has to be after the first day.':'That is more than a year. Check the date.';return out()}cur.to=n;out()};
  $$('[name=days]',C).forEach(r=>r.onchange=()=>{cur.days=+r.value;F.own.value='';$('#oerr').textContent='';out()});
  F.own.oninput=()=>{const v=F.own.value===''?null:Math.round(+F.own.value),[lo,hi]=SD.limits(cur.sp);if(v===null){cur.days=null;$('#oerr').textContent=''}else if(v>=lo&&v<=hi){cur.days=v;$('#oerr').textContent=''}else{cur.days=null;$('#oerr').textContent=`Use ${lo} to ${hi} days.`}out()};
  C.onsubmit=e=>{e.preventDefault();add()};$('#cancel').onclick=()=>stopEdit()}
const recipe=()=>{const o={sp:cur.sp,bred:cur.bred};if(cur.to)o.to=cur.to;if(cur.days&&cur.days!==T[cur.sp].plans[0].days)o.days=cur.days;return o};
function add(){
  const raw=F.name.value.split(',').map(SD.clean).filter(Boolean);
  if(!raw.length){$('#herr').textContent='Type a name or tag number first.';return F.name.focus()}
  if(editing){const i=herd.findIndex(a=>a.id===editing),old=herd[i];if(old){const n={...old,to:undefined,days:undefined,...recipe(),name:raw.join(' ').slice(0,40)};if(n.born&&n.born<=n.bred)delete n.born;herd[i]=n;save();say(`${n.name} is updated.`)}stopEdit();return drawHerd(old&&old.id)}
  if(sample){sample=false;load()}
  const dup=raw.filter(n=>herd.some(a=>a.sp===cur.sp&&a.name===n&&a.bred===cur.bred)),fresh=[...new Set(raw)].filter(n=>!dup.includes(n));
  if(!fresh.length){$('#herr').textContent=`${dup.join(', ')} is already in the list for that day.`;return}
  const made=fresh.map(name=>({id:uid(),name,...recipe()}));herd.push(...made);save();F.name.value='';hf='all';hm=null;drawHerd(made[0].id);
  say(made.length>1?`Added ${made.length} to your herd.`:`${made[0].name} is in your herd.`,()=>{herd=herd.filter(a=>!made.some(m=>m.id===a.id));save();drawHerd()})}
function edit(a){editing=a.id;if(PAGE&&PAGE!==a.sp){try{sessionStorage.setItem('strawdown.edit',a.id)}catch{}location.href=UP+$('#herd').dataset.home;return}
  cur={sp:a.sp,bred:a.bred,to:a.to||null,days:a.days||null};$$('[name=sp]',C).forEach(r=>r.checked=r.value===a.sp);ownBox();F.name.value=a.name;F.to.value=a.to?SD.iso(a.to):'';if(a.to||a.days)$('#more').open=true;
  $('#keep label').textContent='Name or tag number';$('#addb').textContent='Save changes';$('#cancel').hidden=false;document.body.classList.add('editing');out();if(wheel)wheel.species(a.sp).then(()=>out()).catch(()=>{});$('.copy').scrollIntoView({block:'start',behavior:calm?'auto':'smooth'});F.bred.focus({preventScroll:true})}
function stopEdit(){editing=null;F.name.value='';$('#keep label').textContent='Add her by name or tag number';$('#addb').textContent='Add';$('#cancel').hidden=true;document.body.classList.remove('editing');cur.to=null;cur.days=null;F.to.value='';out()}

// ---------- 清单 ----------
let hf=PAGE||'all',hv='list',hm=null;const H=$('#herd');
const shown=()=>SD.sorted(hf==='all'?herd:herd.filter(a=>a.sp===hf));
const icon=(sp,k)=>{const i=el('img');i.src=UP+`img/${sp}-${k||'ma'}.webp`;i.alt='';i.loading='lazy';return i};
const btn=(t,f,l)=>{const b=el('button','',t);b.type='button';b.onclick=f;if(l)b.setAttribute('aria-label',l);return b};
function row(a){
  const d=SD.dates(a),s=SD.state(a,now()),li=el('li',s.k);li.dataset.id=a.id;
  const tag=el('div','tag '+a.sp);tag.append(el('b','',a.name),el('span','',`${T[a.sp].name}, bred ${a.to?SD.span(a.bred,a.to):SD.fmt(a.bred,'year')}`));
  const main=el('div','when');
  if(a.born){main.append(el('b','',`Born ${SD.fmt(a.born,'year')}`),el('span','',s.t))}
  else main.append(el('b','',d.dueTo>d.due?SD.span(d.due,d.dueTo):'Due '+SD.fmt(d.due)),el('span','',s.t));
  const mid=el('div','mid');if(!a.born){mid.append(el('span','','Watch from'),el('b','',SD.fmt(d.watch,'short')),el('span','','Range ends'),el('b','',SD.fmt(d.hi,'short')))}
  const act=el('div','act');
  if(!sample){if(a.born)act.append(btn('Not born yet',()=>{const o=a.born;delete a.born;save();drawHerd(a.id)},`${a.name} is not born yet`));else act.append(btn('Born',()=>askBorn(a,li),`${a.name} has given birth`));
    act.append(btn('Edit',()=>edit(a),`Edit ${a.name}`),btn('Remove',()=>{const old=[...herd];herd=herd.filter(x=>x.id!==a.id);if(editing===a.id)stopEdit();save();drawHerd();say(`${a.name} is removed.`,()=>{herd=old;save();drawHerd(a.id)})},`Remove ${a.name}`))}
  li.append(tag,mid,main,act);if(s.k==='late')li.append(el('p','note','Check the breeding date, and ask your vet if she is due a look.'));return li}
function askBorn(a,li){if($('.bornask',li))return $('.bornask input',li).focus();const f=el('form','bornask');f.noValidate=true;const l=el('label','','Born on'),i=el('input');i.type='date';i.min=SD.iso(a.bred+1);i.max=SD.iso(now());i.value=SD.iso(now()>a.bred?now():a.bred+1);l.append(i);const g=el('button','btn','Save');const er=el('span','err');er.setAttribute('role','alert');
  f.append(l,g,btn('Cancel',()=>f.remove()),er);f.onsubmit=e=>{e.preventDefault();const n=SD.parse(i.value);if(n===null||n<=a.bred||n>now()){er.textContent='Pick a day after breeding, up to today.';return}a.born=n;save();drawHerd(a.id);say(`${a.name}: born at ${n-a.bred} days.`)};li.append(f);i.focus()}
// 自家牲口的实际天数
function record(L){const by={};for(const a of L)if(a.born&&!a.to)(by[a.sp]=by[a.sp]||[]).push(a.born-a.bred);return Object.entries(by).filter(([,v])=>v.length>1).map(([k,v])=>`Your ${k==='sheep'?'sheep':T[k].name.toLowerCase()+'s'} averaged ${(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1)} days over ${v.length} births.`).join(' ')}
function drawHerd(flash){
  if(!H)return;const L=shown(),kinds=Object.keys(T).filter(k=>herd.some(a=>a.sp===k)),any=herd.length>0;
  H.classList.toggle('empty',!any);$('#sampled').hidden=!sample;$('#hcount').textContent=any?`${herd.length} in the list`:'';
  const f=$('#filter');f.replaceChildren();if(kinds.length>1||(hf!=='all'&&any&&!kinds.includes(hf)))for(const k of['all',...kinds]){const b=btn(k==='all'?'All':T[k].name,()=>{hf=k;hm=null;drawHerd()});b.setAttribute('aria-pressed',hf===k);f.append(b)}
  if(kinds.length===1&&hf!=='all'&&!kinds.includes(hf)){f.replaceChildren();const b=btn('Show all',()=>{hf='all';drawHerd()});f.append(b)}
  $$('#view button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===hv));
  const ul=$('#list'),cal=$('#cal');ul.hidden=hv!=='list'||!L.length;cal.hidden=hv!=='cal'||!L.length;ul.replaceChildren(...(hv==='list'?L.map(row):[]));
  $('#none').hidden=!any||L.length>0;if(any&&!L.length)$('#none').textContent=`No ${hf==='sheep'?'sheep':(T[hf]||{name:'animal'}).name.toLowerCase()+'s'} in the list yet.`;
  $('#record').textContent=sample?'':record(herd);if(hv==='cal'&&L.length)drawCal(L);
  if(flash){const x=$(`[data-id="${flash}"]`,ul);if(x){x.classList.add('new');const r=x.getBoundingClientRect();if(r.top>innerHeight||r.bottom<0){const g=$('#jump');g.hidden=false;clearTimeout(drawHerd.t);drawHerd.t=setTimeout(()=>g.hidden=true,9000)}}}}
const first=n=>{const p=SD.parts(n);return SD.make(p.y,p.m,1)},next=(n,k)=>{const p=SD.parts(n),m=p.m-1+k;return SD.make(p.y+Math.floor(m/12),(m%12+12)%12+1,1)};
const live=L=>L.filter(a=>!a.born);
const firstMonth=L=>{const n=now(),A=live(L).map(SD.dates).filter(d=>d.hi>=n).sort((a,b)=>a.watch-b.watch);const z=live(L).map(SD.dates).sort((a,b)=>a.watch-b.watch)[0];return first(A.length?Math.max(n,A[0].watch):z?z.watch:n)};
// 一个月的格子。big 给打印用
function grid(m,L,big){const g=el('div','grid'+(big?' big':'')),n=now(),e=next(m,1),from=m-SD.parts(m).w;for(const w of SD.DOW)g.append(el('div','dow',w));const D=live(L).map(a=>[a,SD.dates(a)]);
  const weeks=Math.ceil((e-from)/7);g.style.setProperty('--weeks',weeks);
  for(let i=0;i<weeks*7;i++){const x=from+i,c=el('div','day');if(x<m||x>=e){c.classList.add('off');g.append(c);continue}
    c.append(el('span','num',SD.parts(x).d));if(x===n&&!big)c.classList.add('today');
    const due=D.filter(([,d])=>x===d.due),run=D.filter(([,d])=>x>d.due&&x<=d.dueTo),st=D.filter(([,d])=>x===d.watch),w=D.filter(([,d])=>x>=d.watch&&x<=d.hi);if(w.length)c.classList.add('w');
    const max=big?(weeks>5?3:4):3,items=[...due.map(([a])=>[a,'due','Due ']),...st.map(([a])=>[a,'from','Watch '])];
    items.slice(0,items.length>max?max-1:max).forEach(([a,k,t])=>{const s=el('span','chip '+k+' '+a.sp);s.append(el('i','',t),document.createTextNode(a.name));c.append(s)});if(items.length>max)c.append(el('span','chip more',`${items.length-max+1} more`));
    if(run.length&&!big)c.classList.add('run');g.append(c)}return g}
function monthNotes(m,L){const e=next(m,1),o=[];for(const a of live(L)){const d=SD.dates(a);if(d.watch>=m&&d.watch<e)o.push([d.watch,a,'start watching']);if(d.due>=m&&d.due<e)o.push([d.due,a,'due about today'])}return o.sort((a,b)=>a[0]-b[0]||a[1].name.localeCompare(b[1].name,'en',{numeric:true}))}
function drawCal(L){const cal=$('#cal');if(hm===null)hm=firstMonth(L);const p=SD.parts(hm),h=el('div','calhead'),pv=btn('Back',()=>{hm=next(hm,-1);drawCal(L);$('#cal .pv').focus()},'Earlier month'),nx=btn('Next',()=>{hm=next(hm,1);drawCal(L);$('#cal .nx').focus()},'Later month');pv.className='pv';nx.className='nx';const t=el('h3','',`${MONTH[p.m-1]} ${p.y}`);t.setAttribute('aria-live','polite');h.append(pv,t,nx);
  const N=monthNotes(hm,L),ul=el('ul','notes');for(const[d,a,t]of N){const li=el('li');li.append(el('b','',SD.fmt(d,'short')),el('span','dot '+a.sp),document.createTextNode(`${a.name}, ${t}`));ul.append(li)}if(!N.length)ul.append(el('li','quiet','Nobody starts or comes due this month.'));
  cal.replaceChildren(h,grid(hm,L),ul)}
const MONTH=['January','February','March','April','May','June','July','August','September','October','November','December'];
// 读文件时的提醒，留在清单上方，点「OK」才收起
function loadNote(L){const b=$('#loadnote');b.hidden=!L.length;const n=8;$('#loadlines').replaceChildren(...L.slice(0,n).map(t=>el('li','',t)),...(L.length>n?[el('li','',`And ${L.length-n} more like these.`)]:[]));if(L.length)b.scrollIntoView({block:'center',behavior:calm?'auto':'smooth'})}
// 分不清日月时问一句。关掉就等于不读
function askOrder([x,m,d]){const g=$('#dateask'),md=n=>{const p=SD.parts(n);return MONTH[p.m-1]+' '+p.d};$('#dateq').textContent=`Is ${x} ${md(m)} or ${md(d)}?`.replace(/([a-z]) (\d)/g,'$1\u00a0$2').replace('Is\u00a0','Is ');$('#asmdy').textContent=md(m);$('#asdmy').textContent=md(d);g.returnValue='';return new Promise(r=>{g.onclose=()=>r({mdy:'mdy',dmy:'dmy'}[g.returnValue]||null);$('#asmdy').onclick=()=>g.close('mdy');$('#asdmy').onclick=()=>g.close('dmy');$('#asno').onclick=()=>g.close('');g.showModal()})}
if(H){
  $$('#view button').forEach(b=>b.onclick=()=>{hv=b.dataset.v;drawHerd()});
  $('#sample').onclick=()=>{sample=true;const t=now(),M=[['cow','Clover',-271],['cow','214',-262],['cow','Juniper',-255,18],['horse','Duchess',-301],['goat','Pepper',-147],['goat','Biscuit',-120],['goat','Olive',-88],['sheep','Ewe 12',-131],['sheep','Ewe 31',-126,16],['pig','Petunia',-104],['pig','Hazel',-60]];herd=M.map(([sp,name,o,r],i)=>({id:'s'+i,sp,name,bred:t+o,...(r?{to:t+o+r}:{})}));hf='all';hm=null;drawHerd()};
  $('#unsample').onclick=()=>{sample=false;load();hf=PAGE||'all';hm=null;drawHerd()};
  const dl=(name,type,text)=>{const a=el('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
  $('#csv').onclick=()=>{dl(`herd-${SD.iso(now())}.csv`,'text/csv;charset=utf-8',SD.toCSV(SD.sorted(herd)));say('Saved a copy of your list. Keep it somewhere safe.')};
  $('#ics').onclick=()=>{const L=live(shown());if(!L.length)return say('Everyone in this list is already born.');dl(`herd-due-dates-${SD.iso(now())}.ics`,'text/calendar;charset=utf-8',SD.toICS(L));say(`Made a calendar file with ${L.length*2} days in it. Open it to add them.`)};
  $$('.load').forEach(i=>i.onchange=async()=>{const f=i.files[0];i.value='';if(!f)return;if(f.size>2e6)return say('That file is too big for a herd list.');const t=await f.text(),had=sample?stored():herd;loadNote([]);
    let r=SD.fromCSV(t,had,PAGE||null);
    if(r.mixed){const[[a,x],[b,y]]=r.mixed;return loadNote([`This file writes dates two ways. Line ${a} has the day first (${x}) and line ${b} has the month first (${y}).`,'Nothing was loaded. Write them all the same way, then load the file again.'])}
    if(r.ask){const o=await askOrder(r.ask);if(!o)return say('Nothing was loaded.');r=SD.fromCSV(t,had,PAGE||null,o)}
    if(sample){sample=false;load()}const old=[...herd];herd.push(...r.list.map(a=>({id:uid(),...a})));if(r.list.length)save();hf='all';hm=null;drawHerd();
    const bits=[r.list.length?`Loaded ${r.list.length}.`:'Nothing new to load.'];if(r.same)bits.push(`${r.same} already in the list.`);if(r.order&&r.list.length)bits.push(`Dates read with the ${r.order==='dmy'?'day':'month'} first.`);if(r.bad.length)bits.push(`Skipped ${r.bad.length}.`);
    loadNote([...r.bad.map(([n,w])=>[n,`Line ${n} was skipped: ${w}.`]),...r.odd.map(([n,d,u,lo,hi])=>[n,`Line ${n}: we did not use ${/^[\d.]+$/.test(d)?d+' days':'“'+d+'”'}. It has to be ${lo} to ${hi}, so we counted ${u}.`])].sort((a,b)=>a[0]-b[0]).map(x=>x[1]));say(bits.join(' '),r.list.length?()=>{herd=old;save();drawHerd()}:null)});
  $('#loadok').onclick=()=>loadNote([]);
  $('#clear').onclick=()=>{const old=[...herd];herd=[];save();drawHerd();say('Your list is empty.',()=>{herd=old;save();drawHerd()})}}

// ---------- 打印 ----------
const dlg=$('#printer');let pages=[];
const MM={letter:[215.9,279.4],a4:[210,297]};
function sheet(land,size){const s=el('section','sheet'+(land?' land':''));const[w,h]=MM[size];s.style.width=(land?h:w)+'mm';s.style.height=(land?w:h)-.6+'mm';return s}
const foot=()=>el('p','sfoot',`Dates are estimates from the breeding date. Printed ${SD.fmt(now(),'year')}.`);
function build(kind,size,L){
  const o=[];L=live(L);if(!L.length)return o;
  if(kind==='list'){const per=size==='a4'?20:19;for(let i=0;i<L.length;i+=per){const s=sheet(false,size),h=el('header');h.append(el('h2','','Who is due'),el('span','',L.length>per?`Page ${i/per+1} of ${Math.ceil(L.length/per)}`:`${L.length} animal${L.length>1?'s':''}`));const t=el('table'),hd=el('tr');for(const x of['Name or tag','Bred','Watch from','Due about','Range ends','Born','Notes'])hd.append(el('th','',x));const th=el('thead');th.append(hd);t.append(th);const tb=el('tbody');
      for(const a of L.slice(i,i+per)){const d=SD.dates(a),r=el('tr'),n=el('td','n');n.append(el('b',a.name.length>15?'long':'',a.name),el('span','',T[a.sp].name));r.append(n,el('td','',a.to?SD.fmt(a.bred,'short')+' to '+SD.fmt(a.to,'short'):SD.fmt(a.bred,'short')),el('td','s',SD.fmt(d.watch,'short')),el('td','s',d.dueTo>d.due?SD.fmt(d.due,'short')+' to '+SD.fmt(d.dueTo,'short'):SD.fmt(d.due,'year')),el('td','',SD.fmt(d.hi,'short')),el('td'),el('td'));tb.append(r)}
      t.append(tb);s.append(h,t,foot());o.push(s)}}
  if(kind==='cal'){const D=L.map(SD.dates),a=first(Math.min(...D.map(d=>d.watch))),z=Math.max(...D.map(d=>d.due));for(let m=a;m<=z;m=next(m,1)){if(!monthNotes(m,L).length)continue;const s=sheet(true,size),p=SD.parts(m),h=el('header');h.append(el('h2','',`${MONTH[p.m-1]} ${p.y}`),el('span','','Shaded days: someone is in her watch window'));s.append(h,grid(m,L,true),foot());o.push(s)}}
  if(kind==='card')for(let i=0;i<L.length;i+=2){const s=sheet(false,size);s.classList.add('cards');for(const a of L.slice(i,i+2)){const d=SD.dates(a),c=el('article'),top=el('div','ctop'),nm=el('h2',a.name.length>16?'long':'',a.name),im=icon(a.sp);im.loading='eager';top.append(nm,im);
      const g=el('dl');for(const[k,v,c2]of[['Start watching',SD.fmt(d.watch,'year')],['Due about',d.dueTo>d.due?SD.span(d.due,d.dueTo):SD.fmt(d.due,'year'),'big'],['Bred',a.to?SD.span(a.bred,a.to):SD.fmt(a.bred,'year')],['Usual range',SD.span(d.lo,d.hi)]]){const w=el('div',c2||'');w.append(el('dt','',k),el('dd','',v));g.append(w)}
      const ln=el('div','lines');ln.append(el('span','','Born'),el('span','','Vet’s phone'),el('span','','Notes'));const w=SD.early(a);if(w)c.className='hascw';c.append(top,g,...(w?[el('p','cwarn',w)]:[]),ln);s.append(c)}s.append(foot());o.push(s)}
  return o}
const pageCSS=(size,land)=>{let s=$('#pg');if(!s){s=el('style');s.id='pg';document.head.append(s)}const[w,h]=MM[size];s.textContent=`@page{size:${size==='a4'?'A4':'letter'} ${land?'landscape':'portrait'};margin:0}`};
function preview(){const f=dlg.querySelector('form').elements,k=f.what.value,size=f.paper.value,L=shown();pages=build(k,size,L);const b=$('#pages');b.replaceChildren();const box=b.clientWidth-8||320;
  for(const p of pages.slice(0,12)){const w=el('div','thumb'),c=p.cloneNode(true),mm=parseFloat(p.style.width),hh=parseFloat(p.style.height),px=Math.min(box,k==='cal'?590:285),z=px/(mm*96/25.4);w.style.width=px+'px';w.style.height=hh*96/25.4*z+'px';c.style.transform=`scale(${z})`;w.append(c);w.setAttribute('aria-hidden','true');b.append(w)}
  $('#pcount').textContent=pages.length?`${pages.length} page${pages.length>1?'s':''}${pages.length>12?', first 12 shown':''}`:'Nobody left to print. Everyone in this list is born.';$('#go').disabled=!pages.length}
// 打印区：只放要打的纸，网页其余部分不出现
function send(ps,size,land){pageCSS(size,land);const b=$('#sheets');b.replaceChildren(...ps);document.body.classList.add('printing');const done=()=>{document.body.classList.remove('printing');b.replaceChildren();removeEventListener('afterprint',done)};
  Promise.all($$('img',b).map(i=>i.decode?i.decode().catch(()=>{}):0)).then(()=>{addEventListener('afterprint',done);print()})}
let paper='letter';try{paper=localStorage.getItem('strawdown.paper')||(/^en-(US|CA)|^es-MX/.test(navigator.language)?'letter':'a4')}catch{}
if(dlg){const f=dlg.querySelector('form');f.elements.paper.value=paper;f.onchange=()=>{try{localStorage.setItem('strawdown.paper',f.elements.paper.value)}catch{}preview()};
  $('#print').onclick=()=>{dlg.showModal();preview()};$('#pclose').onclick=()=>dlg.close();dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
  $('#go').onclick=()=>{const k=f.elements.what.value,s=f.elements.paper.value,ps=build(k,s,shown());dlg.close();send(ps,s,k==='cal')}}

// ---------- 对照表 ----------
const chart=$('#chart');
if(chart){const two=PAGE==='cow',days=T[PAGE].plans.map(p=>p.days),y=$('#year'),now0=SD.parts(now()).y;for(let i=now0-1;i<now0+4;i++){const o=el('option','',i);o.selected=i===now0;y.append(o)}
  const S=()=>SD.table(+y.value,days);
  const fill=()=>{const t=S();$$('table',chart).forEach((tb,m)=>{$$('caption',tb).forEach(c=>c.textContent=`${MONTH[m]} ${y.value}`);const b=$('tbody',tb);b.replaceChildren(...t[m].map((r,i)=>{const tr=el('tr');tr.append(el('th','',SD.MON[m]+' '+(i+1)),...r.map(n=>el('td','',SD.fmt(n,'short'))));if(SD.make(+y.value,m+1,i+1)===now())tr.className='now';return tr}))});$('#cnote').hidden=false};
  y.onchange=fill;let cm=SD.parts(now()).m-1;const pick=m=>{cm=m;chart.classList.toggle('whole',m>11);const f=Math.min(m,9);$$('table',chart).forEach((t,i)=>{t.classList.toggle('on',i===m);t.classList.toggle('on3',i>=f&&i<f+3)});$$('#months button').forEach((b,i)=>b.setAttribute('aria-pressed',i===m))};$$('#months button').forEach((b,i)=>b.onclick=()=>pick(i));fill();pick(cm);
  $('#cprint').onclick=()=>{const t=S(),ps=[0,6].map(k=>{const s=sheet(false,paper);s.classList.add('chartp');const h=el('header');h.append(el('h2','',`${T[PAGE].name} gestation chart, bred ${y.value}`),el('span','',days.map(d=>d+' days').join(' and ')));const g=el('div','cg');for(let m=k;m<k+6;m++){const tb=el('table');tb.append(el('caption','',MONTH[m]));const hd=el('tr');hd.append(el('th','','Bred'),...days.map(d=>el('th','',two?`Due, ${d}`:'Due')));const th=el('thead');th.append(hd);const b=el('tbody');t[m].forEach((r,i)=>{const tr=el('tr');tr.append(el('th','',SD.MON[m]+' '+(i+1)),...r.map(n=>el('td','',SD.fmt(n,'short'))));b.append(tr)});tb.append(th,b);g.append(tb)}s.append(h,g,foot());return s});send(ps,paper,false)}}

// ---------- 首页木盘 ----------
const box=$('#wheel');
if(box){const ok=(()=>{try{return!!document.createElement('canvas').getContext('webgl2')}catch{return false}})();window.TOY_BASE=UP+'js/toys/';
  const turn=n=>{fromWheel=true;setDay(n);fromWheel=false};
  box.addEventListener('keydown',e=>{const k={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:30,PageDown:-30}[e.key];if(k){e.preventDefault();setDay(cur.bred+k)}});
  const start=()=>{if(!ok)return box.classList.add('still');const s=document.createElement('script');s.src=UP+'js/wheel3d.min.js';s.onload=()=>StrawWheel.mount(box,{day:cur.bred,species:cur.sp,plan:planOf(),want:()=>cur.sp,onTurn:turn,onFail:()=>{wheel=null;box.classList.add('still')}}).then(w=>{if(box.classList.contains('still'))return;wheel=window.__wheel=w;out();w.species(cur.sp)}).catch(()=>box.classList.add('still'));s.onerror=()=>box.classList.add('still');document.head.append(s)};
  // 文字和计算器先出来，立体画面随后
  if(document.readyState==='complete')setTimeout(start,60);else addEventListener('load',()=>setTimeout(start,60))}
if(C){out();let id=null;try{id=sessionStorage.getItem('strawdown.edit');sessionStorage.removeItem('strawdown.edit')}catch{}const a=id&&herd.find(x=>x.id===id);if(a)edit(a)}
drawHerd();
})();
/* A quick sideways drag can look like a flick, and the browser then ignores the next tap. Holding the move here stops that. */
(function(el){if(!el)return;let a=null;
el.addEventListener('touchstart',e=>{a=e.touches[0]},{passive:true});
el.addEventListener('touchmove',e=>{const t=e.touches[0];if(!a||!e.cancelable||Math.abs(t.clientX-a.clientX)<=Math.abs(t.clientY-a.clientY))return;e.preventDefault();},{passive:false});
})(document.querySelector('#wheel'));
