/* Data-bound editorial focus. Existing responsive SVG geometry is authoritative;
   D3 binds marks, GSAP only animates the focus. No inferred measurements. */
(() => {
 'use strict';
 const ns='http://www.w3.org/2000/svg',rm=matchMedia('(prefers-reduced-motion: reduce)');
 const fmt=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:2});
 function boot(){
  for(const fig of document.querySelectorAll('[data-hpa-axis]')){
   if(fig.dataset.focusOwner)continue;
   let d;try{d=JSON.parse(fig.querySelector('script[type="application/json"]').textContent)}catch{continue}
   if(d.schema!=='hpa.article-axis.v1'||!Array.isArray(d.rows)||!d.rows.length||
     d.rows.some(r=>typeof r.name!=='string'||!Number.isFinite(r.x)||!Number.isFinite(r.y)))continue;
   const track=fig.querySelector('.axis-ticker'),read=fig.querySelector('.axis-readout');
   if(!track||!read)continue;
   const nodes=[...fig.querySelectorAll('.axis-node')],svgs=[...fig.querySelectorAll('svg')];
   if(!nodes.length)continue;
   fig.dataset.focusOwner='r45';
   let pin=null,hover=null;
   const guides=new Map();
   for(const svg of svgs){
    const xx=[],yy=[];
    for(const p of svg.querySelectorAll('path[d]')){
     const s=p.getAttribute('d')||'',v=s.match(/^M(-?[\d.]+)\s+(-?[\d.]+)\s*V(-?[\d.]+)/i),h=s.match(/^M(-?[\d.]+)\s+(-?[\d.]+)\s*H(-?[\d.]+)/i);
     if(v){xx.push(+v[1]);yy.push(+v[2],+v[3])}
     if(h){xx.push(+h[1],+h[3]);yy.push(+h[2])}
    }
    if(!xx.length||!yy.length)continue;
    const g=document.createElementNS(ns,'g');g.setAttribute('class','axis-focus-guide');g.setAttribute('aria-hidden','true');g.setAttribute('pointer-events','none');
    const line=()=>{const l=document.createElementNS(ns,'line');g.append(l);return l};
    const a=line(),b=line();svg.insertBefore(g,svg.firstChild);
    guides.set(svg,{g,a,b,left:Math.min(...xx),bottom:Math.max(...yy)});
   }
   const buttons=d.rows.map((r,i)=>{
    const b=document.createElement('button');b.type='button';
    const name=document.createElement('span'),value=document.createElement('small');
    name.textContent=r.name;value.textContent=fmt(r.x)+' · '+fmt(r.y)+(d.y.includes('%')?'%':'');
    b.append(name,value);
    b.setAttribute('aria-pressed','false');b.setAttribute('aria-label',r.name+' · '+d.x+' '+fmt(r.x)+' · '+d.y+' '+fmt(r.y));
    track.append(b);return b;
   });
   function paint(){
    const i=hover??pin;
    for(const n of nodes){
     const active=Number(n.dataset.index)===i,opacity=i===null||active?1:.34;
     n.classList.toggle('is-active',active);n.setAttribute('aria-pressed',String(Number(n.dataset.index)===pin));
     if(window.gsap&&!rm.matches)window.gsap.to(n,{opacity,duration:.18,overwrite:true});else n.style.opacity=opacity;
    }
    buttons.forEach((b,j)=>{b.dataset.active=String(i===j);b.setAttribute('aria-pressed',String(pin===j))});
    for(const [svg,{g,a,b,left,bottom}] of guides){
     const n=i===null?null:svg.querySelector('.axis-node[data-index="'+i+'"] .axis-dot');
     g.style.display=n?'':'none';if(!n)continue;
     const x=n.getAttribute('cx'),y=n.getAttribute('cy');
     for(const [el,attrs] of [[a,{x1:left,y1:y,x2:x,y2:y}],[b,{x1:x,y1:y,x2:x,y2:bottom}]]){
      for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
     }
    }
    const r=i===null?null:d.rows[i];
    read.textContent=r?r.name+' · '+d.x+': '+fmt(r.x)+' · '+d.y+': '+fmt(r.y)+(r.minutes?' · '+fmt(r.minutes)+' dk':''):d.x+'  ×  '+d.y;
   }
   function toggle(i){pin=pin===i?null:i;hover=null;paint()}
   function bind(el,i,isNode){
    el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen'){hover=i;paint()}});
    el.addEventListener('pointerleave',()=>{hover=null;paint()});
    el.addEventListener('focus',()=>{hover=i;paint()});el.addEventListener('blur',()=>{hover=null;paint()});
    el.addEventListener('click',()=>toggle(i));
    el.addEventListener('keydown',e=>{
     if(e.key==='Escape'){pin=hover=null;paint()}
     else if(isNode&&(e.key==='Enter'||e.key===' ')){e.preventDefault();toggle(i)}
    });
   }
   if(window.d3)window.d3.selectAll(nodes).each(function(){bind(this,Number(this.dataset.index),true)});
   else nodes.forEach(n=>bind(n,Number(n.dataset.index),true));
   buttons.forEach((b,i)=>bind(b,i,false));paint();
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
