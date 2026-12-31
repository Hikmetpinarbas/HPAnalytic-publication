/* One owner for the in-place Premier chart rails. Native touch, no document jumps.
   Position is measured from real slide offsets (including gaps and resize). */
(() => {
 'use strict';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=(n,max)=>Math.max(0,Math.min(max,n));
 function boot(){
  const roots=document.querySelectorAll('.kr-evidence-carousel,[data-hpa-deck]');
  for(const root of roots){
   if(root.dataset.railOwner)continue;
   const kis=root.classList.contains('kr-evidence-carousel');
   const track=root.querySelector(kis?'.kr-evidence-track':'.hpa-deck-track');
   const prev=root.querySelector(kis?'[data-dir="-1"]':'[data-deck-prev]');
   const next=root.querySelector(kis?'[data-dir="1"]':'[data-deck-next]');
   const status=root.querySelector(kis?'.kr-evidence-count':'[data-deck-status]');
   if(!track||!prev||!next||!status)continue;
   const slides=[...track.children].filter(el=>el.matches(kis?'figure':'.hpa-deck-slide'));
   if(slides.length<2)continue;
   let labels=kis?['Rol profili','İlerletme / savunma']:JSON.parse(root.querySelector('.hpa-deck-labels')?.textContent||'[]');
   if(labels.length!==slides.length)labels=slides.map((s,i)=>s.querySelector('h3,figcaption')?.textContent.trim().slice(0,70)||'Grafik '+(i+1));
   root.dataset.railOwner='r45';
   const ac=new AbortController(),opt={signal:ac.signal};
   let current=0,requested=null,timer=0,pending=false;
   const left=i=>slides[i].getBoundingClientRect().left-track.getBoundingClientRect().left+track.scrollLeft;
   const nearest=()=>slides.reduce((best,_,i)=>Math.abs(left(i)-track.scrollLeft)<Math.abs(left(best)-track.scrollLeft)?i:best,0);
   function sync(announce=true){
    if(!track.clientWidth)return;
    const n=nearest(),changed=n!==current;current=n;
    const nav=requested??current;
    prev.disabled=nav===0;next.disabled=nav===slides.length-1;
    status.textContent=(current+1)+' / '+slides.length+' · '+labels[current];
    slides.forEach((s,i)=>s.toggleAttribute('data-rail-current',i===current));
    if(changed&&announce&&!reduced.matches){
     const fig=slides[current].matches('figure')?slides[current]:slides[current].querySelector('figure');
     fig?.dispatchEvent(new CustomEvent('hpa:chart-slide',{bubbles:true}));
    }
   }
   function settle(){requested=null;sync()}
   function go(i){
    requested=clamp(i,slides.length-1);
    track.scrollTo({left:left(requested),behavior:reduced.matches?'instant':'smooth'});
    sync();clearTimeout(timer);timer=setTimeout(settle,500);
   }
   function update(){
    if(pending||document.hidden)return;pending=true;
    const run=()=>{pending=false;sync()};
    const sch=window.__AG_SCHEDULER__;
    if(sch?.scheduleOnce)sch.scheduleOnce('hpa-rail-r45-'+[...roots].indexOf(root),run,{allowReducedMotion:true});
    else run();
   }
   prev.addEventListener('click',()=>go((requested??current)-1),opt);
   next.addEventListener('click',()=>go((requested??current)+1),opt);
   track.addEventListener('keydown',e=>{
    if(e.target!==track||e.altKey||e.ctrlKey||e.metaKey)return;
    const i={ArrowLeft:(requested??current)-1,ArrowRight:(requested??current)+1,Home:0,End:slides.length-1}[e.key];
    if(i===undefined)return;e.preventDefault();go(i);
   },opt);
   track.addEventListener('scroll',()=>{update();clearTimeout(timer);timer=setTimeout(settle,180)},{...opt,passive:true});
   track.addEventListener('pointerdown',()=>{requested=null;clearTimeout(timer);sync(false)},{...opt,passive:true});
   const ro='ResizeObserver'in window?new ResizeObserver(()=>{requested=null;sync(false)}):null;ro?.observe(track);
   document.addEventListener('visibilitychange',()=>{pending=false;if(!document.hidden)sync(false)},opt);
   window.addEventListener('pageshow',()=>{pending=false;sync(false)},opt);
   window.addEventListener('pagehide',e=>{pending=false;clearTimeout(timer);if(!e.persisted){ro?.disconnect();ac.abort()}},opt);
   sync(false);
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
