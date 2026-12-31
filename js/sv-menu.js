/* DeepSeek menu donor, mounted on the existing native dialog. No new router. */
(()=> {
 const plan=document.getElementById('plan');if(!plan)return;
 const rooms=[...plan.querySelectorAll('.odalar a[href]')];if(!rooms.length)return;
 const rm=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
 const featured=document.createElement('section');featured.className='sv-menu-feature';featured.setAttribute('aria-label','Oda önizlemesi');
 const number=document.createElement('span');number.className='sv-menu-index';number.setAttribute('aria-hidden','true');
 const icon=document.createElement('span');icon.className='sv-menu-feature-icon';icon.setAttribute('aria-hidden','true');
 const copy=document.createElement('div');copy.className='sv-menu-copy';
 const kicker=document.createElement('span');kicker.className='sv-menu-kicker';kicker.textContent='VITRUVIUS / KAT PLANI';
 const title=document.createElement('h3');const desc=document.createElement('p');copy.append(kicker,title,desc);featured.append(number,icon,copy);
 const header=plan.querySelector('header');header.after(featured);const original=document.querySelector('.site-header .logo');if(original){const brand=document.createElement('span');brand.className='sv-menu-brand';brand.setAttribute('aria-hidden','true');for(const n of original.children)brand.append(n.cloneNode(true));header.insertBefore(brand,header.firstChild);}
 const spot=document.createElement('div');spot.className='sv-menu-spot';spot.setAttribute('aria-hidden','true');plan.prepend(spot);
 let current=null,timer=null,raf=null,xy=null,gesture=null;
 const cancel=()=>{if(timer!==null)clearTimeout(timer);timer=null;if(raf!==null)cancelAnimationFrame(raf);raf=null;xy=null;gesture=null;featured.classList.remove('sv-changing');plan.style.removeProperty('--sv-drag');plan.style.removeProperty('--sv-spot-x');plan.style.removeProperty('--sv-spot-y')};
 function name(a){const span=a.querySelector('span');return [...(span?.childNodes??[])].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent).join('').trim()||a.textContent.trim()}
 function show(a,instant=false){
   if(!a||current===a&&!instant)return;current=a;if(timer!==null)clearTimeout(timer);
   const apply=()=>{timer=null;number.textContent=String(rooms.indexOf(a)+1).padStart(2,'0');title.textContent=name(a);desc.textContent=a.querySelector('small')?.textContent||'';icon.replaceChildren();const sv=a.querySelector('svg');if(sv)icon.append(sv.cloneNode(true));featured.classList.remove('sv-changing')};
   if(instant||rm.matches){apply();return}
   featured.classList.add('sv-changing');timer=setTimeout(apply,130);
 }
 rooms.forEach((a,i)=>{a.dataset.svRoom=String(i+1).padStart(2,'0');a.style.setProperty('--sv-room-delay',String(i));a.addEventListener('pointerenter',()=>{if(plan.open&&fine.matches)show(a)});a.addEventListener('focus',()=>{if(plan.open)show(a)})});
 plan.addEventListener('pointermove',e=>{if(!plan.open||rm.matches||!fine.matches||e.pointerType==='touch')return;const box=plan.getBoundingClientRect();xy=[100*(e.clientX-box.left)/box.width,100*(e.clientY-box.top)/box.height];if(raf===null)raf=requestAnimationFrame(()=>{raf=null;if(xy&&plan.open){plan.style.setProperty('--sv-spot-x',xy[0]+'%');plan.style.setProperty('--sv-spot-y',xy[1]+'%')}})},{passive:true});
 plan.addEventListener('pointerleave',()=>{if(raf!==null)cancelAnimationFrame(raf);raf=null;xy=null;plan.style.removeProperty('--sv-spot-x');plan.style.removeProperty('--sv-spot-y')});
 const observer=new MutationObserver(()=>{if(plan.open){plan.scrollTop=0;show(rooms.find(a=>a.getAttribute('aria-current')==='page')||rooms[0],true)}else cancel()});observer.observe(plan,{attributes:true,attributeFilter:['open']});
 plan.addEventListener('keydown',e=>{if(!plan.open||!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key))return;const i=rooms.indexOf(document.activeElement);if(i<0)return;e.preventDefault();const delta=['ArrowRight','ArrowDown'].includes(e.key)?1:-1;rooms[(i+delta+rooms.length)%rooms.length].focus({preventScroll:false})});
 plan.addEventListener('touchstart',e=>{if(!plan.open||plan.scrollTop>0||e.touches.length!==1)return;gesture={y:e.touches[0].clientY,x:e.touches[0].clientX,t:performance.now()}},{passive:true});
 plan.addEventListener('touchmove',e=>{if(!gesture||e.touches.length!==1||plan.scrollTop>0)return;const y=e.touches[0].clientY-gesture.y,x=e.touches[0].clientX-gesture.x;if(y>16&&Math.abs(x)<y*.6&&!rm.matches)plan.style.setProperty('--sv-drag',Math.min(72,y*.22)+'px')},{passive:true});
 plan.addEventListener('touchend',e=>{if(!gesture)return;const d=e.changedTouches[0],y=d.clientY-gesture.y,x=d.clientX-gesture.x,dt=performance.now()-gesture.t;gesture=null;plan.style.removeProperty('--sv-drag');if(plan.open&&plan.scrollTop<=0&&Math.abs(x)<y*.6&&(y>100||(y>36&&y/Math.max(dt,1)>.5)))plan.close()},{passive:true});
 plan.addEventListener('touchcancel',()=>{gesture=null;plan.style.removeProperty('--sv-drag')},{passive:true});
 plan.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(a&&plan.open&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&e.button===0)plan.close()},{capture:true});
 plan.addEventListener('close',cancel);rm.addEventListener('change',()=>{if(rm.matches&&current)show(current,true)});
 addEventListener('pagehide',()=>{observer.disconnect();cancel()},{once:true});
 show(rooms.find(a=>a.getAttribute('aria-current')==='page')||rooms[0],true);
})();

