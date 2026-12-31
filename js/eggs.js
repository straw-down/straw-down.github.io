// 孵蛋页的界面：填日子、照蛋对照、存几窝、打印、日历文件。日期怎么算在 hatch.js，照蛋图在 candle.js
(function(){
const H=window.HD,SD=H.SD,C=window.CANDLE,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const bird=document.body.dataset.bird,B=H.BIRDS[bird],KEY='strawdown.eggs.v1',FIELDS=['eggs','clear','stopped','hatched'];
const el=(t,a,...k)=>{const e=document.createElement(t);for(const n in a||{})n in e&&n!=='list'?e[n]=a[n]:e.setAttribute(n,a[n]);e.append(...k.filter(x=>x!=null));return e};
const h=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const page=(b,x='')=>`../${b}-egg-incubation/${location.protocol==='file:'?'index.html':''}${x}`,many=(n,w)=>n+' '+w+(n===1?'':'s');
// 双击打开时没有服务器，链接要写到 index.html
if(location.protocol==='file:')$$('a[href$="-egg-incubation/"]').forEach(a=>a.setAttribute('href',a.getAttribute('href')+'index.html'));

/* 存几窝：{v:1,list:[{id,name,kind,set:'2027-01-05',eggs,clear,stopped,hatched}]}。和牲口清单分开 */
let mem=null; // 浏览器不让存时，至少这次打开还在
const num=x=>Number.isInteger(x)&&x>=0&&x<=9999?x:null;
const good=b=>b&&typeof b==='object'&&H.find(b.kind)&&Number.isInteger(SD.parse(b.set))&&b.id?{id:String(b.id).slice(0,40),name:SD.clean(b.name),kind:b.kind,set:SD.iso(SD.parse(b.set)),eggs:num(b.eggs),clear:num(b.clear),stopped:num(b.stopped),hatched:num(b.hatched)}:null;
function load(){if(mem)return mem.slice();let raw=null;try{raw=localStorage.getItem(KEY)}catch(e){return[]}if(!raw)return[];
  let a=null;try{a=JSON.parse(raw).list}catch(e){}const ok=Array.isArray(a)?a.map(good).filter(Boolean):[];
  // 有读不懂的，先把原文另存一份再继续，不直接盖掉
  if(!Array.isArray(a)||ok.length<a.length)try{localStorage.setItem(KEY+'.unread',raw)}catch(e){}
  return ok}
function store(list){try{localStorage.setItem(KEY,JSON.stringify({v:1,list}));mem=null;return true}catch(e){mem=list;return false}}
const NOSAVE='This browser is not letting us save, so your batches will be gone when you close the page.';

/* 当前这一窝 */
const today=()=>SD.today(),st={kind:B.kinds[0].id,mode:'set',date:today(),id:null,touched:false};
const setDay=()=>st.date==null?null:st.mode==='set'?st.date:H.setFor(st.kind,st.date);
const plan=()=>{const s=setDay();return s==null?null:H.plan(st.kind,s)};
const turns=k=>H.find(k).bird==='duck'?'at least four times':'at least three times';
const inDays=n=>n===1?'tomorrow':`in ${n} days`;
// 今天该做什么：一句粗的，一句细的
function now(p,t=today()){const d=t-p.set,nx=p.events.find(e=>e.day>d&&e.k!=='set'),next=nx?` Next: ${nx.k==='candle'?'candle '+inDays(nx.day-d):nx.k==='check'?'check the marked eggs '+inDays(nx.day-d):nx.k==='stop'?'last turn '+inDays(nx.day-d):nx.day-d===1?'hatch day, about tomorrow':'hatch day '+inDays(nx.day-d).replace('in ','in about ')}.`:'';
  if(d<0)return[`Set the eggs ${inDays(-d)}.`,'Run the incubator a day or two before that, so the heat and moisture settle.'];
  if(d===0)return['Today is day 0.','Set the eggs. Start turning tomorrow.'];
  if(d<p.stop)return[`Today is day ${d}.`,`Turn the eggs ${turns(p.id)}.${p.candle.includes(d)?' Candle them today.':p.events.some(e=>e.k==='check'&&e.day===d)?' Check the eggs you marked today.':''}${next}`];
  if(d===p.stop)return[`Today is day ${d}, the last day of turning.`,`Turn them, candle them, then raise the humidity and shut the lid.${next}`];
  if(d<p.days)return[`Today is day ${d}.`,`No more turning. Keep the lid shut and the water topped up.${next}`];
  if(d<=p.hi)return[`Today is day ${d}.`,d===p.days?'Hatch day, about. Leave the lid shut while they work.':'Still inside the usual range. Leave the lid shut a little longer.'];
  if(d<=p.hi+3)return[`Today is day ${d}, past the usual range.`,'Candle what is left. A cool incubator can run a day or two late.'];
  return[`This hatch was due ${many(d-p.days,'day')} ago.`,'Count up what hatched and start the next batch.']}
const range=p=>p.from===p.to?'All the guides we list give the same day.':`Usual range: ${SD.span(p.from,p.to)}`;

const day=$('#day');
function sync(){ // 把当前状态写回表单
  $$('[name=kind]').forEach(r=>{if(r.type==='radio')r.checked=r.value===st.kind});$$('[name=mode]').forEach(r=>r.checked=r.value===st.mode);day.value=st.date==null?'':SD.iso(st.date)}
function draw(){const p=plan(),due=st.mode==='due';$('#daylab').textContent=due?`Day you want the ${B.young} to hatch`:'Day you set the eggs';
  $$('#print,#ics,#save').forEach(b=>b.disabled=!p);
  if(!p){$('#hlab').textContent=due?'Set the eggs on':'Hatch day, about';$('#hday').textContent='Pick a date';$('#hrange').textContent=$('#hnow').textContent='';$('#steps').replaceChildren();return}
  const last=p.events[p.events.length-1].date,t=today(),big=due?p.set:last;
  $('#hlab').textContent=due?'Set the eggs on':'Hatch day, about';$('#hday').textContent=SD.fmt(big);
  $('#hrange').textContent=due?`They should hatch about ${SD.fmt(last)}. ${p.from===p.to?'':range(p)+'.'}`:range(p)+(p.from===p.to?'':'.');
  let[a,b]=now(p,t);if(due&&p.set<t&&!st.id){a='That day has already gone.';b=`Set eggs today and they hatch about ${SD.fmt(t+p.days)}.`}
  $('#hnow').replaceChildren(el('b',{},a),' '+b);
  const nx=p.events.find(e=>e.date>=t);
  $('#steps').replaceChildren(...p.events.map(e=>el('li',{className:(e.date<t?'past ':'')+(e===nx?'next ':'')+e.k},el('span',{className:'d'},el('b',{},SD.fmt(e.date).replace(/, \d{4}$/,'')),`Day ${e.day}`),el('span',{className:'w'},e.date===t?el('i',{},'Today'):null,e.k==='due'&&p.hi>p.lo?`${e.t}. ${p.hi-p.lo===1?`Could be day ${p.lo} or ${p.hi}`:`Could be any day from ${p.lo} to ${p.hi}`}`:e.t))));
  if(!candled)candleToday()}
function err(m){$('#derr').textContent=m||'';m?day.setAttribute('aria-invalid','true'):day.removeAttribute('aria-invalid')}
function pick(n){st.date=n;st.touched=true;candled=false;err('');sync();draw()}
day.addEventListener('input',()=>{const n=SD.parse(day.value);if(n!=null){st.date=n;st.touched=true;candled=false;err('');draw()}});
day.addEventListener('change',()=>{const n=SD.parse(day.value);if(n==null){st.date=null;err('Pick a date between 1950 and 2150.');draw()}});
$$('[data-step]').forEach(b=>b.addEventListener('click',()=>{const n=(st.date==null?today():st.date)+ +b.dataset.step;if(SD.parse(SD.iso(n))!=null)pick(n)}));
$('#today').addEventListener('click',()=>pick(today()));
$$('[name=kind]').forEach(r=>r.addEventListener('change',()=>{st.kind=r.value;candled=false;days();draw()}));
$$('[name=mode]').forEach(r=>r.addEventListener('change',()=>{const p=plan();st.mode=r.value;if(p)st.date=r.value==='due'?p.set+p.days:p.set;st.touched=true;err('');sync();draw()}));
$('#form').addEventListener('submit',e=>e.preventDefault());$$('#bname,#bcount').forEach(i=>i.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();save()}}));

