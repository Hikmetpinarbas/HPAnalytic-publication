/* R66: paired, scoped rings. Values are observed aggregates, not percentiles. */
(()=>{'use strict';
const ns='http://www.w3.org/2000/svg';
const el=(tag,attrs={},text)=>{const n=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(text!=null)n.textContent=text;return n};
const fmt=n=>Number(n).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
function init(){for(const root of document.querySelectorAll('[data-r66-rings]')){
 let d;try{d=JSON.parse(root.querySelector('.r66-ring-data').textContent)}catch{continue}
 if(!d.players?.length||!(d.metrics?.length>=1&&d.metrics.length<=2))continue;
 const svg=root.querySelector('svg'),sel=root.querySelector('.r66-ring-select'),out=root.querySelector('.r66-ring-read'),rings=[],buttons=[];
 let active=0,preview=null,start=null;
 for(const [i,r] of [91,66].slice(0,d.metrics.length).entries()){
  svg.append(el('circle',{cx:120,cy:120,r,fill:'none',stroke:'#2a2a33','stroke-width':12}));
  const c=el('circle',{cx:120,cy:120,r,fill:'none',stroke:i?'#a5afc0':'#b4ff39','stroke-width':12,'stroke-linecap':'round',pathLength:100,'stroke-dasharray':'0 100',transform:'rotate(-90 120 120)'});
  svg.append(c);rings.push(c);
 }
 const center=el('text',{x:120,y:118,'text-anchor':'middle',class:'r66-ring-number'},'');svg.append(center,el('text',{x:120,y:137,'text-anchor':'middle',class:'r66-ring-unit'},d.metrics[0].label));
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function paint(i,announce=false){
  const p=d.players[i];if(!p)return;
  rings.forEach((r,j)=>{const v=Math.max(0,Math.min(100,100*p.values[j]/d.metrics[j].max)),g=window.gsap;
   if(g?.to){g.killTweensOf(r);if(!reduce.matches&&!document.hidden)g.to(r,{attr:{'stroke-dasharray':v+' 100'},duration:.24,overwrite:true});else r.setAttribute('stroke-dasharray',v+' 100')}
   else r.setAttribute('stroke-dasharray',v+' 100');
  });
  center.textContent=fmt(p.values[0])+d.metrics[0].unit;
  out.replaceChildren();
  const name=document.createElement('strong');name.textContent=p.name;out.append(name);
  d.metrics.forEach((m,j)=>{const line=document.createElement('span');line.textContent=m.label+' · '+fmt(p.values[j])+(m.unit==='%'?'%':' '+m.unit);out.append(line)});
  out.setAttribute('aria-live',announce?'polite':'off');
  buttons.forEach((b,j)=>{b.setAttribute('aria-pressed',String(j===active));b.classList.toggle('is-preview',i===j)});
 }
 function choose(i){active=(i+d.players.length)%d.players.length;preview=null;paint(active,true)}
 d.players.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.textContent=p.name;b.addEventListener('click',()=>choose(i));
 b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){preview=i;paint(i)}});
 b.addEventListener('pointerleave',()=>{preview=null;paint(active)});sel.append(b);buttons.push(b)});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();choose(active+(e.key==='ArrowRight'?1:-1));buttons[active].focus()}else if(e.key==='Escape'){preview=null;paint(active)}});
 const plot=root.querySelector('.r66-ring-plot');plot.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')start=[e.clientX,e.clientY]});
 plot.addEventListener('pointerup',e=>{if(!start)return;const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)choose(active+(dx<0?1:-1))});
 plot.addEventListener('pointercancel',()=>{start=null});
 reduce.addEventListener('change',()=>{rings.forEach(r=>window.gsap?.killTweensOf?.(r));paint(active)});
 paint(0);
}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();