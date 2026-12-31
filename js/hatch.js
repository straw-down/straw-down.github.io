// 孵蛋日子怎么算、日历文件怎么出。没有界面，网页和测试共用。日期都是「从 1970 起第几天」的整数，不碰时区和夏令时
// 放进孵化器那天算第 0 天，第 21 天就是 21 天后的同一天。出处见 出处.md
(function(root){
const MS=864e5;
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const make=(y,m,d)=>{const t=new Date(Date.UTC(2000,m-1,d));t.setUTCFullYear(y,m-1,d);return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d&&y>=1950&&y<=2150?t.getTime()/MS:null};
const parts=n=>{const d=new Date(n*MS);return{y:d.getUTCFullYear(),m:d.getUTCMonth()+1,d:d.getUTCDate(),w:d.getUTCDay()}};
const iso=n=>{const p=parts(n);return p.y+'-'+String(p.m).padStart(2,'0')+'-'+String(p.d).padStart(2,'0')};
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
const span=(a,b)=>a===b?fmt(a,'year'):parts(a).y===parts(b).y?fmt(a,'short')+' to '+fmt(b,'year'):fmt(a,'year')+' to '+fmt(b,'year');
const clean=s=>String(s||'').replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,40);
const SD={MON,make,parts,iso,parse,today,fmt,span,clean};
// days 默认天数，lo–hi 出处里见过的范围，stop 最后翻蛋那天（同一天做最后一次照蛋），candle 前面照蛋的日子，second 第一次做了记号的蛋哪天再看（理由见 src/candle.js）
const BIRDS={
  chicken:{name:'Chicken',young:'chicks',kinds:[{id:'chicken',label:'Chicken',days:21,lo:21,hi:22,stop:18,candle:[7,14],second:10}]},
  duck:{name:'Duck',young:'ducklings',kinds:[{id:'duck',label:'Most ducks',days:28,lo:27,hi:29,stop:25,candle:[7,14],second:14},{id:'muscovy',label:'Muscovy',days:35,lo:33,hi:37,stop:32,candle:[7,14],second:18}]},
  quail:{name:'Quail',young:'chicks',kinds:[{id:'coturnix',label:'Coturnix (Japanese)',days:17,lo:16,hi:18,stop:15,candle:[7],second:10},{id:'bobwhite',label:'Bobwhite',days:23,lo:23,hi:24,stop:20,candle:[7,14],second:12}]},
  turkey:{name:'Turkey',young:'poults',kinds:[{id:'turkey',label:'Turkey',days:28,lo:28,hi:28,stop:25,candle:[7,14],second:14}]},
  goose:{name:'Goose',young:'goslings',kinds:[{id:'goose',label:'Goose',days:30,lo:28,hi:34,stop:27,candle:[7,14],second:14}]}};
const find=id=>{for(const b in BIRDS){const k=BIRDS[b].kinds.find(x=>x.id===id);if(k)return{bird:b,...k}}return null};
// set：放进孵化器那天的整数日。返回按先后排好的每一件事
function plan(id,set){const k=find(id);if(!k||!Number.isInteger(set))return null;const e=[{k:'set',day:0,t:'Set the eggs'}];
  k.candle.forEach((d,i)=>e.push({k:'candle',day:d,t:i?'Candle again':'Candle for the first time'}));
  if(!k.candle.includes(k.second))e.push({k:'check',day:k.second,t:'Check the eggs you marked'});
  e.push({k:'stop',day:k.stop,t:'Last day of turning. Candle, then raise the humidity'});e.push({k:'due',day:k.days,t:'Hatch day, about'});e.sort((a,b)=>a.day-b.day);
  return{...k,set,events:e.map(x=>({...x,date:set+x.day})),from:set+k.lo,to:set+k.hi}}
// 反过来：想在某天出壳，哪天放蛋
const setFor=(id,due)=>{const k=find(id);return k&&Number.isInteger(due)?due-k.days:null};
// 打印日历：盖住放蛋到最晚出壳的整周，周日开头。每格：日期、第几天、翻不翻蛋、这天要做什么
function weeks(p){const w0=p.set-SD.parts(p.set).w,last=Math.max(p.to,p.set+p.days),end=last+6-SD.parts(last).w,out=[];
  for(let n=w0;n<=end;n+=7)out.push(Array.from({length:7},(_,i)=>{const d=n+i,day=d-p.set,inn=day>=0&&d<=last;return{date:d,day:inn?day:null,turn:inn&&day>=1&&day<=p.stop,events:inn?p.events.filter(e=>e.day===day).map(e=>e.t):[]}}));
  return out}
// 手机日历文件
function toICS(L,stamp=new Date()){const D=n=>SD.iso(n).replace(/-/g,''),ts=stamp.toISOString().replace(/[-:]/g,'').replace(/\.\d+/,''),esc=s=>s.replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n'),enc=new TextEncoder();
  const fold=l=>{let o='',n=0;for(const c of l){const k=enc.encode(c).length;if(n+k>75){o+='\r\n ';n=1}o+=c;n+=k}return o};
  const o=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Straw Down//Hatching calendar//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
  for(const b of L){const p=plan(b.kind,b.set);if(!p)continue;for(const e of p.events){const t=`${b.name||p.label+' eggs'}: ${e.t}`;
    o.push('BEGIN:VEVENT',`UID:${b.id}-${e.k}${e.day}@strawdown`,`DTSTAMP:${ts}`,`DTSTART;VALUE=DATE:${D(e.date)}`,`DTEND;VALUE=DATE:${D(e.date+1)}`,'SUMMARY:'+esc(t),'DESCRIPTION:'+esc(`Day ${e.day}. Set ${SD.fmt(p.set,'year')}. Hatch dates are estimates.`),'TRANSP:TRANSPARENT','END:VEVENT')}}
  o.push('END:VCALENDAR');return o.map(fold).join('\r\n')+'\r\n'}
const api={BIRDS,find,plan,setFor,weeks,toICS,SD};
if(typeof module!=='undefined')module.exports=api;else root.HD=api;
})(this);
