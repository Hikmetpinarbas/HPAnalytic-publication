/* Decorative home atmosphere only. GSAP/ScrollTrigger share the existing clock;
   native scrolling and the pitch's own selection engine remain authoritative. */
(()=>{'use strict';
function boot(){
 const stage=document.querySelector('#saha'),art=stage?.querySelector('.hpa-orbit-atmosphere');
 const g=window.gsap,st=window.ScrollTrigger,sch=window.__AG_SCHEDULER__;
 if(!stage||!art||!g||!st||!sch?.scheduleOnce)return;
 const rm=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
 const ac=new AbortController(),sig={signal:ac.signal},pass={passive:true,signal:ac.signal};
 const state={x:0,y:0,scroll:0},aim={x:0,y:0},key={};
 let visible=true,dead=false;
 const write=()=>{
  art.style.setProperty('--orbit-x',state.x.toFixed(2)+'px');
  art.style.setProperty('--orbit-y',state.y.toFixed(2)+'px');
  art.style.setProperty('--orbit-scroll',state.scroll.toFixed(2)+'px');
 };
 const stop=()=>{
  g.killTweensOf(state);state.x=state.y=state.scroll=0;write();
 };
 const allowed=()=>!dead&&!rm.matches&&!document.hidden&&visible;
 const move=e=>{
  if(!allowed()||!fine.matches||e.pointerType!=='mouse')return;
  const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;
  aim.x=Math.max(-8,Math.min(8,((e.clientX-r.left)/r.width-.5)*16));
  aim.y=Math.max(-5,Math.min(5,((e.clientY-r.top)/r.height-.5)*10));
  sch.scheduleOnce(key,()=>{
   if(!allowed())return;
   g.to(state,{x:aim.x,y:aim.y,duration:.5,ease:'power2.out',overwrite:'auto',onUpdate:write});
  });
 };
 const leave=()=>{
  if(!allowed())return;
  g.to(state,{x:0,y:0,duration:.45,ease:'power2.out',overwrite:'auto',onUpdate:write});
 };
 const trig=st.create({
  trigger:stage,start:'top top',end:'bottom top',
  onEnter:()=>{visible=true},onEnterBack:()=>{visible=true},
  onLeave:()=>{visible=false;stop()},onLeaveBack:()=>{visible=false;stop()},
  onUpdate:self=>{
   if(!allowed())return;
   const progress=self.progress;
   sch.scheduleOnce('orbit-scroll-r61',()=>{
    if(!allowed())return;
    state.scroll=Math.max(-12,Math.min(0,-12*progress));write();
   });
  }
 });
 stage.addEventListener('pointermove',move,pass);stage.addEventListener('pointerleave',leave,pass);
 const reset=()=>{if(rm.matches||document.hidden)stop();else trig.update()};
 rm.addEventListener('change',reset,sig);document.addEventListener('visibilitychange',reset,sig);
 window.addEventListener('pagehide',e=>{
  stop();if(e.persisted)return;dead=true;trig.kill();ac.abort();
 },sig);
 window.addEventListener('pageshow',e=>{if(e.persisted){stop();trig.refresh();reset()}},sig);
 write();stage.dataset.orbitMotion='shared-gsap';
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
