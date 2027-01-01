/* HPAnalytic Mercek Flow: compact, source-pinned visual strips. */
(function(){
'use strict';
const NS='http://www.w3.org/2000/svg', L='#B4FF39', O='#FF6B35', I='#F4F2EC', M='#8A8A93', D='#2A2A33';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let uid=0;
const el=(tag,cl,parent,txt)=>{const n=document.createElement(tag);if(cl)n.className=cl;if(txt!=null)n.textContent=txt;if(parent)parent.append(n);return n};
const sv=(tag,at,parent)=>{const n=document.createElementNS(NS,tag);for(const k in at)n.setAttribute(k,at[k]);if(parent)parent.append(n);return n};
const fmt=(v,d=2)=>v==null?'—':Number(v).toLocaleString('tr-TR',{maximumFractionDigits:d});
const poly=(pts)=>pts.map(p=>p[0].toFixed(2)+','+p[1].toFixed(2)).join(' ');
/* Equal-scale bubbles: area encodes the value; no geoid/contour decoration. */
function bubble(s,x,y,r,f,color){
 const q=Math.max(0,Math.min(1,Number.isFinite(f)?f:0));
 sv('circle',{cx:x,cy:y,r,fill:'#14151A',stroke:D,'stroke-width':.9},s);
 if(q===0)return;
 const id='hf-bubble-'+(++uid),g=sv('radialGradient',{id,cx:'30%',cy:'25%',r:'80%'},sv('defs',{},s));
 sv('stop',{offset:'0%','stop-color':color,'stop-opacity':.88},g);
 sv('stop',{offset:'100%','stop-color':color,'stop-opacity':.38},g);
 sv('circle',{cx:x,cy:y,r:r*Math.sqrt(q),fill:'url(#'+id+')',stroke:color,'stroke-width':1.3,'data-hf-bubble':''},s);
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
  bubble(g,34,48,27,a.values[0]/a.scales[0],L);
  bubble(g,98,48,27,a.values[1]/a.scales[1],O);
 }else bubble(g,66,48,32,a.value/a.scale,L);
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
 // Native swipe/keyboard carousel: never crop a tile during automatic motion.
 view.classList.add('hf-snap');
 view.addEventListener('keydown',e=>{
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  e.preventDefault();
  const step=group.firstElementChild?.getBoundingClientRect().width||view.clientWidth;
  view.scrollBy({left:(e.key==='ArrowRight'?1:-1)*step,behavior:reduced.matches?'auto':'smooth'});
 });
 const reveal=()=>{
  if(reduced.matches)return;
  host.querySelectorAll('.hf-glyph circle[data-hf-bubble]').forEach(n=>{
   if(n.animate)n.animate([{opacity:.25,transform:'scale(.72)'},{opacity:1,transform:'scale(1)'}],
    {duration:420,easing:'cubic-bezier(.22,1,.36,1)'});
  });
 };
 if('IntersectionObserver' in window){
  const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){reveal();io.disconnect()}},{threshold:.25});
  io.observe(view);
 }else reveal();
}

function boot(){
 const hosts=[...document.querySelectorAll('[data-hpa-flow]')];if(!hosts.length)return;
 fetch('/assets/mercek-flow-r120/data.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(d=>hosts.forEach(h=>mount(h,d))).catch(()=>{});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
