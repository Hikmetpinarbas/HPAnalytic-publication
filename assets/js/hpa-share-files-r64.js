/* Native file share where supported; otherwise use the normal download link. */
(() => {
 'use strict';
 if(!navigator.share||!navigator.canShare)return;
 const cache=new Map();
 const prepare=a=>{
  if(cache.has(a.href))return;
  cache.set(a.href,fetch(a.href,{credentials:'same-origin'}).then(r=>{
   if(!r.ok)throw Error('file');return r.blob()
  }).then(b=>new File([b],a.download||'HPAnalytic.jpg',{type:b.type||'image/jpeg'})).catch(()=>null));
 };
 const ready=new WeakMap();
 document.querySelectorAll('a[data-hpa-share-file]').forEach(a=>{
  const load=()=>{prepare(a);cache.get(a.href)?.then(f=>{if(f)ready.set(a,f)})};
  for(const ev of ['pointerenter','focus','touchstart'])a.addEventListener(ev,load,{passive:true,once:true});
  a.addEventListener('click',e=>{
   const f=ready.get(a);if(!f||!navigator.canShare({files:[f]}))return;
   e.preventDefault();navigator.share({files:[f]}).catch(err=>{
    if(err.name!=='AbortError'){const link=document.createElement('a');link.href=a.href;link.download=a.download;link.click()}
   });
  });
 });
})();
