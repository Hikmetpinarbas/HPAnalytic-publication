// Adaptation: Claude chiaroscuro + Atrium micro-interaction; native Sergi navigation.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const fine=matchMedia('(hover:hover) and (pointer:fine)');
const hero=document.querySelector('.kapak');
let xy=null;
const applySpot=()=>{if(xy&&hero){hero.style.setProperty('--spot-x',xy[0]+'%');hero.style.setProperty('--spot-y',xy[1]+'%');}};
function reset(){xy=null;hero?.style.removeProperty('--spot-x');hero?.style.removeProperty('--spot-y')}
if(hero){
 hero.addEventListener('pointermove',e=>{
  if(reduced.matches||!fine.matches||document.hidden||e.pointerType==='touch')return;
  const r=hero.getBoundingClientRect();if(!r.width||!r.height)return;
  xy=[Math.max(20,Math.min(80,(e.clientX-r.left)/r.width*100)),Math.max(20,Math.min(80,(e.clientY-r.top)/r.height*100))];
  const sch=window.__AG_SCHEDULER__;
  if(sch&&typeof sch.scheduleOnce==='function')sch.scheduleOnce('kapak-spot',applySpot);
  else applySpot();
 },{passive:true});
 hero.addEventListener('pointerleave',reset);
 reduced.addEventListener('change',reset);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
}
if('IntersectionObserver' in window&&!reduced.matches){
 const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){io.unobserve(e.target);if(!reduced.matches)e.target.classList.add('synthesis-reveal')}},{threshold:.16});
 // Never hide editorial content or figures before load. Not applied to sticky/science scenes.
 document.querySelectorAll('main > section:not(.kapak):not(.anlati):not(.lb) > h2,main > section .dosya > h2,main > section .akis li').forEach(el=>io.observe(el));
 addEventListener('pagehide',()=>io.disconnect(),{once:true});
}
const plan=document.getElementById('plan');
if(plan){
 let opener=null;
 document.querySelectorAll('[data-plan]').forEach(a=>a.addEventListener('click',()=>{opener=a;document.documentElement.classList.add('synthesis-dialog-open')},{capture:true}));
 plan.addEventListener('close',()=>{document.documentElement.classList.remove('synthesis-dialog-open');if(opener?.isConnected)opener.focus({preventScroll:true})});
 addEventListener('pagehide',()=>document.documentElement.classList.remove('synthesis-dialog-open'),{once:true});
}
