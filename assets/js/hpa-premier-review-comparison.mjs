/* Local, finite gesture/selection adapter. Shared R24 GSAP and ticker own motion. */
const rm=matchMedia('(prefers-reduced-motion: reduce)');
for(const fig of document.querySelectorAll('[data-comp-figure]')){
 const panels=[...fig.querySelectorAll('[data-comp-panel]')], nav=fig.querySelector('.comp-nav');
 let current=0, swipe=null, blockClick=0;
 const states=panels.map(p=>({panel:p,marks:[...p.querySelectorAll('[data-comp-index]')],ticks:[...p.querySelectorAll('[data-comp-tick]')],out:p.querySelector('.comp-readout'),pin:null}));
 function apply(s,k,scroll=false){for(const n of [...s.marks,...s.ticks]){const i=Number(n.dataset.compIndex??n.dataset.compTick);n.toggleAttribute('data-comp-active',k===i);n.setAttribute('aria-pressed',String(s.pin===i))}
  for(const m of s.marks){const group=document.getElementById(m.dataset.compMotionMark);if(group)group.toggleAttribute('data-comp-ink',Number(m.dataset.compIndex)===k);
    if(m.tagName.toLowerCase()==='rect'){for(const n of [0,1]){let dot=document.getElementById(m.dataset.compMotionMark.replace('hpa-pair-','hpa-dot-')+'-'+n);if(dot)dot.toggleAttribute('data-comp-ink',Number(m.dataset.compIndex)===k)}}}
  s.out.textContent=k===null?'':s.ticks[k].dataset.compReadout;
  if(k!==null&&scroll){let t=s.ticks[k],track=t.parentElement;track.scrollTo({left:Math.max(0,t.offsetLeft-track.offsetLeft),behavior:rm.matches?'instant':'smooth'})}
 }
 function bind(s,n,k){n.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')apply(s,k,true)});n.addEventListener('pointerleave',()=>apply(s,s.pin));n.addEventListener('focusin',()=>apply(s,k,true));n.addEventListener('focusout',()=>apply(s,s.pin));n.addEventListener('click',e=>{if(performance.now()<blockClick){e.preventDefault();return;}s.pin=s.pin===k?null:k;apply(s,s.pin,true)});if(n.tagName.toLowerCase()!=='button')n.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();n.click?n.click():n.dispatchEvent(new MouseEvent('click',{bubbles:true}))}})}
 states.forEach(s=>{s.marks.forEach((n,k)=>bind(s,n,k));s.ticks.forEach((n,k)=>bind(s,n,k));apply(s,null)});
 function slide(i,animate=true){current=(i+panels.length)%panels.length;panels.forEach((p,j)=>{p.hidden=j!==current});if(nav){nav.hidden=false;nav.querySelector('.comp-count').textContent=panels[current].dataset.compTitle+' · '+String(current+1).padStart(2,'0')+' / '+String(panels.length).padStart(2,'0')};fig.dataset.compSlide=String(current);if(animate)fig.dispatchEvent(new CustomEvent('hpa:chart-slide',{bubbles:true}))}
 if(nav){nav.querySelector('.comp-prev').addEventListener('click',()=>slide(current-1));nav.querySelector('.comp-next').addEventListener('click',()=>slide(current+1));nav.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();slide(current+(e.key==='ArrowRight'?1:-1))}});for(const p of panels){const v=p.querySelector('.comp-visual');v.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')swipe=[e.clientX,e.clientY]},{passive:true});v.addEventListener('pointercancel',()=>swipe=null,{passive:true});v.addEventListener('pointerup',e=>{if(!swipe)return;const dx=e.clientX-swipe[0],dy=e.clientY-swipe[1];swipe=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4){blockClick=performance.now()+350;slide(current+(dx<0?1:-1))}},{passive:true})}}
 slide(0,false)
}
