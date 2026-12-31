// 照蛋示意图：给种类、天数和状态，返回一段 SVG 和该看什么、该怎么办的文字。浏览器和 Node 共用
// 长势按鸡蛋折算：放蛋到停翻折成 0–18 天，停翻到出壳折成 18–21 天
// 气室高低量自明尼苏达大学那张图（第 7、14、18 天约占蛋高 9%、15%、25%）；鸭蛋停翻那天约三分之一（康奈尔）
(function(root){
const H=typeof module!=='undefined'?require('../hatch.js'):root.HD;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ease=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const f=n=>Math.round(n*10)/10;
// 折算成鸡蛋的第几天
const eq=(id,day)=>{const k=H.find(id);return day<=k.stop?day*18/k.stop:18+Math.min(3,(day-k.stop)*3/(k.days-k.stop))};
const isDuck=id=>H.find(id).bird==='duck';
function air(id,day){const e=Math.min(18,eq(id,day)),p=[[0,2.5],[7,9],[14,15],[18,isDuck(id)?33:25]];for(let i=1;i<p.length;i++)if(e<=p[i][0])return mix(p[i-1][1],p[i][1],(e-p[i-1][0])/(p[i][0]-p[i-1][0]));return p[3][1]}
// 每种蛋的长宽比和对着灯的颜色
const LOOK={chicken:{r:1.32,c:['#ffe6a0','#ffb04a','#b8430f']},duck:{r:1.38,c:['#fbf0b4','#f4c25a','#a9620f']},quail:{r:1.27,c:['#ffe6a8','#f2ac55','#9a4413'],spots:22},turkey:{r:1.35,c:['#ffe8ae','#f9b45a','#b04d14'],spots:44},goose:{r:1.5,c:['#fff2c4','#fbc768','#b3611a']}};
const rng=s=>()=>{s=(s*16807)%2147483647;return s/2147483647};
const EH=340,TOP=30,CX=150;
function shape(r){const W=EH/r/2,at=t=>[CX+W*Math.sin(t)*(1+.13*Math.cos(t)-.05*Math.sin(t)**2),TOP+EH/2-EH/2*Math.cos(t)];
  let d='';for(let i=0;i<96;i++){const[x,y]=at(i/96*2*Math.PI);d+=(i?'L':'M')+f(x)+' '+f(y)}
  // 某个高度上蛋壳的半宽
  const half=y=>{const c=clamp((TOP+EH/2-y)/(EH/2),-1,1);return at(Math.acos(c))[0]-CX};return{d:d+'Z',W,half}}
// 血管：从胚胎往外分叉。每次画出来都一样，只随天数长大
function veins(grow,cx,cy,W){const R=rng(77);let o='';const go=(x,y,a,len,w,n)=>{let d=`M${f(x)} ${f(y)}`;for(let i=0;i<3;i++){const b=a+(R()-.5)*.7,x1=x+Math.cos(b)*len/3,y1=y+Math.sin(b)*len/3;d+=`Q${f(x+Math.cos(a)*len/6)} ${f(y+Math.sin(a)*len/6)} ${f(x1)} ${f(y1)}`;x=x1;y=y1;a=b;if(n&&i)go(x,y,a+(i%2?.75:-.75)*(R()>.3?1:-1),len*.6,w*.6,n-1)}o+=`<path d="${d}" stroke-width="${f(w)}"/>`};
  for(let i=0;i<8;i++)go(cx,cy,i/8*2*Math.PI+.3+(R()-.5)*.35,W*1.15*grow*(Math.sin(i/8*2*Math.PI+.3)>.4?1.35:1),3.4,2);return o}
let uid=0;
// o.labels 要不要标字；o.title 给读屏的一句话
function svg(id,day,state,o={}){const k=H.find(id),L=LOOK[k.bird],S=shape(L.r),e=eq(id,day),u='c'+(o.id||++uid),pct=air(id,day)/100,labels=[];
  const tilt=mix(.3,.6,ease(4,18,e))*(isDuck(id)?.8:1),yc=TOP+EH*pct,yl=yc+EH*pct*tilt,yr=yc-EH*pct*tilt,xl=CX-S.W*1.1,xr=CX+S.W*1.1;
  const line=`M${f(xl)} ${f(yl)}Q${CX} ${f(yc+EH*pct*.22+3)} ${f(xr)} ${f(yr)}`;
  const early=e<4,ex=CX+8,ey=mix(TOP+EH*.36,TOP+EH*.42,ease(4,12,e));let inn='';
  const yolk=a=>`<ellipse cx="${CX+4}" cy="${TOP+EH*.5}" rx="${f(S.W*.58)}" ry="${f(S.W*.56)}" fill="#a8480c" opacity="${a}" filter="url(#${u}b)"/>`;
  if(state==='clear'||early){inn=yolk(state==='clear'?.34:.3);labels.push(['Soft yolk',[CX+S.W*.42,TOP+EH*.52],212])}
  else if(state==='growing'){const g=mix(.42,1,ease(4,9,e)),dark=ease(8.5,17.6,e);
    inn=yolk(f(.34*(1-dark)));
    inn+=`<g fill="none" stroke="#a51d12" stroke-linecap="round" opacity="${f(clamp((e-3.2)/1.2,0,1)*.9)}">${veins(g,ex,ey,S.W)}</g>`;
    // 黑影从胚胎往四周长，最后占满，只剩气室透光。用气室那条线裁上边
    const my=mix(ey+24,TOP+EH*.6,dark),mx=mix(28,S.W*1.55,dark),mh=mix(22,EH*.62,dark);
    if(dark>0)inn+=`<g clip-path="url(#${u}q)"><ellipse cx="${CX-2}" cy="${f(my)}" rx="${f(mx)}" ry="${f(mh)}" fill="#2a0903" opacity="${f(mix(.6,.95,dark))}" filter="url(#${u}b)"/><path d="M${f(CX-mx*.7)} ${f(my+mh*.1)}q${f(mx*.5)} ${f(-mh*.75)} ${f(mx*1.1)} ${f(-mh*.4)}q${f(mx*.6)} ${f(mh*.5)} ${f(-mx*.1)} ${f(mh*.95)}q${f(-mx*.8)} ${f(mh*.3)} ${f(-mx)} ${f(-mh*.55)}Z" fill="#2a0903" opacity="${f(.85*ease(.08,.4,dark))}" filter="url(#${u}s)"/></g>`;
    const s=mix(6,34,ease(4,14,e));
    inn+=`<g fill="#2a0903" opacity="${f(mix(.85,.95,dark))}"><ellipse cx="${ex}" cy="${f(ey)}" rx="${f(s)}" ry="${f(s*.72)}" transform="rotate(-24 ${ex} ${f(ey)})"/><circle cx="${f(ex+s*.85)}" cy="${f(ey-s*.55)}" r="${f(s*.52)}"/></g>`;
    if(e<8.5)labels.push(['Dark spot',[ex+s*.6,ey],188],['Thin veins',[CX+S.W*.62,TOP+EH*.6],250]);
    else if(e<15.5)labels.push(['Veins',[CX+S.W*.72,ey+4],180],['Dark shape',[CX+mx*.3,my+mh*.2],262]);
    else labels.push([e<16.8?'Mostly dark':'All dark',[CX+S.W*.5,TOP+EH*.6],234]);
  }else{// 停了：早的是一圈血，晚的是一块贴壳的暗影，血管散了
    const late=ease(8.5,11,e),ring=1-late*.75,rr=S.W*.5;let p='';const R=rng(31);for(let i=0;i<=40;i++){const a=i/40*2*Math.PI,q=rr*(1+.09*Math.sin(3*a+1)+.05*Math.sin(5*a));p+=(i?'L':'M')+f(CX-2+q*Math.cos(a)*1.08)+' '+f(ey+26+q*Math.sin(a)*.92)}
    inn=yolk(.36)+`<path d="${p}Z" fill="none" stroke="#9c140d" stroke-width="7" stroke-linejoin="round" opacity="${f(ring*.88)}" stroke-dasharray="${late>.5?'46 30 90 22':'none'}"/><path d="${p}Z" fill="none" stroke="#9c140d" stroke-width="17" opacity="${f(ring*.25)}" filter="url(#${u}s)"/>`;
    const m=ease(8.5,15,e);
    if(m>0){inn+=`<g filter="url(#${u}b)" fill="#4a1c08" opacity="${f(.3+.42*m)}">`;for(let i=0;i<7;i++)inn+=`<ellipse cx="${f(CX+(R()-.5)*S.W*1.3)}" cy="${f(TOP+EH*(.46+R()*.42))}" rx="${f((24+R()*30)*(.5+m*.5))}" ry="${f((18+R()*24)*(.5+m*.5))}"/>`;inn+='</g>'}
    const bx=mix(CX-4,CX-S.W*.5,late),by=mix(ey+26,TOP+EH*.56,late),s=mix(7,30,late);
    inn+=`<ellipse cx="${f(bx)}" cy="${f(by)}" rx="${f(s)}" ry="${f(s*1.15)}" fill="#260703" opacity=".9" filter="url(#${u}s)"/>`;
    if(late<.5)labels.push(['Blood ring',[CX+rr*1.02,ey+34],200],['No veins',[CX+S.W*.6,TOP+EH*.76],290]);else labels.push(['No veins',[CX+S.W*.62,TOP+EH*.42],180],['Dark patch',[bx+s*.6,by+6],246]);
  }
  if(e>=2)labels.unshift(['Air cell',[CX+S.W*.18,mix(TOP+4,yc,.45)],pct>.2?62:52]);
  let sp='';if(L.spots){const R=rng(k.bird==='quail'?913:4021);for(let i=0;i<L.spots;i++){const y=TOP+14+R()*(EH-30),w=S.half(y),q=k.bird==='quail';sp+=`<ellipse cx="${f(CX+(R()*2-1)*w)}" cy="${f(y)}" rx="${f(q?3+R()*11:1.2+R()*2.6)}" ry="${f(q?2.5+R()*8:1.2+R()*2.2)}" transform="rotate(${f(R()*180)} ${CX} ${f(y)})"/>`}sp=`<g fill="#4d1d08" opacity="${k.bird==='quail'?.5:.42}">${sp}</g>`}
  const lab=o.labels?`<g class="cl">${labels.map(([t,[x,y],ly])=>`<path d="M${f(x)} ${f(y)}L304 ${ly}"/><circle cx="${f(x)}" cy="${f(y)}" r="3.5"/><text x="310" y="${ly+7}">${t}</text>`).join('')}</g>`:'';
  return`<svg class="cs" viewBox="0 0 ${o.labels?440:300} 400" role="img" aria-label="${o.title||say(id,day,state)}"><defs><radialGradient id="${u}g" cx=".5" cy=".12" r=".95"><stop offset="0" stop-color="${L.c[0]}"/><stop offset=".42" stop-color="${L.c[1]}"/><stop offset="1" stop-color="${L.c[2]}"/></radialGradient><radialGradient id="${u}h"><stop offset="0" stop-color="${L.c[1]}" stop-opacity=".5"/><stop offset="1" stop-color="${L.c[1]}" stop-opacity="0"/></radialGradient><clipPath id="${u}p"><path d="${S.d}"/></clipPath><clipPath id="${u}q"><path d="${line}V${TOP+EH+20}H${f(xl)}Z"/></clipPath><filter id="${u}b" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="11"/></filter><filter id="${u}s" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter></defs><ellipse cx="${CX}" cy="${TOP+EH*.38}" rx="150" ry="190" fill="url(#${u}h)"/><g clip-path="url(#${u}p)"><path d="${S.d}" fill="url(#${u}g)"/>${inn}<path d="${line}V-20H${f(xl)}Z" fill="${L.c[0]}" opacity=".96"/><path d="${line}" fill="none" stroke="#7a2a08" stroke-width="2.5" opacity=".75"/>${sp}<path d="${S.d}" fill="none" stroke="#5c1c04" stroke-width="16" opacity=".4" filter="url(#${u}s)"/></g>${lab}</svg>`}
const NAME={growing:'growing',clear:'clear',stopped:'stopped'};
const say=(id,day,state)=>`Drawing of a ${H.find(id).label.toLowerCase().replace(/^most ducks$/,'duck')} egg held to a light on day ${day}: ${NAME[state]}. ${info(id,day,state).see}`;
// 该看什么、该怎么办。原则：宁可多留几天，不让人扔掉活蛋
// 第一次照（第 7 天）只做记号、放回去。德州农工：第 8 到 12 天才容易确认有没有胚胎；马里兰第 10 天照；明尼苏达第 10 天还没怎么长的才拿掉
// SECOND 是第二次看的日子，到这天才会说「拿掉」。鸡第 10 天，别的按长势折算，并尽量落在日历上本来就要照蛋的那天
const SECOND=Object.fromEntries(Object.values(H.BIRDS).flatMap(b=>b.kinds.map(k=>[k.id,k.second])));
function info(id,day,state){const k=H.find(id),e=eq(id,day),c0=k.candle[0],c2=SECOND[id],after=day>k.stop,at=day===k.stop,again=e>=14?k.stop:Math.min(day+3,k.stop);let see,act;
  const early=`Too early to call. Leave it in and look on day ${c0}.`,mark=`Do not take it out yet. Pencil a mark on it, put it back and look again on day ${Math.max(c2,Math.min(day+3,k.stop))}.`;
  const sure=at?'Not sure? Leave it in for the hatch.':again===k.stop?`Not sure? Put it back and look again on day ${k.stop}, the last day of turning.`:`Not sure? Put it back and look again in three days, on day ${again}.`;
  if(state==='growing'){see=e<4?'Not much yet, just a soft yolk shadow. In chicken eggs the first growth shows around day 4 or 5.':e<6.9?'A small dark spot with thin red veins running out from it.':e<8.5?'A dark spot with thin red veins that reach out to the shell.':e<13.5?'A bigger dark shape, with firm, distinct veins under the shell.':e<16.8?'Mostly dark. You can usually make out the chick, and light still comes through near the wide end.':'Nearly all dark, except for the air cell at the wide end.';
    act=!day?`Set it and leave it alone. First look is on day ${c0}.`:day<c0?`Leave it in and keep turning. First look is on day ${c0}.`:e<4?`Keep it, even if you see nothing. These eggs grow slowly, so look again on day ${day+3}.`:at?'Keep it. Turn it one last time, raise the humidity and shut the lid.':'Keep it. Put it back within a few minutes and carry on turning.'}
  else if(state==='clear'){see=e<4?'Light comes through, with a soft yolk shadow. At this age an egg that is growing looks the same.':'Light shines right through. There is a soft yolk shadow, but no dark spot and no veins.';
    act=day<c0?early:day<c2?mark:`If light still shines right through the whole egg and nothing has changed since your last look, take it out. It was not fertile, or it stopped very early. ${sure}`}
  else{see=e<4?'Nothing you can tell apart yet. A stopped egg and a growing one look alike at this age.':e<9.7?'A ring or smear of blood, with no clear veins.':e<13.5?'A dark patch that may be stuck to one side. The veins have faded, and it has not grown like the others.':'A dark patch with no veins you can see. A healthy egg is mostly dark at this age too, so the two are easy to mix up.';
    act=day<c0?early:day<c2?mark:e<13.5?`If the ring or patch looks the same as last time and there are still no veins, take it out. ${sure}`:'Leave it in for the hatch. Take it out only if it smells or leaks.'}
  if(after){act=day>=k.days?'Leave the lid shut while the hatch is going. Candle what is left once it is over.':'Do not open the lid to look. The eggs need the heat and the moisture now, so sort them out after the hatch.'}
  const n=Math.round(Math.min(21,e)),cell=k.bird==='chicken'?({7:'On day 7 the air cell takes up about 9% of the egg’s height.',14:'On day 14 the air cell takes up about 15% of the egg’s height.',18:'On day 18 the air cell takes up about 25% of the egg’s height, and it sits at a slant.'}[day]||''):id==='duck'&&day===25?'By day 25 the air cell fills about a third of the egg.':'';
  return{see,act,cell,as:k.bird==='chicken'?'':`Drawn from the way chicken eggs grow. This matches a chicken egg on about day ${n}.`}}
const api={svg,info,eq,air,SECOND};if(typeof module!=='undefined')module.exports=api;else root.CANDLE=api;
})(this);
