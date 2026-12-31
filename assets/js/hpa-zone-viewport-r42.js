/* Zoom the observed-event viewport, never the document or the underlying data. */
(() => {
 'use strict';
 const svg=document.querySelector('#lab-pitch'),button=document.querySelector('#lab-zoom');
 if(!svg||!button)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const xs=[0,35,70,105],ys=[0,13.84,24.84,43.16,54.16,68];
 const full=[0,0,105,68], proxy={x:0,y:0,w:105,h:68};
 let index=7,zoomed=false,tween=null,ready=svg.dataset.zonesReady==='true';
 if(ready)button.disabled=false;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function region(i){
  const col=Math.floor(i/5),row=i%5,w=55,h=w*68/105;
  const cx=(xs[col]+xs[col+1])/2,cy=(ys[row]+ys[row+1])/2;
  return [clamp(cx-w/2,0,105-w),clamp(cy-h/2,0,68-h),w,h];
 }
 function paint(){svg.setAttribute('viewBox',[proxy.x,proxy.y,proxy.w,proxy.h].join(' '))}
 function move(box){
  tween?.kill();tween=null;
  const [x,y,w,h]=box;
  if(reduced.matches||!window.gsap?.to){Object.assign(proxy,{x,y,w,h});paint();return}
  tween=window.gsap.to(proxy,{x,y,w,h,duration:.42,ease:'power2.inOut',onUpdate:paint,onComplete:()=>{tween=null}});
 }
 function setZoom(value){
  zoomed=value;svg.toggleAttribute('data-zoomed',value);
  button.setAttribute('aria-pressed',String(value));
  button.textContent=value?'Sahayı göster':'Bölgeyi yakınlaştır';
  move(value?region(index):full);
 }
 svg.addEventListener('hpa:zones-ready',()=>{ready=true;button.disabled=false});
 svg.addEventListener('hpa:zone-pin',e=>{
  const i=e.detail?.index;if(!Number.isInteger(i)||i<0||i>=15)return;
  index=i;if(zoomed)move(region(i));
 });
 button.addEventListener('click',()=>{if(ready)setZoom(!zoomed)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&zoomed){setZoom(false);button.focus()}});
 reduced.addEventListener('change',()=>{if(reduced.matches)move(zoomed?region(index):full)});
 window.addEventListener('pagehide',()=>{tween?.kill();tween=null});
})();
