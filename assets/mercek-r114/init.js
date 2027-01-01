(function(){
'use strict';
function boot(){
 document.querySelectorAll('[data-mercek-carousel]').forEach(el=>HPAMercekCarousel.mount(el.querySelector('[data-mr-stage]'),el.dataset.mercekCarousel==='besiktas-stoper'?HPAMercekCards['besiktas-stoper'].slice(1):HPAMercekCards[el.dataset.mercekCarousel]));
 document.querySelectorAll('[data-hpa-scene]').forEach(el=>HPAMercek.mount(el,el.dataset.hpaScene));
 if(window.ScrollTrigger&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  gsap.registerPlugin(ScrollTrigger);
  document.querySelectorAll('.mercek-review,.mr-scene').forEach(el=>ScrollTrigger.create({trigger:el,start:'top 92%',once:true,onEnter:()=>{
   const v=el.querySelector('.mr-stage,.mk-stage');if(v)gsap.fromTo(v,{opacity:.78},{opacity:1,duration:.35,clearProps:'opacity',ease:'power2.out'})
  }}))
 }
}
if(document.readyState!=='complete')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
