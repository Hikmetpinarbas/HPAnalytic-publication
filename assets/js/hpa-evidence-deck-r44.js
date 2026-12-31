/* Local horizontal evidence decks. Native touch scrolling remains authoritative. */
(()=>{
 'use strict';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 for(const root of document.querySelectorAll('[data-hpa-deck]')){
  const track=root.querySelector('.hpa-deck-track'),prev=root.querySelector('[data-deck-prev]'),next=root.querySelector('[data-deck-next]'),status=root.querySelector('[data-deck-status]');
  const labels=JSON.parse(root.querySelector('.hpa-deck-labels').textContent);let target=null, timer, last=0;
  const slides=[...track.querySelectorAll(':scope > .hpa-deck-slide')];
  const index=()=>Math.max(0,Math.min(labels.length-1,Math.round(track.scrollLeft/Math.max(1,track.clientWidth))));
  function sync(){const i=index();
   if(i!==last){last=i;if(!reduced.matches)slides[i]?.querySelector('figure')?.dispatchEvent(new CustomEvent('hpa:chart-slide',{bubbles:true}));}
   status.textContent=(i+1)+' / '+labels.length+' · '+labels[i];const n=target??i;prev.disabled=n===0;next.disabled=n===labels.length-1}
  function go(i){target=Math.max(0,Math.min(labels.length-1,i));track.scrollTo({left:target*track.clientWidth,behavior:reduced.matches?'instant':'smooth'});sync()}
  prev.addEventListener('click',()=>go((target??index())-1));next.addEventListener('click',()=>go((target??index())+1));
  track.addEventListener('keydown',e=>{if(e.target!==track||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();go(e.key==='Home'?0:e.key==='End'?labels.length-1:(target??index())+(e.key==='ArrowRight'?1:-1))});
  track.addEventListener('scroll',()=>{sync();clearTimeout(timer);timer=setTimeout(()=>{target=null;sync()},160)},{passive:true});
  track.addEventListener('pointerdown',()=>{target=null;clearTimeout(timer);sync()},{passive:true});
  window.addEventListener('pagehide',()=>clearTimeout(timer));sync();
 }
 for(const fig of document.querySelectorAll('.hpa-action-orbit-r44')){
  const controls=[...fig.querySelectorAll('[data-orbit]')],read=fig.querySelector('.hpa-orbit-readout');
  const labels={pass:'Pas · 78 kayıt · 11,82 / 90',shot:'Şut · 48 kayıt · 7,27 / 90',duel:'Hava mücadelesi · 48 kayıt · 7,27 / 90'};let pin=null;
  function show(key){controls.forEach(el=>{const k=el.dataset.orbit;el.classList.toggle('is-muted',Boolean(key&&k!==key));el.setAttribute('aria-pressed',String(k===pin))});read.textContent=key?labels[key]:'Her nokta bir kayıtlı aksiyondur; dizilim zaman veya saha konumu göstermez.'}
  controls.forEach(el=>{const key=el.dataset.orbit;const toggle=()=>{pin=pin===key?null:key;show(pin)};
   el.addEventListener('click',toggle);el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')show(key)});el.addEventListener('pointerleave',()=>show(pin));
   el.addEventListener('focus',()=>show(key));el.addEventListener('blur',()=>show(pin));
   if(el.tagName.toLowerCase()==='g')el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}else if(e.key==='Escape'){pin=null;show(null)}});
  });
 }
})();
