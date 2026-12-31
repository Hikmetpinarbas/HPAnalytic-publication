const rail=document.querySelector('#hpf-rail');
if(rail){
 const section=rail.closest('.hpf-gallery'),slides=[...rail.querySelectorAll('[data-hpf-slide]')],dots=[...section.querySelectorAll('[data-hpf-dot]')],index=section.querySelector('[data-hpf-index]'),play=section.querySelector('[data-hpf-play]'),rm=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(pointer:fine)');
 let active=-1,playing=false,visible=false,hover=false,timer=null;
 const schedule=(id,fn)=>{const s=window.__AG_SCHEDULER__;if(s?.scheduleOnce)s.scheduleOnce(id,fn,{allowReducedMotion:true});else fn()};
 function paint(){
  const rect=rail.getBoundingClientRect(),cx=rect.left+rail.clientLeft+rail.clientWidth/2;let best=0,d=Infinity;
  for(const [i,x] of slides.entries()){const r=x.getBoundingClientRect(),delta=Math.abs(r.left+r.width/2-cx);if(delta<d){best=i;d=delta}}
  if(best===active)return;const changed=active>=0;active=best;
  index.textContent=String(best+1).padStart(2,'0')+' / '+String(slides.length).padStart(2,'0');
  for(const [i,x] of slides.entries())x.dataset.hpfActive=String(i===best);
  dots.forEach((x,i)=>x.setAttribute('aria-pressed',String(i===best)));
  if(changed)window.__HPA_V3_BUS__?.select({family:'exhibition',eventId:'plate-'+best});
 }
 function go(i){const dest=slides[(i+slides.length)%slides.length],r=rail.getBoundingClientRect(),d=dest.getBoundingClientRect();
  const left=Math.max(0,Math.min(rail.scrollWidth-rail.clientWidth,rail.scrollLeft+d.left+d.width/2-r.left-rail.clientLeft-rail.clientWidth/2));
  rail.scrollTo({left,behavior:rm.matches?'instant':'smooth'});}
 function stop(){playing=false;clearTimeout(timer);timer=null;play.textContent='Oynat';play.setAttribute('aria-pressed','false')}
 function arm(){clearTimeout(timer);timer=setTimeout(advance,4500)}
 function advance(){if(!playing||!visible||document.hidden||rm.matches){stop();return}if(!hover&&!section.contains(document.activeElement))go(active+1);arm()}
 rail.addEventListener('scroll',()=>schedule('hpf-gallery-scroll',paint),{passive:true});
 rail.addEventListener('pointerenter',()=>{hover=true});rail.addEventListener('pointerleave',()=>{hover=false});
 rail.addEventListener('focusin',()=>{hover=true});rail.addEventListener('focusout',e=>{hover=rail.contains(e.relatedTarget)});
 rail.addEventListener('pointerdown',stop,{passive:true});
 rail.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();stop();go(e.key==='Home'?0:e.key==='End'?slides.length-1:active+(e.key==='ArrowRight'?1:-1))}});
 section.addEventListener('keydown',e=>{if(e.key!=='Escape')return;stop();const bus=window.__HPA_V3_BUS__,s=bus?.getState?.();if(s?.family==='exhibition'&&/^plate-[0-3]$/.test(s.eventId??'')){bus.clear();e.preventDefault()}});
 section.querySelector('[data-hpf-prev]').addEventListener('click',()=>{stop();go(active-1)});section.querySelector('[data-hpf-next]').addEventListener('click',()=>{stop();go(active+1)});
 dots.forEach((d,i)=>d.addEventListener('click',()=>{stop();go(i)}));
 play.addEventListener('click',()=>{if(playing){stop();return}if(rm.matches)return;playing=true;play.textContent='Duraklat';play.setAttribute('aria-pressed','true');arm()});
 const io=new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(!visible)stop()},{threshold:.12});io.observe(rail);
 rm.addEventListener('change',()=>{stop();play.disabled=rm.matches;if(rm.matches)for(const slide of slides){const art=slide.querySelector('.hpf-art');art?.style.removeProperty('--lx');art?.style.removeProperty('--ly')}});play.disabled=rm.matches;
 window.addEventListener('pagehide',()=>{stop();io.disconnect()},{once:true});document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 for(const [i,slide] of slides.entries()){
  const art=slide.querySelector('.hpf-art');
  slide.addEventListener('pointermove',e=>{if(rm.matches||!fine.matches||e.pointerType==='touch')return;const r=art.getBoundingClientRect(),x=Math.max(0,Math.min(100,100*(e.clientX-r.left)/r.width)),y=Math.max(0,Math.min(100,100*(e.clientY-r.top)/r.height));schedule('hpf-art-light-'+i,()=>{art.style.setProperty('--lx',x+'%');art.style.setProperty('--ly',y+'%')});},{passive:true});
  slide.addEventListener('pointerleave',()=>schedule('hpf-art-light-'+i,()=>{art.style.removeProperty('--lx');art.style.removeProperty('--ly')}));
 }
 paint();
}
function collapseFilm(){const mount=document.querySelector('#hpa-saha-mount'),film=mount?.querySelector('.hpai-film');if(!film||film.parentElement.classList.contains('hpf-film-details'))return;
 const detail=document.createElement('details');detail.className='hpf-film-details';const summary=document.createElement('summary');summary.textContent='Tarihten kareler ';let arrow=document.createElement('span');arrow.textContent='+';arrow.setAttribute('aria-hidden','true');summary.append(arrow);film.before(detail);detail.append(summary,film);detail.addEventListener('toggle',()=>arrow.textContent=detail.open?'−':'+');const openForCell=e=>{const c=e.target.closest('.hpai-cell');if(c)setTimeout(()=>{if(c.getAttribute('aria-pressed')==='true')detail.open=true},0)};mount.addEventListener('click',openForCell,{capture:true});mount.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')openForCell(e)},{capture:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',collapseFilm,{once:true});else collapseFilm();window.addEventListener('load',collapseFilm,{once:true});
