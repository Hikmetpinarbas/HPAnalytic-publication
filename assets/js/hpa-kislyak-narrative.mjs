/* Evidence focus: transient pointer/key preview, deliberate pin, exact labels. No autonomous clock. */
for(const fig of document.querySelectorAll('.kr-figure:has([data-kr-point])')){
 const points=[...fig.querySelectorAll('[data-kr-point]')],out=fig.querySelector('[data-kr-readout]');
 if(!points.length||!out)continue;
 const normal=out.textContent;let pinned=null,hover=null,focus=null;
 const track=document.createElement('div');track.className='kr-data-ticker';track.setAttribute('role','group');track.setAttribute('aria-label','Grafik verileri — yatay kaydır');
 const summary=document.createElement('span');summary.className='kr-ticker-overview';summary.textContent=normal;track.append(summary);
 const marks=points.map((p,i)=>{const b=document.createElement('button');b.type='button';b.className='kr-ticker-item';b.textContent=p.dataset.label;b.setAttribute('aria-pressed','false');b.tabIndex=i===0?0:-1;track.append(b);return b});
 (fig.querySelector('.kr-visual')||out).after(track);out.classList.add('kr-reader-status');
 function reveal(i){const z=marks[i];if(!z)return;const target=z.getBoundingClientRect().left-track.getBoundingClientRect().left+track.scrollLeft-(track.clientWidth-z.offsetWidth)/2;track.scrollTo({left:Math.max(0,target),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
 marks.forEach((b,i)=>{b.addEventListener('click',e=>{e.stopPropagation();pin(i);reveal(i)});b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen'){hover=i;paint(false)}});b.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen'){hover=null;paint(false)}});b.addEventListener('focus',()=>{focus=i;paint(false)});b.addEventListener('blur',()=>{if(focus===i)focus=null;paint(false)});b.addEventListener('keydown',e=>{const k=e.key;if(k==='Escape'){e.preventDefault();clear()}else if(['ArrowLeft','ArrowRight'].includes(k)){e.preventDefault();const j=(i+(k==='ArrowRight'?1:-1)+marks.length)%marks.length;marks.forEach((x,n)=>x.tabIndex=n===j?0:-1);marks[j].focus({preventScroll:true});reveal(j)}})});
 function paint(sync=true){
  const i=hover??focus??pinned;for(const [j,p] of points.entries()){
   p.setAttribute('aria-pressed',String(j===pinned));
   if(i===j)p.dataset.krActive=j===pinned?'pinned':'preview';else delete p.dataset.krActive;
  }
  if(i===null)delete fig.dataset.krEngaged;else fig.dataset.krEngaged=i===pinned?'pinned':'preview';
  out.textContent=i===null?normal:points[i].dataset.label;
  marks.forEach((b,j)=>{b.setAttribute('aria-pressed',String(j===pinned));b.dataset.active=String(j===i)});
  if(sync&&i!==null)reveal(i);
 }
 function clear(){pinned=null;hover=null;focus=null;paint()}
 function pin(i){if(pinned===i){clear();return;}pinned=i;hover=null;focus=null;paint()}
 points.forEach((p,i)=>{
  p.setAttribute('role','button');p.setAttribute('aria-label',p.dataset.label);p.setAttribute('aria-pressed','false');p.tabIndex=i===0?0:-1;
  p.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen'){hover=i;paint()}});
  p.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen'){hover=null;paint()}});
  p.addEventListener('focus',()=>{focus=i;paint()});p.addEventListener('blur',()=>{if(focus===i)focus=null;paint()});
  p.addEventListener('click',e=>{e.stopPropagation();pin(i)});
  p.addEventListener('keydown',e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();pin(i)}
   else if(e.key==='Escape'){e.preventDefault();clear()}
   else if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();const j=(i+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1)+points.length)%points.length;
    points.forEach((x,n)=>x.tabIndex=n===j?0:-1);points[j].focus({preventScroll:true});
   }
  });
 });
 fig.addEventListener('click',e=>{if(!e.target.closest('[data-kr-point],details,summary,button,a'))clear()});
 const io=typeof IntersectionObserver==='function'?new IntersectionObserver(es=>{if(es.some(e=>!e.isIntersecting)){hover=null;focus=null;paint()}},{threshold:0}):null;
 io?.observe(fig);window.addEventListener('pagehide',e=>{if(!e.persisted)io?.disconnect()},{once:true});
}
