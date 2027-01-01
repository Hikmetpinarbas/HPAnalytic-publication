/* HPAnalytic Mercek Flow R120: compact, source-pinned visual strips. */
(function(){
'use strict';
const NS='http://www.w3.org/2000/svg', L='#B4FF39', O='#FF6B35', I='#F4F2EC', M='#8A8A93', D='#2A2A33';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let uid=0;
const el=(tag,cl,parent,txt)=>{const n=document.createElement(tag);if(cl)n.className=cl;if(txt!=null)n.textContent=txt;if(parent)parent.append(n);return n};
const sv=(tag,at,parent)=>{const n=document.createElementNS(NS,tag);for(const k in at)n.setAttribute(k,at[k]);if(parent)parent.append(n);return n};
const fmt=(v,d=2)=>v==null?'—':Number(v).toLocaleString('tr-TR',{maximumFractionDigits:d});
const poly=(pts)=>pts.map(p=>p[0].toFixed(2)+','+p[1].toFixed(2)).join(' ');
/* Engraved lenses: enclosed area encodes the value, never a pitch trajectory. */
function lens(s,x,y,rx,ry,f,color){
 const id='hf-grad-'+(++uid),g=sv('linearGradient',{id,x1:'0%',y1:'0%',x2:'100%',y2:'100%'},sv('defs',{},s));
 sv('stop',{offset:'0%','stop-color':color,'stop-opacity':.65},g);
 sv('stop',{offset:'55%','stop-color':color,'stop-opacity':.23},g);
 sv('stop',{offset:'100%','stop-color':color,'stop-opacity':.06},g);
 function path(q){
  const a=rx*q,b=ry*q;
  return 'M'+(x-a)+' '+y+' C'+(x-a*.56)+' '+(y-b)+' '+(x+a*.56)+' '+(y-b)+' '+(x+a)+' '+y+
   ' C'+(x+a*.56)+' '+(y+b)+' '+(x-a*.56)+' '+(y+b)+' '+(x-a)+' '+y+'Z';
 }
 sv('path',{d:path(1),fill:'#14151A',stroke:D,'stroke-width':.9},s);
 for(let i=1;i<5;i++)sv('path',{d:path(i/5),fill:'none',stroke:M,'stroke-opacity':.17,'stroke-width':.55},s);
 const q=Math.sqrt(Math.max(0,Math.min(1,f)));
 if(q>0){
  sv('path',{d:path(q),fill:'url(#'+id+')',stroke:color,'stroke-width':1.3},s);
  for(let i=1;i<8;i++)sv('path',{d:path(q*i/8),fill:'none',stroke:color,'stroke-opacity':.34,'stroke-width':.55},s);
 }
 sv('path',{d:'M'+(x-rx)+' '+y+'H'+(x+rx),stroke:M,'stroke-opacity':.25,'stroke-width':.55},s);
}
function radar(s,metrics,a,b){
 const cx=66,cy=48,r=39,n=metrics.length;
 const pt=(i,v)=>[cx+r*v*Math.cos(-Math.PI/2+2*Math.PI*i/n),cy+r*v*Math.sin(-Math.PI/2+2*Math.PI*i/n)];
 for(let k=1;k<=4;k++)sv('polygon',{points:poly(metrics.map((_,i)=>pt(i,k/4))),fill:'none',stroke:D,'stroke-width':k===4?1:.7},s);
 metrics.forEach((_,i)=>{const p=pt(i,1);sv('path',{d:'M'+cx+' '+cy+'L'+p.join(' '),stroke:M,'stroke-opacity':.38,'stroke-width':.7},s)});
 [[a,L],[b,O]].forEach(([vals,col])=>{
  if(vals.some(v=>v==null))return;
  const pts=vals.map((v,i)=>pt(i,Math.max(0,Math.min(1,v/metrics[i].max))));
  const id='hf-radar-'+(++uid),grad=sv('radialGradient',{id},sv('defs',{},s));
  sv('stop',{offset:'0%','stop-color':col,'stop-opacity':.07},grad);sv('stop',{offset:'100%','stop-color':col,'stop-opacity':.3},grad);
  sv('polygon',{points:poly(pts),fill:'url(#'+id+')',stroke:col,'stroke-width':1.6,'stroke-linejoin':'round'},s);
  pts.forEach(([x,y])=>sv('circle',{cx:x,cy:y,r:2,fill:col,stroke:'#0A0A0C','stroke-width':.7},s));
 });
}
function specs(key,d){
 const k=d.kislyak,b=d.boteli;
 if(key==='kislyak-zones')return {title:'Pas alışları',scope:d.scope.zones+' · Ortak alan ölçeği: 452 alış',items:k.zones.map(z=>({kind:'single',name:z.zone+'. Bölge',value:z.count,scale:Math.max(...k.zones.map(x=>x.count)),lines:[['Alış',fmt(z.count,0),L],['/90',fmt(z.rate,1),M]]}))};
 if(key==='kislyak-roles')return {title:'Rol · alış /90',scope:d.scope.roles+' · Ortak alan ölçeği: 30,72/90',items:k.roles.map(z=>({kind:'pair',name:z.zone+'. Bölge',values:[z.central,z.left],scales:[Math.max(...k.roles.flatMap(x=>[x.central,x.left])),Math.max(...k.roles.flatMap(x=>[x.central,x.left]))],lines:[['Merkez',fmt(z.central,1),L],['Sol',fmt(z.left,1),O]]}))};
 if(key==='kislyak-peers'){
  const p=k.peers,base=p.players[0];
  return {title:'Rol karşılaştırması',scope:d.scope.kislyakPeers+' · Her eksen kendi sabit ölçeğinde.',items:p.players.slice(1).map(q=>({kind:'radar',name:'Kislyak × '+q.name,metrics:p.metrics,values:[base.values,q.values],lines:p.metrics.map((m,i)=>[m.label.replace('İsabetli progresif pas','İsb. prog.').replace('Pas isabeti','Pas').replace('Top kazanımı','Kazanım').replace('Savunma mücadelesi kazanma','Sav. kaz.'),fmt(base.values[i]),L,m.unit,fmt(q.values[i])])}))};
 }
 if(key==='boteli-work')return {title:'Şut / pas · /90',scope:d.scope.boteliWork+' · Ölçek: şut 6,08/90, pas 13,95/90',items:b.work.players.map(p=>({kind:'pair',name:p.name,values:p.values,scales:b.work.metrics.map(m=>m.max),lines:b.work.metrics.map((m,i)=>[m.label,fmt(p.values[i]),i?O:L])}))};
 if(key==='boteli-peers')return {title:'Şut hacmi · /90',scope:d.scope.boteliPeers+' · Ortak alan ölçeği: 3,93/90',items:b.peers.players.map(p=>({kind:'single',name:p.name,value:p.values[0],scale:b.peers.metrics[0].max,lines:[['Şut /90',fmt(p.values[0]),L]]}))};
 return null;
}
function tile(a){
 const t=el('div','hf-tile'),head=el('div','hf-tile-head',t);
 if(a.kind==='radar'){const ns=a.name.split(' × ');el('span','hf-base',head,ns[0]);el('span','hf-cross',head,' × ');el('span','hf-peer',head,ns[1])}else head.textContent=a.name;
 const body=el('div','hf-tile-body',t),g=sv('svg',{viewBox:'0 0 132 96',class:'hf-glyph','aria-hidden':'true',focusable:'false'},body);
 if(a.kind==='radar')radar(g,a.metrics,a.values[0],a.values[1]);
 else if(a.kind==='pair'){
  lens(g,66,26,53,16,a.values[0]/a.scales[0],L);
  lens(g,66,70,53,16,a.values[1]/a.scales[1],O);
 }else lens(g,66,48,53,29,a.value/a.scale,L);
 const list=el('div','hf-values',body);
 for(const [label,value,col,unit,other] of a.lines){
  const row=el('div','hf-value',list),l=el('span','hf-metric',row,label+(unit?' '+unit:''));
  const v=el('b','hf-number',row,value);v.style.color=col;if(other!=null){el('span','hf-sep',v,' / ');el('span','hf-peer',v,other)}
 }
 return t;
}
function mount(host,d){
 const s=specs(host.dataset.hpaFlow,d);if(!s)return;
 host.replaceChildren();host.classList.add('hf');
 const cap=el('div','hf-cap',host);el('span','',cap,s.title);
 const src=el('details','hf-source',cap),sum=el('summary','',src,'ⓘ');sum.setAttribute('aria-label','Kaynak ve kapsam');el('p','',src,s.scope);
 const view=el('div','hf-view',host);view.tabIndex=0;view.setAttribute('role','region');view.setAttribute('aria-label',s.title+' grafikleri; ok tuşlarıyla veya dokunarak kaydırılabilir');
 const track=el('div','hf-track',view), group=el('div','hf-group',track);
 s.items.forEach(a=>group.append(tile(a)));
 const replica=el('div','hf-group hf-replica',track);replica.setAttribute('aria-hidden','true');
 s.items.forEach(a=>replica.append(tile(a)));
 let width=0,x=0,visible=false,hover=false,focus=false,drag=null,hold=performance.now()+1800,last=0,active=false,raf=0;
 const gs=window.gsap&&window.gsap.ticker;
 const wrap=v=>width?((v%width)+width)%width:0;
 function size(){
  const old=width; width=group.getBoundingClientRect().width;
  if(old&&width)x=wrap(x/old*width);else x=wrap(x);
  paint();
 }
 function paint(){if(!reduced.matches)track.style.transform='translate3d('+(-x)+'px,0,0)';}
 function tick(t){
  if(!active)return;
  const dt=last?Math.min(.05,(t-last)/1000):0;last=t;
  if(visible&&!document.hidden&&!hover&&!focus&&!drag&&t>=hold){x=wrap(x+dt*15);paint();host.classList.add('hf-running')}
  else host.classList.remove('hf-running');
  if(!gs)raf=requestAnimationFrame(tick);
 }
 const gsTick=()=>tick(performance.now());
 function sync(){
  const want=visible&&!document.hidden&&!reduced.matches;
  if(want&&!active){active=true;last=0;if(gs)gs.add(gsTick);else raf=requestAnimationFrame(tick)}
  if(!want&&active){active=false;if(gs)gs.remove(gsTick);else cancelAnimationFrame(raf);host.classList.remove('hf-running')}
  if(reduced.matches){track.style.transform='none';view.classList.add('hf-static')}
  else view.classList.remove('hf-static');
 }
 const io='IntersectionObserver' in window?new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)hold=Math.max(hold,performance.now()+900);sync()},{rootMargin:'60px',threshold:.02}):null;
 if(io)io.observe(view);else{visible=true;sync()}
 if('ResizeObserver' in window)new ResizeObserver(size).observe(view);else addEventListener('resize',size,{passive:true});
 view.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hold=performance.now()+1800});
 view.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')hover=false});
 view.addEventListener('focusin',()=>focus=view.matches(':focus-visible'));
 view.addEventListener('focusout',()=>focus=false);
 view.addEventListener('pointerdown',e=>{
  if(reduced.matches||e.button!==0)return;
  focus=false;
  drag={id:e.pointerId,start:e.clientX,x};view.setPointerCapture(e.pointerId);
 });
 view.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return; x=wrap(drag.x+drag.start-e.clientX);paint()});
 const end=e=>{if(drag&&e.pointerId===drag.id){drag=null;hold=performance.now()+2800}};
 view.addEventListener('pointerup',end);view.addEventListener('pointercancel',end);view.addEventListener('lostpointercapture',end);
 view.addEventListener('keydown',e=>{
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();
  if(reduced.matches)view.scrollBy({left:(e.key==='ArrowRight'?1:-1)*280,behavior:'auto'});
  else{x=wrap(x+(e.key==='ArrowRight'?1:-1)*280);paint();hold=performance.now()+2800}
 });
 document.addEventListener('visibilitychange',sync);reduced.addEventListener?.('change',sync);size();sync();
}
function boot(){
 const hosts=[...document.querySelectorAll('[data-hpa-flow]')];if(!hosts.length)return;
 fetch('/assets/mercek-flow-r120/data.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(d=>hosts.forEach(h=>mount(h,d))).catch(()=>{});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
