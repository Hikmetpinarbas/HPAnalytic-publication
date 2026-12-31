/* Native scrolling retains chart state, focus and existing data bindings. */
(() => {
 'use strict';
 const root=document.querySelector('.kr-evidence-carousel');if(!root)return;
 const track=root.querySelector('.kr-evidence-track'),slides=[...track.querySelectorAll(':scope > figure')],
  prev=root.querySelector('[data-dir="-1"]'),next=root.querySelector('[data-dir="1"]'),count=root.querySelector('.kr-evidence-count');
 const rm=matchMedia('(prefers-reduced-motion: reduce)');let current=0,target=null,timer=0,last=0;
 const labels=['Rol profili','İlerletme / savunma'];
 function left(i){return slides[i].getBoundingClientRect().left-track.getBoundingClientRect().left+track.scrollLeft}
 function sync(){
  if(!track.clientWidth)return;
  current=slides.reduce((best,_,i)=>Math.abs(left(i)-track.scrollLeft)<Math.abs(left(best)-track.scrollLeft)?i:best,0);
  if(current!==last){last=current;if(!rm.matches)slides[current]?.dispatchEvent(new CustomEvent('hpa:chart-slide',{bubbles:true}));}
  const nav=target??current;
  prev.disabled=nav===0;next.disabled=nav===slides.length-1;
  count.textContent=(current+1)+' / '+slides.length+' · '+labels[current];
 }
 function go(i){
  target=Math.max(0,Math.min(slides.length-1,i));
  track.scrollTo({left:left(target),behavior:rm.matches?'instant':'smooth'});sync();
  clearTimeout(timer);timer=setTimeout(()=>{target=null;sync()},350);
 }
 prev.addEventListener('click',()=>go((target??current)-1));
 next.addEventListener('click',()=>go((target??current)+1));
 track.addEventListener('keydown',e=>{
  if(e.target!==track||e.altKey||e.ctrlKey||e.metaKey)return;
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();go(e.key==='Home'?0:e.key==='End'?slides.length-1:(target??current)+(e.key==='ArrowRight'?1:-1));
 });
 track.addEventListener('pointerdown',()=>{target=null;clearTimeout(timer);sync()},{passive:true});
 track.addEventListener('scroll',()=>{sync();clearTimeout(timer);timer=setTimeout(()=>{target=null;sync()},160)},{passive:true});
 const ro='ResizeObserver' in window?new ResizeObserver(sync):null;ro?.observe(track);
 window.addEventListener('pagehide',e=>{clearTimeout(timer);if(!e.persisted)ro?.disconnect()});
 window.addEventListener('pageshow',sync);sync();
})();
