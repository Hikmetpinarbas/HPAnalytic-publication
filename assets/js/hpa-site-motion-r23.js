/* R23: local vendor bridge, one shared HPA clock. Scoped to non-article pages.
   Native scroll remains the reading coordinate; desktop wheel easing is a Lenis adapter.
   All essential content remains opaque; only the visual heading rule has motion. */
(() => {
'use strict';
const doc=document, root=doc.documentElement, rm=matchMedia('(prefers-reduced-motion: reduce)'), fine=matchMedia('(pointer:coarse)');
const g=window.gsap, st=window.ScrollTrigger, sch=window.__AG_SCHEDULER__;
if(!g?.timeline||!sch?.scheduleOnce||!doc.querySelector('main'))return;
const ac=new AbortController(), opts={signal:ac.signal,passive:true};
const main=doc.querySelector('main'), headings=[...main.querySelectorAll(doc.body.classList.contains('p-master-article')?'article.prose > h2[data-hpa-center-cue]':'section h2,article h2,main h2,:scope > h2')].filter(e=>!e.closest('svg,[hidden],dialog,.hpa-acknowledgement')&&e.textContent.trim().length>1);
let disposed=false, lenis=null, off=null, lenisScroll=null, scrollTriggers=[], states=[], pending=false;
const seen=new Set();
const clamp=v=>Math.max(0,Math.min(1,v));
function stopWheel(){
 if(off){off();off=null}
 if(lenis){if(lenisScroll)lenis.off?.('scroll',lenisScroll);lenis.destroy();lenis=null;lenisScroll=null}
 delete root.dataset.hpaLenis;
}
function armWheel(){
 if(off||!lenis||rm.matches||doc.hidden)return;
 let idle=0;
 off=sch.register('hpa-r23-lenis',(now,dt)=>{
  if(disposed||rm.matches||doc.hidden||!lenis){stopWheel();return}
  lenis.raf(now);
  if(lenis.isScrolling){idle=0}else if(++idle>=3){off?.();off=null}
 });
}
function enableWheel(){
 stopWheel();
 if(innerWidth<900||fine.matches||rm.matches||doc.hidden||doc.body.classList.contains('p-master-article')||!window.Lenis)return;
 // Do not smooth nested scroll shelves, dialogues or editable controls.
 lenis=new window.Lenis({autoRaf:false,anchors:false,smoothWheel:true,syncTouch:false,lerp:.13,allowNestedScroll:true,prevent:n=>!!n.closest?.('dialog,[role=dialog],textarea,input,select,[contenteditable=true],[data-hpf-slide],.hpa-ticker,.hpa-kr-carousel,.hpa-article-rail-track,.hpa-data-grid,.hpai-tk-view,.hpai-zone-data,.ze-track,.kr-data-ticker,.peer-track,.peer-live,.kr-figure svg')});
 // Lenis emits after its scroll value advances in our shared ticker.
 lenisScroll=()=>{if(disposed||doc.hidden)return;st?.update?.();schedule()};
 lenis.on?.('scroll',lenisScroll);
 root.dataset.hpaLenis='desktop-wheel';
}
function setState(s,p){
 if(rm.matches||!s.el.isConnected){s.el.style.removeProperty('--hpa-r23-focus');return}
 s.tl.progress(clamp(p),false);s.el.style.setProperty('--hpa-r23-focus',s.value.p.toFixed(3));
}
function manual(){
 if(disposed||rm.matches||doc.hidden)return;
 const vh=innerHeight||1;
 for(const s of states){
   if(!seen.has(s.el))continue;
   const r=s.el.getBoundingClientRect(),distance=Math.abs(r.top+r.height/2-vh*.46)/(vh*.56);
   setState(s,1-clamp(distance));
 }
 // Native scrolling still needs an update; Lenis updates synchronously on its event.
 if(!lenis&&st?.update&&scrollTriggers.length)st.update();
 
}
function schedule(){
 if(disposed||rm.matches||doc.hidden||pending)return;
 pending=true;sch.scheduleOnce('hpa-r23-site-focus',()=>{pending=false;manual()});
}
const io=typeof IntersectionObserver==='function'?new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting)seen.add(e.target);else{seen.delete(e.target);e.target.style.setProperty('--hpa-r23-focus','0')}}schedule()},{rootMargin:'15% 0px 15% 0px'}):null;
function clear(){
 pending=false;stopWheel();scrollTriggers.forEach(x=>x.kill());scrollTriggers=[];states.forEach(s=>{s.tl.kill();s.el.style.removeProperty('--hpa-r23-focus');s.el.classList.remove('hpa-r23-heading','hpa-r23-centered');io?.unobserve(s.el)});states=[];seen.clear();delete root.dataset.hpaR23Motion;
}
function init(){
 clear();
 if(rm.matches)return;
 headings.forEach(el=>{
  // Existing authored navigation/reveal cues keep their own rule, never duplicated.
  if(el.hasAttribute('data-hpa-scroll-cue'))return;
  el.classList.add('hpa-r23-heading');const value={p:0},tl=g.timeline({paused:true}).to(value,{p:1,duration:1,ease:'power1.inOut'});
  const s={el,tl,value};states.push(s);seen.add(el);io?.observe(el);
 });
 if(st?.create&&states.length&&!/Firefox/i.test(navigator.userAgent)){
  try{
   g.registerPlugin(st);
   // Native trigger boundaries remain explicit. Existing GSAP cue owns its own property.
   states.forEach(s=>scrollTriggers.push(st.create({trigger:s.el,start:'top 78%',end:'bottom 30%',onToggle:self=>{s.el.classList.toggle('hpa-r23-centered',self.isActive);schedule()}})));
  }catch(e){scrollTriggers.forEach(x=>x.kill());scrollTriggers=[]}
 }
 root.dataset.hpaR23Motion=scrollTriggers.length?'gsap-scrolltrigger':'gsap-native';
 enableWheel();schedule();
}
window.addEventListener('wheel',armWheel,opts);
window.addEventListener('scroll',schedule,opts);window.addEventListener('resize',()=>{if(!rm.matches&&(!!lenis!==(innerWidth>=900&&!fine.matches&&!doc.body.classList.contains('p-master-article')&&!doc.hidden&&!!window.Lenis)))enableWheel();schedule()},opts);
rm.addEventListener('change',init,opts);fine.addEventListener('change',()=>{if(!rm.matches)enableWheel()},opts);
doc.addEventListener('visibilitychange',()=>{if(doc.hidden){pending=false;stopWheel();}else{if(!rm.matches)enableWheel();schedule()}},opts);
window.addEventListener('pagehide',e=>{if(!e.persisted){disposed=true;clear();io?.disconnect();ac.abort()}else{pending=false;stopWheel();}},opts);
window.addEventListener('pageshow',e=>{if(e.persisted){enableWheel();schedule()}},opts);
init();
})();
