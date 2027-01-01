/* R126: compact, swipe-only stoper comparisons. Source: existing Mercek cards. */
(function(){
'use strict';
const NS='http://www.w3.org/2000/svg',fmt=n=>Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2});
function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n}
function svg(tag,attrs){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n}
function mount(host,cards){
 const slides=[];
 for(const c of cards.slice(1)){
  if(!Array.isArray(c.players)||!Array.isArray(c.metrics))continue;
  const a=c.players[0];
  for(const b of c.players.slice(1))slides.push({a,b,metrics:c.metrics});
 }
 if(!slides.length)return;
 host.replaceChildren();
 const rail=el('div','cb-rail');rail.tabIndex=0;rail.setAttribute('role','region');rail.setAttribute('aria-label','Stoper karşılaştırmaları, yatay kaydırın');
 const foot=el('div','cb-foot'),count=el('span','cb-count'),hint=el('span','cb-hint','Yana kaydır ↔');foot.append(count,hint);
 slides.forEach(({a,b,metrics})=>{
  const card=el('article','cb-slide');card.append(el('h4','cb-title',a.name+' × '+b.name));
  const grid=el('div','cb-metrics');
  metrics.forEach((m,i)=>{
   const cell=el('div','cb-metric'),g=svg('svg',{viewBox:'0 0 120 50','aria-hidden':'true'});
   cell.append(el('div','cb-label',m.label));
   [a,b].forEach((p,j)=>{
    const n=p.values[i],q=Number.isFinite(n)?Math.max(0,Math.min(1,n/m.max)):0;
    g.append(svg('circle',{cx:34+j*52,cy:25,r:21,fill:'#14151A',stroke:'#2A2A33','stroke-width':1}));
    if(q>0)g.append(svg('circle',{cx:34+j*52,cy:25,r:21*Math.sqrt(q),fill:j?'#FF6B35':'#B4FF39','fill-opacity':.82}));
   });
   cell.append(g);
   const vals=el('div','cb-values');
   vals.append(el('span','cb-a',fmt(a.values[i])+m.unit),el('span','cb-b',fmt(b.values[i])+m.unit));cell.append(vals);grid.append(cell);
  });
  card.append(grid);
  const scope=el('p','cb-scope',a.name+' · '+(a.scope||'Örneklem belirtilmedi')+' / '+b.name+' · '+(b.scope||'Örneklem belirtilmedi'));
  if([a,b].some(p=>/^\s*(\d+)\s*dk/.test(p.scope||'')&&Number(p.scope.match(/^\s*(\d+)/)[1])<180))scope.append(document.createTextNode(' · Kısa örneklem'));
  card.append(scope);rail.append(card);
 });
 host.append(rail,foot);
 function update(){const w=rail.clientWidth||1,i=Math.max(0,Math.min(slides.length-1,Math.round(rail.scrollLeft/w)));count.textContent=String(i+1).padStart(2,'0')+' / '+String(slides.length).padStart(2,'0')}
 let raf=0;rail.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;update()})},{passive:true});
 rail.addEventListener('keydown',e=>{if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();rail.scrollBy({left:(e.key==='ArrowRight'?1:-1)*rail.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});
 if('ResizeObserver'in window)new ResizeObserver(update).observe(rail);else addEventListener('resize',update,{passive:true});
 update();
}
function boot(){const host=document.querySelector('[data-hpa-cb-compact]');if(host&&globalThis.HPAMercekCards)mount(host,HPAMercekCards['besiktas-stoper'])}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
