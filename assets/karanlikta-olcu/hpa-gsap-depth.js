/* One route; actual GSAP paused timeline, native scroll + shared HPA clock. */
(()=>{
 const stage=document.getElementById('kapak'),g=window.gsap,sch=window.__AG_SCHEDULER__;
 if(!stage||!stage.querySelector('.kapak-saha')||!g||!sch?.scheduleOnce)return;
 const rm=matchMedia('(prefers-reduced-motion: reduce)');
 const ac=new AbortController();
 const val={depth:0,fade:0};
 const tl=g.timeline({paused:true});
 tl.to(val,{depth:1,fade:1,duration:1,ease:'power1.inOut'});
 // No GSAP-owned free-running clock on this route; all timeline progress is explicit.
 
 let visible=true,disposed=false;
 function clear(){stage.classList.remove('hpa-gsap-depth');stage.style.removeProperty('--hpa-gsap-depth');stage.style.removeProperty('--hpa-gsap-fade');}
 function frame(){if(disposed||rm.matches||document.hidden||!visible||stage.classList.contains('hpa-off'))return;
 const box=stage.getBoundingClientRect();const raw=Math.max(0,Math.min(1,-box.top/Math.max(1,box.height)));
 tl.progress(raw,false);
 stage.style.setProperty('--hpa-gsap-depth',val.depth.toFixed(4));
 stage.style.setProperty('--hpa-gsap-fade',val.fade.toFixed(4));
 stage.classList.add('hpa-gsap-depth');
 }
 function sched(){if(!disposed&&!rm.matches&&visible&&!document.hidden)sch.scheduleOnce('karanlikta-gsap-depth',frame);}
 const opts={passive:true,signal:ac.signal};
 window.addEventListener('scroll',sched,opts);window.addEventListener('resize',sched,opts);
 const io=typeof IntersectionObserver==='function'?new IntersectionObserver(es=>{visible=es.some(e=>e.isIntersecting);if(visible)sched();},{threshold:0}):null;io?.observe(stage);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)queueMicrotask(sched);else {}},opts);
 rm.addEventListener('change',()=>{if(rm.matches)clear();else sched();},opts);
 window.addEventListener('pagehide',e=>{if(!e.persisted){disposed=true;ac.abort();io?.disconnect();tl.kill();clear();}},{once:true});
 sched();
})();
