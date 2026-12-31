/* HPAnalytic R23: center-first reading. Native scroll; actual GSAP paused
   easing on existing scheduler, no autonomous ticker and no content mutation. */
export function mountR23Center(root=document){
 const explicit=[...root.querySelectorAll('[data-hpa-center-cue]')];
 const figures=explicit.length?explicit:[...root.querySelectorAll('.kr-figure')];
 if(!figures.length)return()=>{};
 const rm=matchMedia('(prefers-reduced-motion: reduce)');
 const controller=new AbortController();
 const passive={signal:controller.signal,passive:true},opt={signal:controller.signal};
 const states=figures.map((el,i)=>({el,i,pointer:false,focus:false,visible:true,
  timeline:null,proxy:{v:.82},slide:null,slideProxy:{v:1},last:NaN}));
 const map=new Map(states.map(s=>[s.el,s]));
 const sch=()=>window.__AG_SCHEDULER__;
 const g=()=>window.gsap;
 let stopped=false;
 function timeline(s){
  if(s.timeline)return s.timeline;
  const G=g();if(!G?.timeline||!sch()?.scheduleOnce)return null;
  s.timeline=G.timeline({paused:true}).to(s.proxy,{v:1,duration:1,ease:'power2.out'});
  
  return s.timeline;
 }
 function apply(s,value,engine){
  const v=Number(value.toFixed(4));
  if(s.last!==v){s.el.style.setProperty('--r23-peripheral-opacity',String(v));s.last=v;}
  s.el.dataset.r23Engine=engine;
  s.el.toggleAttribute('data-r23-center',v>=.97);
 }
 function calculate(){
  if(stopped)return;
  const H=window.innerHeight||document.documentElement.clientHeight;
  for(const s of states){
   if(rm.matches||document.hidden||s.pointer||s.focus){apply(s,1,'native');continue;}
   if(!s.visible){apply(s,1,'native');continue;}
   const r=s.el.getBoundingClientRect();
   // Distance from centered clear band; exceptionally tall figures that cover
   // this band also remain fully legible instead of being dimmed at their edges.
   const center=H*.5;
   const middle=(r.top+r.bottom)/2;
   const clear=Math.max(H*.15,Math.min(r.height*.28,H*.33));
   const offset=Math.max(0,Math.abs(middle-center)-clear);
   const p=Math.max(0,Math.min(1,1-offset/(H*.43)));
   const t=timeline(s);
   if(t){t.progress(p,false);apply(s,s.proxy.v,'gsap-shared');}
   else apply(s,.82+.18*p,'native');
  }
 }
 function schedule(){
  if(stopped)return;
  const S=sch();
  if(S?.scheduleOnce)S.scheduleOnce('hpa-r23-center',calculate,{allowReducedMotion:true});
  else calculate();
 }
 function stopSlide(s){
  sch()?.unregister?.('hpa-r23-slide-'+s.i);
  if(s.slide){s.slide.kill();s.slide=null;}
  s.el.style.setProperty('--r23-slide-opacity','1');
 }
 function animateSlide(s){
  stopSlide(s);
  const G=g(),S=sch();
  if(rm.matches||document.hidden||!s.visible||!G?.timeline||!S?.register)return;
  s.slideProxy.v=.93;
  s.el.style.setProperty('--r23-slide-opacity','.93');
  s.slide=G.timeline({paused:true}).fromTo(s.slideProxy,{v:.93},{v:1,duration:1,ease:'power2.out',immediateRender:false});
  
  const start=performance.now();
  S.register('hpa-r23-slide-'+s.i,now=>{
   if(!s.slide||rm.matches||document.hidden||!s.visible){stopSlide(s);return false;}
   const p=Math.max(0,Math.min(1,(now-start)/140));
   s.slide.progress(p,false);
   s.el.style.setProperty('--r23-slide-opacity',String(s.slideProxy.v.toFixed(4)));
   
   if(p===1){s.slide.kill();s.slide=null;return false;}
   return true;
  },{element:s.el});
 }
 function onChartSlide(e){
  const target=e.target?.closest?.('[data-hpa-center-cue],.kr-figure');
  const s=map.get(target);
  if(s)animateSlide(s);
 }
 for(const s of states){
  s.el.addEventListener('pointerenter',e=>{
   if(e.pointerType==='mouse'||e.pointerType==='pen'){s.pointer=true;schedule();}
  },opt);
  s.el.addEventListener('pointerleave',()=>{s.pointer=false;schedule();},opt);
  s.el.addEventListener('pointercancel',()=>{s.pointer=false;schedule();},opt);
  s.el.addEventListener('focusin',()=>{s.focus=true;schedule();},opt);
  s.el.addEventListener('focusout',e=>{if(!s.el.contains(e.relatedTarget)){s.focus=false;schedule();}},opt);
 }
 const io='IntersectionObserver' in window?new IntersectionObserver(entries=>{
  for(const e of entries){const s=map.get(e.target);if(s){s.visible=e.isIntersecting;if(!s.visible){s.pointer=false;stopSlide(s);}}}
  schedule();
 },{threshold:0}):null;
 states.forEach(s=>io?.observe(s.el));
 window.addEventListener('scroll',schedule,passive);
 window.addEventListener('resize',schedule,passive);
 root.addEventListener('hpa:chart-slide',onChartSlide,opt);
 rm.addEventListener('change',()=>{states.forEach(stopSlide);schedule();},opt);
 document.addEventListener('visibilitychange',()=>{states.forEach(stopSlide);schedule();},opt);
 window.addEventListener('pageshow',schedule,opt);
 function destroy(){
  stopped=true;controller.abort();io?.disconnect();
  states.forEach(s=>{stopSlide(s);s.timeline?.kill();s.el.style.removeProperty('--r23-peripheral-opacity');s.el.style.removeProperty('--r23-slide-opacity');delete s.el.dataset.r23Engine;s.el.removeAttribute('data-r23-center');});
 }
 window.addEventListener('pagehide',e=>{states.forEach(stopSlide);if(!e.persisted)destroy();},opt);
 schedule();
 return destroy;
}
function boot(){mountR23Center();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
