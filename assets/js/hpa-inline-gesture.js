(()=>{'use strict';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function mount(){
 for(const surface of document.querySelectorAll('.hpa-radial-plot,.hpa-peer .peer-live')){
  let start=null, suppress=0;
  surface.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.isPrimary)start={id:e.pointerId,x:e.clientX,y:e.clientY,moving:false}},{capture:true,passive:true});
  surface.addEventListener('pointermove',e=>{
   if(!start||start.id!==e.pointerId)return;
   const dx=e.clientX-start.x,dy=e.clientY-start.y;
   if(!start.moving){
    if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){start=null;return}
    if(Math.abs(dx)<12||Math.abs(dx)<1.4*Math.abs(dy))return;
    start.moving=true;surface.setPointerCapture(e.pointerId);
   }
   e.preventDefault();e.stopImmediatePropagation();
  },{capture:true,passive:false});
  function end(e,cancel){
   if(!start||start.id!==e.pointerId)return;
   const a=start;start=null;if(!a.moving)return;
   if(surface.hasPointerCapture(e.pointerId))surface.releasePointerCapture(e.pointerId);
   const dx=e.clientX-a.x;if(cancel||Math.abs(dx)<35)return;
   const dir=dx<0?1:-1;
   const nav=surface.querySelector('.peer-carousel-nav');
   if(nav){nav.querySelector(dir>0?'button:last-child':'button:first-child')?.click();}
   else {
    const legends=[...surface.querySelectorAll('.hpa-radial-legend')];
    const selected=legends.findIndex(x=>x.getAttribute('aria-pressed')==='true');
    if(legends.length)legends[(Math.max(0,selected)+dir+legends.length)%legends.length].dispatchEvent(new MouseEvent('click',{bubbles:true}));
   }
   suppress=performance.now()+350;
   const plot=surface.querySelector('svg');
   if(plot&&!reduced.matches)plot.animate([{transform:'translateX('+dir*14+'px)',opacity:.72},{transform:'translateX(0)',opacity:1}],{duration:280,easing:'cubic-bezier(.22,1,.36,1)'});
  }
  surface.addEventListener('pointerup',e=>end(e,false),true);
  surface.addEventListener('pointercancel',e=>end(e,true),true);
  surface.addEventListener('click',e=>{if(performance.now()<suppress){e.preventDefault();e.stopImmediatePropagation()}},true);
 }
}
if(document.readyState==='complete')mount();else window.addEventListener('load',mount,{once:true});
})();