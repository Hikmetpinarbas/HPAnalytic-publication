/* One-time chart reveal. Geometry and data remain authoritative. */
(() => {
 'use strict';
 const g=window.gsap,reduce=matchMedia('(prefers-reduced-motion: reduce)');
 if(!g||!('IntersectionObserver' in window)||reduce.matches)return;
 const active=new WeakMap();
 const finish=el=>{const t=active.get(el);if(t){t.progress(1);active.delete(el)}};
 const io=new IntersectionObserver(entries=>{
  for(const e of entries){if(!e.isIntersecting)continue;
   io.unobserve(e.target);if(reduce.matches)continue;
   const svg=e.target.querySelector('svg');if(!svg)continue;
   const tween=g.fromTo(svg,{clipPath:'inset(0 100% 0 0)',opacity:.65},
    {clipPath:'inset(0 0% 0 0)',opacity:1,duration:.75,ease:'power2.out',
     clearProps:'clipPath,opacity',onComplete:()=>active.delete(e.target)});
   active.set(e.target,tween);
  }
 },{threshold:.18});
 document.querySelectorAll('figure[data-r59-chart]').forEach(f=>{
  io.observe(f);f.addEventListener('pointerdown',()=>finish(f),{passive:true});
  f.addEventListener('focusin',()=>finish(f));
 });
 reduce.addEventListener?.('change',()=>{if(reduce.matches){io.disconnect();document.querySelectorAll('figure[data-r59-chart]').forEach(finish)}});
 addEventListener('pagehide',()=>{io.disconnect();document.querySelectorAll('figure[data-r59-chart]').forEach(finish)},{once:true});
})();
