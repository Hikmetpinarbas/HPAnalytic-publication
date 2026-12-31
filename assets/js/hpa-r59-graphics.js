/* R60: semantic chart selection remains immediate; GSAP owns only the visual handoff.
   No independent RAF. Existing __AG_SCHEDULER__ coalesces pointer previews. */
(()=>{'use strict';
function init(){
 const g=window.gsap, scheduler=window.__AG_SCHEDULER__;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 for(const root of document.querySelectorAll('[data-r59-chart]:not([data-r59-ready])')){
  const marks=[...root.querySelectorAll('[data-r59-mark]')].sort((a,b)=>+a.dataset.r59Mark-+b.dataset.r59Mark);
  const controls=[...root.querySelectorAll('[data-r59-control]')].sort((a,b)=>+a.dataset.r59Control-+b.dataset.r59Control);
  const out=root.querySelector('.r59-readout');
  if(!marks.length||marks.length!==controls.length||!out||
     marks.some((m,i)=>+m.dataset.r59Mark!==i)||controls.some((b,i)=>+b.dataset.r59Control!==i))continue;
  root.dataset.r59Ready='true';
  if(g?.to&&g?.killTweensOf)root.dataset.r60Motion='gsap';
  const defaults=out.textContent, targets=new Map(marks.map(m=>[m,1]));
  // Pointer preview is silent to assistive technology. Focus and pin have their own live region.
  out.setAttribute('aria-live','off');
  const live=document.createElement('span');
  live.className='r60-live';live.setAttribute('role','status');
  live.setAttribute('aria-live','polite');live.setAttribute('aria-atomic','true');root.append(live);
  let pinned=null,hover=null,focused=null;
  function settle(){
   for(const m of marks){g?.killTweensOf?.(m);m.style.removeProperty('opacity')}
  }
  function paint(animate=true,announce=false){
   const active=hover??focused??pinned;
   const motion=animate&&!!root.dataset.r60Motion&&!reduced.matches&&!document.hidden;
   marks.forEach((m,j)=>{
    const target=(active!==null&&active!==j) ? .32 : 1;
    const previous=targets.get(m)??1;
    // Capture the current interpolated value before changing the class.
    const from=motion&&previous!==target?Number(getComputedStyle(m).opacity):target;
    m.classList.toggle('is-dim',target<1);
    m.classList.toggle('is-active',active===j);
    if(previous!==target){
     g?.killTweensOf?.(m);
     if(motion&&Number.isFinite(from)&&Math.abs(from-target)>.01){
      m.style.opacity=String(from);
      g.to(m,{opacity:target,duration:.22,ease:'power2.out',overwrite:true,
       onComplete:()=>m.style.removeProperty('opacity')});
     } else m.style.removeProperty('opacity');
     targets.set(m,target);
    }
   });
   controls.forEach((b,j)=>{
    b.setAttribute('aria-pressed',String(pinned===j));
    b.classList.toggle('is-preview',active===j);
   });
   const value=active===null?defaults:marks[active].dataset.detail;
   if(out.textContent!==value)out.textContent=value;
   if(announce&&live.textContent!==value)live.textContent=value;
  }
  const queue=()=>{
   if(scheduler?.scheduleOnce)scheduler.scheduleOnce(root,()=>paint(true,false),{allowReducedMotion:true});
   else paint(true,false);
  };
  const toggle=i=>{pinned=pinned===i?null:i;hover=focused=null;paint(true,true)};
  function bind(el,i){
   el.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();toggle(i)});
   el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen'){hover=i;queue()}});
   el.addEventListener('pointerleave',()=>{hover=null;queue()});
  }
  marks.forEach((m,i)=>bind(m,i));
  controls.forEach((b,i)=>{
   bind(b,i);
   b.addEventListener('focus',()=>{focused=i;hover=null;paint(true,true)});
   b.addEventListener('blur',()=>{focused=null;paint(true,false)});
  });
  root.addEventListener('keydown',e=>{
   if(e.key==='Escape'){hover=focused=pinned=null;paint(true,true)}
  });
  root.addEventListener('click',e=>{
   if(!e.target.closest('[data-r59-mark],[data-r59-control]')){
    hover=focused=pinned=null;paint(true,true);
   }
  });
  const preference=()=>{settle();paint(false,false)};
  reduced.addEventListener('change',preference);
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden){hover=null;settle();paint(false,false)}
  });
  window.addEventListener('pagehide',()=>{hover=focused=null;settle()});
  window.addEventListener('pageshow',e=>{if(e.persisted){settle();paint(false,false)}});
  paint(false,false);
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
