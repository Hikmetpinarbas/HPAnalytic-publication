/* Source-pinned count composition, never shot locations or Twelve data. */
(() => {
'use strict';
if(!window.d3)return;
const d3=window.d3,ns='http://www.w3.org/2000/svg';
for(const fig of document.querySelectorAll('[data-hpa-count-ring]')){
 const data=JSON.parse(fig.querySelector('script[type="application/json"]').textContent);
 if(data.source!=='SportsBase'||!Array.isArray(data.parts)||data.parts.length!==2||data.parts.some(p=>!Number.isFinite(p.value)||p.value<0))continue;
 const total=data.parts.reduce((a,p)=>a+p.value,0);if(!total)continue;
 const svg=d3.select(fig.querySelector('svg')),g=svg.select('.ring-layer'),track=fig.querySelector('.ring-ticker'),read=fig.querySelector('.ring-readout');
 let pin=null,hover=null;const arc=d3.arc().innerRadius(54).outerRadius(71).padAngle(.035).cornerRadius(4);
 const pie=d3.pie().sort(null).value(d=>d.value).startAngle(0).endAngle(2*Math.PI);
 const slices=pie(data.parts),paths=g.selectAll('path').data(slices).join('path')
  .attr('d',arc).attr('fill',(d,i)=>i?'#8A8A93':'#B4FF39').attr('opacity',1)
  .attr('tabindex',0).attr('role','button').attr('aria-label',d=>d.data.label+' '+d.data.value);
 const buttons=data.parts.map((p,i)=>{
  const b=document.createElement('button');b.type='button';b.textContent=p.label+' · '+p.value.toLocaleString('tr-TR');
  track.append(b);return b;
 });
 const paint=()=>{
  const active=hover??pin;
  paths.attr('opacity',(d,i)=>active===null||i===active?1:.28);
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(pin===i)));
  read.textContent=active===null?data.context:data.parts[active].label+' · '+data.parts[active].value.toLocaleString('tr-TR')+' / '+total.toLocaleString('tr-TR');
 };
 const pinAt=i=>{pin=pin===i?null:i;hover=null;paint()};
 paths.on('pointerenter',(e,d)=>{if(e.pointerType==='mouse'){hover=d.index;paint()}})
  .on('pointerleave',()=>{hover=null;paint()}).on('focus',(e,d)=>{hover=d.index;paint()}).on('blur',()=>{hover=null;paint()})
  .on('click',(e,d)=>pinAt(d.index)).on('keydown',(e,d)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pinAt(d.index)}else if(e.key==='Escape'){pin=hover=null;paint()}});
 buttons.forEach((b,i)=>{b.addEventListener('click',()=>pinAt(i));b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=i;paint()}});b.addEventListener('pointerleave',()=>{hover=null;paint()})});
 paint();
}
})();