/* 照蛋对照 */
let candled=false;const cd=$('#cday'); // candled：人自己拖过了，就不再跟着日历跳
const cstate=()=>$('[name=cstate]:checked').value,onDay=()=>{const p=plan();if(!p||!(st.touched||st.id))return null;const d=today()-p.set;return d>=0?d:null};
function days(){const k=H.find(st.kind),t=onDay(),L=[...k.candle,k.stop].map(d=>[d,`Day ${d}`]);cd.max=k.days;if(t!=null&&t<=k.days)L.push([t,`Today, day ${t}`]);
  $('#cdays').replaceChildren(...L.map(([d,n])=>el('button',{type:'button','data-d':d},n)));mark()}
function mark(){$$('#cdays button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.d===cd.value))}
function candle(){const k=st.kind,d=+cd.value,s=cstate(),i=C.info(k,d,s);$('#egg').innerHTML=C.svg(k,d,s,{id:'m',labels:1});$('#cout').textContent=d;cd.setAttribute('aria-valuetext',`Day ${d}`);cd.style.setProperty('--p',d/cd.max);
  $('#ctitle').textContent=`Day ${d}, ${s}`;$('#csee').textContent=i.see;$('#cact').textContent=i.act;$('#ccell').textContent=i.cell;$('#cas').textContent=i.as;mark()}
function candleToday(){const t=onDay();days();cd.value=t!=null?Math.min(t,H.find(st.kind).days):H.find(st.kind).candle[0];candle()}
cd.addEventListener('input',()=>{candled=true;candle()});
$('#cdays').addEventListener('click',e=>{const b=e.target.closest('button');if(b){candled=true;cd.value=b.dataset.d;candle()}});
$$('[name=cstate]').forEach(r=>r.addEventListener('change',candle));

/* 提示条，删掉以后能撤销 */
let timer;function toast(msg,label,fn){const t=$('#toast');t.replaceChildren(el('span',{},msg));clearTimeout(timer);const hide=()=>{t.classList.remove('on')};
  if(label){const b=el('button',{type:'button',onclick(){hide();fn()}},label);t.append(b)}t.classList.add('on');
  const wait=()=>{timer=setTimeout(()=>t.matches(':hover,:focus-within')?wait():hide(),label?15000:5000)};wait();return t.querySelector('button')}

/* 存和改 */
function keepUI(){const b=st.id&&load().find(x=>x.id===st.id);if(!b)st.id=null;$('#keeph').textContent=b?`Saved as ${b.name}`:'Keep this batch';$('#save').textContent=b?'Save changes':'Save';$('#fresh').hidden=!b;$('#berr').textContent=''}
function open(b){Object.assign(st,{kind:b.kind,mode:'set',date:SD.parse(b.set),id:b.id,touched:true});candled=false;$('#bname').value=b.name;$('#bcount').value=b.eggs??'';err('');sync();draw();keepUI()}
function count(v){v=String(v).trim();return v===''?null:/^\d{1,4}$/.test(v)?+v:NaN}
function save(){const p=plan();if(!p){err('Pick a date first.');day.focus();return}const n=$('#bcount').validity.badInput?NaN:count($('#bcount').value);
  if(Number.isNaN(n)||n===0){$('#berr').textContent='Eggs set should be a whole number from 1 to 9999, or leave it empty.';$('#bcount').focus();return}
  const L=load(),i=L.findIndex(x=>x.id===st.id);let name=SD.clean($('#bname').value);
  if(!name){let k=L.length+1;while(L.some(x=>x.name===`Batch ${k}`))k++;name=i>=0?L[i].name:`Batch ${k}`}
  const v={name,kind:st.kind,set:SD.iso(p.set),eggs:n};
  if(i>=0)Object.assign(L[i],v);else{st.id='e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);L.unshift({id:st.id,...v,clear:null,stopped:null,hatched:null})}
  const ok=store(L);$('#bname').value=name;st.touched=true;keepUI();list();candled||candleToday();if(!ok)$('#berr').textContent=NOSAVE;toast(i>=0?`${name} updated.`:`${name} saved.`,'See your batches',()=>{$('#batches').scrollIntoView();$('#blist button')?.focus({preventScroll:true})})}
$('#save').addEventListener('click',save);
$('#fresh').addEventListener('click',()=>{Object.assign(st,{id:null,mode:'set',date:today(),touched:false});$('#bname').value=$('#bcount').value='';candled=false;sync();draw();keepUI();day.focus()});
// 孵化率：放了几个里出了几个；去掉清蛋再算一次
function rate(b){const used=(b.clear||0)+(b.stopped||0)+(b.hatched||0);if(b.eggs==null)return used?{bad:'Fill in how many eggs you set to get a hatch rate.'}:{};
  if(used>b.eggs)return{bad:`That adds up to ${used}, but you set ${many(b.eggs,'egg')}.`};const left=b.eggs-used,rest=left?`${many(left,'egg')} not counted yet. `:'';
  if(b.hatched==null||!b.eggs)return{text:used?rest:''};const f=b.eggs-(b.clear||0),pc=(x,y)=>Math.round(x/y*100)+'%';
  return{big:pc(b.hatched,b.eggs),text:`${b.hatched} of ${b.eggs} hatched. ${b.clear&&f?`Leaving out the clear ones, ${pc(b.hatched,f)}. `:''}${rest}`}}
const LAB={eggs:'Eggs set',clear:'Clear',stopped:'Stopped',hatched:'Hatched'};
function list(){const L=load();$('#nobatch').hidden=L.length>0;$('#btools').hidden=L.length<2;
  $('#blist').replaceChildren(...L.map(b=>{const p=H.plan(b.kind,SD.parse(b.set)),k=H.find(b.kind),[a]=now(p),r=el('p',{className:'r'}),paint=()=>{const x=rate(b);r.className='r'+(x.bad?' err':'');r.replaceChildren(...(x.big?[el('b',{},x.big),' ']:[]),x.bad||x.text||'')};paint();
    const name=H.BIRDS[k.bird].kinds.length>1&&!/^Most/.test(k.label)?`${H.BIRDS[k.bird].name}, ${k.label}`:H.BIRDS[k.bird].name;
    return el('li',{'data-id':b.id},el('div',{className:'n'},el('i',{className:'egg '+k.bird}),el('div',{},el('h3',{},b.name),el('p',{},name))),
      el('div',{className:'when'},el('p',{},'Set ',el('b',{},SD.fmt(p.set,'year'))),el('p',{},'Hatch about ',el('b',{},SD.fmt(p.set+p.days,'year'))),el('p',{className:'t'},a)),
      el('div',{className:'c'},...FIELDS.map(f=>el('label',{},LAB[f],el('input',{type:'number',min:0,max:9999,inputMode:'numeric','data-f':f,value:b[f]??'',oninput(e){const n=e.target.validity.badInput?NaN:count(e.target.value);if(Number.isNaN(n)){r.className='r err';r.textContent='Use whole numbers from 0 to 9999.';return}b[f]=n;const M=load(),m=M.find(x=>x.id===b.id);if(m){m[f]=n;if(!store(M))toast(NOSAVE)}if(f==='eggs'&&st.id===b.id)$('#bcount').value=n??'';paint()}})))),r,
      el('div',{className:'a'},el('button',{type:'button','data-a':'open'},'Open'),el('button',{type:'button','data-a':'print'},'Print'),el('button',{type:'button','data-a':'ics'},'Phone calendar'),el('button',{type:'button','data-a':'del'},'Delete')))}));
  $$('#blist [data-a]').forEach(x=>x.setAttribute('aria-label',`${x.textContent}: ${x.closest('li').querySelector('h3').textContent}`))}
$('#blist').addEventListener('click',e=>{const x=e.target.closest('[data-a]');if(!x)return;const id=x.closest('li').dataset.id,L=load(),i=L.findIndex(b=>b.id===id),b=L[i];if(!b)return list();const a=x.dataset.a,k=H.find(b.kind);
  if(a==='print')print([b]);
  if(a==='ics')ics(b);
  if(a==='open'){if(k.bird!==bird)location.href=page(k.bird,'#batch='+encodeURIComponent(id));else{open(b);$('#calendar').scrollIntoView();$('#hday').closest('.out').setAttribute('tabindex','-1');$('#hday').closest('.out').focus({preventScroll:true})}}
  if(a==='del'){L.splice(i,1);store(L);const was=st.id===id;keepUI();list();toast(`${b.name} deleted.`,'Undo',()=>{const M=load();if(!M.some(y=>y.id===id))M.splice(Math.min(i,M.length),0,b);store(M);if(was)st.id=id;keepUI();list();$(`#blist [data-id="${CSS.escape(id)}"] [data-a=del]`)?.focus()}).focus({preventScroll:true})}});
addEventListener('storage',e=>{if(e.key===KEY||e.key===null){list();keepUI()}});

/* 日历文件 */
function ics(b){const p=H.plan(b.kind,SD.parse(b.set)),u=URL.createObjectURL(new Blob([H.toICS([{id:b.id,kind:b.kind,set:p.set,name:b.name}])],{type:'text/calendar;charset=utf-8'})),a=el('a',{href:u,download:`hatch-${b.kind}-${b.set}.ics`});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);toast('Calendar file saved. Open it to add the dates.')}
const current=()=>{const p=plan(),b=st.id&&load().find(x=>x.id===st.id);return{...(b||{}),id:st.id||`${st.kind}-${SD.iso(p.set)}`,name:SD.clean($('#bname').value)||(b?b.name:''),kind:st.kind,set:SD.iso(p.set),eggs:(n=>Number.isNaN(n)?null:n)(count($('#bcount').value))}};
$('#ics').addEventListener('click',()=>plan()&&ics(current()));

/* 打印：一窝一张横版。纸张大小听打印机的，信纸和 A4 共用一套尺寸 */
function sheet(b){const p=H.plan(b.kind,SD.parse(b.set)),W=H.weeks(p),k=H.find(b.kind),box=v=>v==null||v===''?'<u></u>':`<u>${h(v)}</u>`,goose=b.kind==='goose';
  const cell=c=>{if(c.day==null)return`<td class="off"><b>${SD.fmt(c.date,'short')}</b></td>`;const stop=c.day===p.stop,win=c.day>=p.lo&&c.day<=p.hi,tx=c.events.map(h);if(win&&!tx.length)tx.push('Could hatch');
    return`<td class="${stop?'stop ':''}${win||c.day===p.days?'win ':''}${c.events.length?'ev':''}"><b>${SD.fmt(c.date,'short')}</b><i>Day ${c.day}</i>${tx.map(x=>`<p>${x}</p>`).join('')}${c.turn?'<span><s></s><s></s><s></s></span>':''}</td>`};
  return`<section class="esheet w${W.length}" style="--w:${W.length}"><header><h2>${h(H.BIRDS[k.bird].name)} eggs${k.label===H.BIRDS[k.bird].name||/^Most/.test(k.label)?'':`, ${h(k.label)}`}</h2><dl><div><dt>Batch</dt><dd>${box(b.name)}</dd></div><div><dt>Eggs set</dt><dd>${box(b.eggs)}</dd></div><div><dt>Date set</dt><dd>${SD.fmt(p.set,'year')}</dd></div><div><dt>Hatch day about</dt><dd>${SD.fmt(p.set+p.days,'year')}</dd></div></dl></header>
<table><thead><tr>${['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map(d=>`<th>${d}</th>`).join('')}</tr></thead><tbody>${W.map(w=>`<tr>${w.map(cell).join('')}</tr>`).join('')}</tbody></table>
<footer><p class="fill"><span>Clear, taken out ${box(b.clear)}</span><span>Stopped at last candling ${box(b.stopped)}</span><span>Hatched ${box(b.hatched)}</span></p><p class="keep">Day ${k.candle[0]}: mark doubtful eggs and leave them in. Check them again on day ${k.second}.</p><p>Fill in a circle each time you turn the eggs. Hatch dates are estimates. Follow the manual for your incubator first.${goose?' Some goose growers cool and mist the eggs daily from day 4 to 27. See the goose page.':''} straw-down.github.io</p></footer></section>`}
let css=null;function clean(){document.body.classList.remove('printing');$('#sheets').replaceChildren();css?.remove();css=null}
function print(L){clean();$('#sheets').innerHTML=L.map(sheet).join('');css=el('style',{},'@page{size:landscape;margin:8mm}');document.head.append(css);document.body.classList.add('printing');window.print()}
addEventListener('afterprint',clean);
$('#print').addEventListener('click',()=>plan()&&print([current()]));$('#printall').addEventListener('click',()=>print(load()));

/* 打开页面：有存着的、还没孵完的就接着用，没有就从今天算起 */
function start(){const L=load(),m=location.hash.match(/^#batch=(.+)$/);let id='';try{id=m?decodeURIComponent(m[1]):''}catch(e){}
  const mine=L.filter(b=>H.find(b.kind).bird===bird),b=mine.find(x=>x.id===id)||mine.filter(x=>today()-SD.parse(x.set)<=H.find(x.kind).hi+3).sort((x,y)=>SD.parse(y.set)-SD.parse(x.set))[0];
  if(b)open(b);else{sync();draw()}list();if(m&&b)$('#calendar').scrollIntoView()}
start();addEventListener('hashchange',()=>{if(/^#batch=/.test(location.hash))start()});
// 页面开过夜，回来时把「今天」换新
let seen=today();addEventListener('visibilitychange',()=>{if(!document.hidden&&today()!==seen){const fresh=!st.touched&&!st.id&&st.date===seen;seen=today();if(fresh)st.date=seen;sync();draw();list()}});
})();
/* A quick sideways drag can look like a flick, and the browser then ignores the next tap. Holding the move here stops that. */
(function(el){if(!el)return;let a=null;
el.addEventListener('touchstart',e=>{a=e.touches[0]},{passive:true});
el.addEventListener('touchmove',e=>{const t=e.touches[0];if(!a||!e.cancelable||Math.abs(t.clientX-a.clientX)<=Math.abs(t.clientY-a.clientY))return;e.preventDefault();const r=el.getBoundingClientRect(),w=26,v=Math.round(Math.max(0,Math.min(1,(t.clientX-r.left-w/2)/(r.width-w)))*el.max);if(+el.value!==v){el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}},{passive:false});
})(document.querySelector('#cday'));
