/* Editorial motion: one owner per element, native reading/scroll remains authoritative. */
(() => {
'use strict';
function boot(){
 const g=window.gsap,st=window.ScrollTrigger,sch=window.__AG_SCHEDULER__,rm=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover: hover) and (pointer: fine)');
 if(!g||!st||!sch?.register)return;
 g.registerPlugin(st);
 const triggers=[],cleanup=[],pauseLights=[];
 const life=new AbortController();
 const figures=[...document.querySelectorAll('.hpa-axis-figure,.hpa-count-figure,.hpa-atmosphere-cover,.hpa-decision')];
 for(const el of figures){
  el.classList.add('hpa-r34-motion');
  const focus=()=>{if(rm.matches||document.hidden)return;g.to(el,{'--hpa-r34-focus':1,duration:.38,ease:'power2.out',overwrite:true})};
  const rest=()=>{if(rm.matches||document.hidden)g.set(el,{'--hpa-r34-focus':0});else g.to(el,{'--hpa-r34-focus':0,duration:.38,ease:'power2.out',overwrite:true})};
  const tr=st.create({trigger:el,start:'top 82%',end:'bottom 18%',
   onEnter:()=>{if(!rm.matches)focus()},onEnterBack:()=>{if(!rm.matches)focus()},
   onLeave:rest,onLeaveBack:rest});
  triggers.push(tr);
 }
 let lightSerial=0;
 for(const el of document.querySelectorAll('.hpa-atmosphere-cover picture')){
  const id='hpa-r52-light-'+(++lightSerial);let off=null;
  const stop=()=>{off?.();off=null;};
  const pos={x:50,y:42};
  const sx=g.quickTo(pos,'x',{duration:.35,ease:'power2.out'}),sy=g.quickTo(pos,'y',{duration:.35,ease:'power2.out'});
  const render=()=>{el.style.setProperty('--hpa-r34-x',pos.x+'%');el.style.setProperty('--hpa-r34-y',pos.y+'%')};
  const arm=()=>{stop();const until=performance.now()+450;off=sch.register(id,(now)=>{if(rm.matches||document.hidden||!fine.matches||now>=until){off=null;return false;}render();},{element:el});};
  const move=e=>{if(rm.matches||document.hidden||!fine.matches||e.pointerType!=='mouse')return;
   const r=el.getBoundingClientRect();if(!r.width||!r.height)return;
   sx(Math.max(0,Math.min(100,100*(e.clientX-r.left)/r.width)));sy(Math.max(0,Math.min(100,100*(e.clientY-r.top)/r.height)));
   arm();
  };
  const leave=()=>{if(rm.matches||document.hidden)return;sx(50);sy(42);arm()};
  el.addEventListener('pointermove',move,{passive:true});el.addEventListener('pointerleave',leave);
  pauseLights.push(()=>{
   stop();sx.tween?.pause();sy.tween?.pause();
   pos.x=50;pos.y=42;el.style.removeProperty('--hpa-r34-x');el.style.removeProperty('--hpa-r34-y');
  });
  cleanup.push(()=>{el.removeEventListener('pointermove',move);el.removeEventListener('pointerleave',leave);stop();sx.tween?.kill();sy.tween?.kill()});
 }
 const reset=()=>{if(rm.matches||document.hidden){
  for(const el of figures){g.killTweensOf(el);el.style.removeProperty('--hpa-r34-focus')}
  for(const fn of pauseLights)fn();
 } else {for(const t of triggers)t.update();}
 };

 rm.addEventListener('change',reset,{signal:life.signal});
 document.addEventListener('visibilitychange',reset,{signal:life.signal});
 addEventListener('pageshow',e=>{if(e.persisted)reset()},{signal:life.signal});
 addEventListener('pagehide',e=>{
  pauseLights.forEach(fn=>fn());
  for(const el of figures){g.killTweensOf(el);el.style.removeProperty('--hpa-r34-focus')}
  if(e.persisted)return;
  triggers.forEach(t=>t.kill());cleanup.forEach(fn=>fn());life.abort();
 },{signal:life.signal});
 document.documentElement.dataset.hpaEditorialMotion='gsap-scrolltrigger';
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
