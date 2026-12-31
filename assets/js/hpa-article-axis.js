/* Article-local comparisons from the existing reviewed chart values. */
(() => {
'use strict';
function boot(){
 const d3=window.d3,g=window.gsap,rm=matchMedia('(prefers-reduced-motion: reduce)');
 if(!d3)return;
 for(const fig of document.querySelectorAll('[data-hpa-axis]')){
  if(fig.dataset.bound)continue;fig.dataset.bound='true';
  const d=JSON.parse(fig.querySelector('script[type="application/json"]').textContent);
  if(d.schema!=='hpa.article-axis.v1')continue;
  const nodes=d3.select(fig).selectAll('.axis-node');
  const track=fig.querySelector('.axis-ticker'),read=fig.querySelector('.axis-readout');
  let pin=null,hover=null;
  const fmt=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:2,minimumFractionDigits:2});
  const btns=d.rows.map((r,i)=>{const b=document.createElement('button');b.type='button';b.textContent=r.name;b.setAttribute('aria-pressed','false');track.append(b);return b});
  function paint(){
   const current=hover??pin;
   nodes.each(function(){const i=Number(this.dataset.index);
    const node=d3.select(this),opacity=current===null||current===i?1:.32;
    if(g&&!rm.matches)g.to(this,{opacity,duration:.22,overwrite:true});else node.style('opacity',opacity);
    node.classed('is-active',current===i).attr('aria-pressed',String(pin===i));
   });
   btns.forEach((b,i)=>{b.setAttribute('aria-pressed',String(pin===i));b.dataset.active=String(current===i)});
   if(current===null){read.textContent='Bir oyuncu seçerek iki ölçümü birlikte gör.';return}
   const r=d.rows[current];read.textContent=r.name+' · '+d.x+': '+fmt(r.x)+' · '+d.y+': '+fmt(r.y)+(r.minutes?' · '+r.minutes.toLocaleString('tr-TR')+' dk':'');
  }
  function toggle(i){pin=pin===i?null:i;hover=null;paint()}
  nodes.on('pointerenter',function(e){if(e.pointerType==='mouse'){hover=Number(this.dataset.index);paint()}})
   .on('pointerleave',()=>{hover=null;paint()})
   .on('focus',function(){hover=Number(this.dataset.index);paint()}).on('blur',()=>{hover=null;paint()})
   .on('click',function(){toggle(Number(this.dataset.index))})
   .on('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle(Number(this.dataset.index))}else if(e.key==='Escape'){pin=hover=null;paint()}});
  btns.forEach((b,i)=>{b.addEventListener('click',()=>toggle(i));b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=i;paint()}});b.addEventListener('pointerleave',()=>{hover=null;paint()});b.addEventListener('focus',()=>{hover=i;paint()});b.addEventListener('blur',()=>{hover=null;paint()})});
  paint();
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
