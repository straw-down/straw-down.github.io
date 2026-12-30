// 日子怎么算、清单怎么存成文件。没有界面，网页和测试共用
// 日期一律用「从 1970 起第几天」的整数来加减，不碰时区和夏令时。配种那天算第 0 天
(function(root){
const MS=864e5;
// days 平均，lo–hi 平常范围，watch 从第几天起守着。出处见 出处.md
const SPECIES={
  cow:{name:'Cow',young:'calf',birth:'calving',male:'bull',plans:[{days:283,lo:273,hi:296,watch:273,label:'283 days, traditional'},{days:279,lo:269,hi:288,watch:269,label:'279 days, Angus'}]},
  horse:{name:'Horse',early:326,young:'foal',birth:'foaling',male:'stallion',plans:[{days:340,lo:320,hi:370,watch:320}]},
  goat:{name:'Goat',young:'kid',birth:'kidding',male:'buck',plans:[{days:150,lo:145,hi:155,watch:145}]},
  sheep:{name:'Sheep',young:'lamb',birth:'lambing',male:'ram',plans:[{days:147,lo:144,hi:151,watch:144}]},
  pig:{name:'Pig',young:'litter',birth:'farrowing',male:'boar',plans:[{days:114,lo:113,hi:117,watch:107}]}};
const ALIAS={cow:'cow cows cattle heifer beef dairy',horse:'horse horses mare equine',goat:'goat goats doe nanny caprine',sheep:'sheep ewe ewes ovine',pig:'pig pigs sow gilt swine hog porcine'};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const make=(y,m,d)=>{const t=new Date(Date.UTC(2000,m-1,d));t.setUTCFullYear(y,m-1,d);return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d&&y>=1950&&y<=2150?t.getTime()/MS:null};
const parts=n=>{const d=new Date(n*MS);return{y:d.getUTCFullYear(),m:d.getUTCMonth()+1,d:d.getUTCDate(),w:d.getUTCDay()}};
const iso=n=>{const p=parts(n);return p.y+'-'+String(p.m).padStart(2,'0')+'-'+String(p.d).padStart(2,'0')};
// 认得 2027-03-04、Mar 4, 2027、4 Mar 2027 和 3/4/2027。斜线日期按 order 读：dmy 日在前，mdy 月在前；没给 order 就月在前、前面大于 12 才当日
const SL=/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/;
function parse(s,order){s=String(s||'').trim();let m;
  if(m=s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/))return make(+m[1],+m[2],+m[3]);
  if(m=s.match(SL)){const y=+m[3]<100?2000+ +m[3]:+m[3];return(order?order==='dmy':+m[1]>12)?make(y,+m[2],+m[1]):make(y,+m[1],+m[2])}
  const mo=x=>MON.findIndex(q=>x.toLowerCase().startsWith(q.toLowerCase()))+1;
  if(m=s.match(/^([A-Za-z]{3,9})\.? (\d{1,2}),? (\d{4})$/))return mo(m[1])?make(+m[3],mo(m[1]),+m[2]):null;
  if(m=s.match(/^(\d{1,2})[ -]([A-Za-z]{3,9})[ -](\d{4})$/))return mo(m[2])?make(+m[3],mo(m[2]),+m[1]):null;
  return null}
const today=(d=new Date())=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/MS;
const fmt=(n,o)=>{const p=parts(n),s=MON[p.m-1]+' '+p.d;return o==='short'?s:o==='year'?s+', '+p.y:DOW[p.w]+', '+s+', '+p.y};
// 两头日期写成一段，同年只写一次年份
const span=(a,b)=>a===b?fmt(a,'year'):parts(a).y===parts(b).y?fmt(a,'short')+' to '+fmt(b,'year'):fmt(a,'year')+' to '+fmt(b,'year');
function plan(sp,days){const L=SPECIES[sp].plans,p=L[0];days=+days||p.days;const hit=L.find(x=>x.days===days);if(hit)return hit;const k=days-p.days;return{days,lo:p.lo+k,hi:p.hi+k,watch:p.watch+k,own:true}}
const limits=sp=>{const d=SPECIES[sp].plans[0].days;return[Math.round(d*.85),Math.round(d*1.15)]};
// 一头的所有日子。to 是和公畜在一起的最后一天，没有就等于 bred
function dates(a){const p=plan(a.sp,a.days),b=a.bred,t=a.to&&a.to>b?a.to:b;return{watch:b+p.watch,lo:b+p.lo,due:b+p.days,dueTo:t+p.days,hi:t+p.hi,p}}
// 马才有：不到 326 天生的算早产。只知道一段日子时，后面那段也可能早
function early(a){const k=SPECIES[a.sp].early;if(!k)return'';const x=fmt(a.bred+k,'year'),y=a.to&&a.to>a.bred?fmt(a.to+k,'year'):'';return y?`A foal born before ${x} is early, and one before ${y} may be. Call your vet.`:`A foal born before ${x} is early. Call your vet.`}
function state(a,now){const d=dates(a),n=(k,w)=>k+' '+w+(k===1?'':'s');
  if(a.born)return{k:'born',t:`Born at ${n(a.born-a.bred,'day')}`};
  if(now>d.hi)return{k:'late',t:`${n(now-d.hi,'day')} past the usual range`};
  if(now>=d.watch)return{k:'watch',t:now<d.due?`Watch now, due in about ${n(d.due-now,'day')}`:now<=d.dueTo?'Watch now, due any day':'Watch now, past the average'};
  return{k:'wait',t:`Start watching in ${n(d.watch-now,'day')}`}}
const sorted=L=>[...L].sort((a,b)=>(a.born?1:0)-(b.born?1:0)||(a.born?b.born-a.born:dates(a).due-dates(b).due)||a.name.localeCompare(b.name,'en',{numeric:true}));

// ---------- 清单文件（CSV） ----------
const HEAD=['Animal','Name or tag','Bred','Last day with male','Days','Born','Start watching','Due about','Usual range ends'];
const q=s=>/[",\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;
const toCSV=L=>'\ufeff'+[HEAD,...L.map(a=>{const d=dates(a);return[SPECIES[a.sp].name,a.name,iso(a.bred),a.to?iso(a.to):'',d.p.days,a.born?iso(a.born):'',iso(d.watch),iso(d.due),iso(d.hi)]})].map(r=>r.map(x=>q(String(x))).join(',')).join('\r\n')+'\r\n';
function rows(t){t=t.replace(/^\ufeff/,'');const first=t.split(/\r?\n/,1)[0],sep=[',',';','\t'].map(c=>[c,first.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0];const out=[];let r=[],c='',in_=false;
  for(let i=0;i<t.length;i++){const x=t[i];if(in_){if(x==='"'){if(t[i+1]==='"'){c+='"';i++}else in_=false}else c+=x}else if(x==='"'&&!c)in_=true;else if(x===sep){r.push(c);c=''}else if(x==='\n'||x==='\r'){if(x==='\r'&&t[i+1]==='\n')i++;r.push(c);out.push(r);r=[];c=''}else c+=x}
  if(c||r.length){r.push(c);out.push(r)}return out.map(r=>r.map(x=>x.trim())).filter(r=>r.some(Boolean))}
const kind=s=>{s=String(s||'').toLowerCase().trim();return Object.keys(ALIAS).find(k=>ALIAS[k].split(' ').includes(s))||null};
// 返回 {list, bad:[[行号, 原因]], odd:[[行号, 没采用的天数, 换成的天数, 下限, 上限]]}。old 里已有的（同种、同名、同一天配种）跳过
// 斜线日期先看整个文件：有一个只能日在前，就全按日在前；反过来同理。两种都有给 mixed，都分不清给 ask，这两种情况一头都不读
function fromCSV(t,old=[],fallback=null,order=null){
  const R=rows(t),list=[],bad=[],odd=[];let same=0;if(!R.length)return{list,bad,odd,same};
  const H=R[0].map(x=>x.toLowerCase()),find=(...w)=>H.findIndex(h=>w.some(k=>h===k||h.startsWith(k)));
  const ix={sp:find('animal','species','kind'),name:find('name','tag','id'),bred:find('bred','breeding','date bred','service','ai date','exposed'),to:find('last day','bred to','to','pulled'),days:find('days','gestation'),born:find('born','birth')},head=ix.bred>=0;
  if(!head)Object.assign(ix,{sp:0,name:1,bred:2,to:3,days:4,born:5}); // 没有表头就按自家的顺序读
  const seen=[ix.bred,ix.to,ix.born,...(head?H.map((h,i)=>/^(start watching|due about|usual range)/.test(h)?i:-1):[])].filter(i=>i>=0);let D=null,M=null,Q=null;
  R.slice(head?1:0).forEach((r,i)=>seen.forEach(k=>{const m=(r[k]||'').match(SL);if(!m)return;const d=parse(r[k],'dmy'),e=parse(r[k],'mdy'),at=[i+(head?2:1),r[k]];if(d!==null&&e===null)D=D||at;else if(e!==null&&d===null)M=M||at;else if(d!==null&&d!==e)Q=Q||[r[k],e,d]}));
  if(!order){if(D&&M)return{list,bad,odd,same,mixed:[D,M]};order=D?'dmy':M?'mdy':null;if(!order&&Q)return{list,bad,odd,same,ask:Q}}
  R.slice(head?1:0).forEach((r,i)=>{const n=i+(head?2:1),g=k=>ix[k]>=0?r[ix[k]]||'':'',sp=ix.sp>=0&&g('sp')?kind(g('sp')):fallback;
    if(!sp)return bad.push([n,'no animal I know']);const b=parse(g('bred'),order);if(b===null)return bad.push([n,g('bred')?'cannot read the date '+g('bred').slice(0,20):'no breeding date']);
    const a={sp,name:clean(g('name')),bred:b},to=g('to')?parse(g('to'),order):null,bo=g('born')?parse(g('born'),order):null,d=+g('days'),[lo,hi]=limits(sp);if(!a.name)a.name=SPECIES[sp].name+' '+(list.length+1);
    if(g('to')&&(to===null||to<b||to-b>366))return bad.push([n,'last day with the male does not fit']);if(to>b)a.to=to;
    if(g('born')&&(bo===null||bo<=b))return bad.push([n,'birth date does not fit']);if(bo)a.born=bo;
    const df=SPECIES[sp].plans[0].days,out=g('days')&&!(d>=lo&&d<=hi);if(!out&&d&&d!==df)a.days=Math.round(d);
    if([...old,...list].some(x=>x.sp===a.sp&&x.name===a.name&&x.bred===a.bred)){same++;return}if(out)odd.push([n,g('days').slice(0,12),df,lo,hi]);list.push(a)});
  return{list,bad,odd,same,order:D||M||Q?order:null}}
const clean=s=>String(s||'').replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,40);

// ---------- 手机日历（ICS） ----------
const enc=new TextEncoder(),esc=s=>s.replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n');
const fold=l=>{let out='',n=0;for(const ch of l){const k=enc.encode(ch).length;if(n+k>75){out+='\r\n ';n=1}out+=ch;n+=k}return out};
function toICS(L,stamp=new Date()){const D=n=>iso(n).replace(/-/g,''),ts=stamp.toISOString().replace(/[-:]/g,'').replace(/\.\d+/,''),o=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Straw Down//Herd calendar//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
  for(const a of L){if(a.born)continue;const d=dates(a),S=SPECIES[a.sp],who=`${a.name} (${S.name.toLowerCase()})`,note=`Bred ${a.to?span(a.bred,a.to):fmt(a.bred,'year')}. Usual range: ${span(d.lo,d.hi)}. These dates are estimates. Ask your vet if something looks wrong.`;
    for(const[k,n,t]of[['watch',d.watch,`Start watching ${who}`],['due',d.due,`${who} due about today`]])o.push('BEGIN:VEVENT',`UID:${a.id}-${k}@strawdown`,`DTSTAMP:${ts}`,`DTSTART;VALUE=DATE:${D(n)}`,`DTEND;VALUE=DATE:${D(n+1)}`,'SUMMARY:'+esc(t),'DESCRIPTION:'+esc(note),'TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT7H','DESCRIPTION:'+esc(t),'END:VALARM','END:VEVENT')}
  o.push('END:VCALENDAR');return o.map(fold).join('\r\n')+'\r\n'}
// 某年每一天配种的预产日，给对照表用
const table=(y,days)=>Array.from({length:12},(_,m)=>{const a=make(y,m+1,1),n=(m<11?make(y,m+2,1):make(y+1,1,1))-a;return Array.from({length:n},(_,i)=>days.map(k=>a+i+k))});
const api={SPECIES,MON,DOW,make,parts,iso,parse,today,fmt,span,plan,limits,dates,early,state,sorted,toCSV,fromCSV,kind,clean,toICS,table};
if(typeof module!=='undefined')module.exports=api;else root.SD=api;
})(this);
