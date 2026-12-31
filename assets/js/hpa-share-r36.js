/* R53: user-initiated native share, explicit social links & safe downloads; no background posts/requests. */
(() => {
 'use strict';
 for(const box of document.querySelectorAll('[data-hpa-share]')){
  const note=box.querySelector('[role="status"]'),link=document.querySelector('link[rel="canonical"]')?.href,button=box.querySelector('[data-copy-link]'),native=box.querySelector('[data-native-share]'),field=box.querySelector('[data-link-fallback]');
  let u;try{u=new URL(link)}catch(_){}
  const valid=u?.protocol==='https:'&&u?.hostname==='hpanalytic.com';
  if(!valid){button.hidden=true;native.hidden=true;box.querySelectorAll('[data-share-intent]').forEach(a=>a.hidden=true);continue;}
  if(typeof navigator.share==='function'){
   native.hidden=false;native.addEventListener('click',async()=>{try{await navigator.share({title:document.querySelector('meta[property="og:title"]')?.content||document.title,url:link});note.textContent='Paylaşım tamamlandı.'}catch(e){if(e.name!=='AbortError')note.textContent='Paylaşım açılamadı; bağlantıyı kopyalayabilirsiniz.'}});
  }
  button.addEventListener('click',async()=>{try{if(!navigator.clipboard?.writeText)throw Error('clipboard unavailable');await navigator.clipboard.writeText(link);note.textContent='Bağlantı kopyalandı.'}catch(_){field.hidden=false;field.value=link;field.focus();field.select();note.textContent='Bağlantıyı seçip kopyalayabilirsiniz.'}});
  document.addEventListener('click',e=>{if(!box.contains(e.target))box.open=false});
  box.addEventListener('keydown',e=>{if(e.key==='Escape'){box.open=false;box.querySelector('summary').focus()}});
  box.addEventListener('toggle',()=>{if(!box.open){note.textContent='';field.hidden=true}});
 }
})();
