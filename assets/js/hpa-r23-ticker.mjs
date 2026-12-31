/* R23 reading ticker: finite native scroll only while visible, unselected and untouched.
   A single cancellable timer, no autonomous RAF and no hidden clones. */
const rm=matchMedia('(prefers-reduced-motion: reduce)'),states=new Map();let timer=0;
const P=5000;
function stop(){clearTimeout(timer);timer=0}
function pause(s){s.cooldown=performance.now()+12000;s.track.dataset.r23TickerFlow='paused';s.track.scrollTo({left:s.track.scrollLeft,behavior:'instant'});schedule()}
function eligible(s){return s.visible&&!document.hidden&&!rm.matches&&!s.hover&&!s.fig.contains(document.activeElement)&&performance.now()>s.cooldown&&!s.track.querySelector('[aria-pressed=true]')&&s.track.scrollWidth>s.track.clientWidth+4}
function schedule(){stop();if(!rm.matches&&!document.hidden&&[...states.values()].some(s=>s.visible))timer=setTimeout(tick,P)}
function tick(){timer=0;const ss=[...states.values()].filter(eligible).sort((a,b)=>Math.abs(a.track.getBoundingClientRect().top-innerHeight/2)-Math.abs(b.track.getBoundingClientRect().top-innerHeight/2));const s=ss[0];if(s){
 const t=s.track,r=t.getBoundingClientRect();const next=[...t.children].find(x=>x.getBoundingClientRect().left>r.left+8);
 const x=next?next.getBoundingClientRect().left-r.left+t.scrollLeft:0;
 t.dataset.r23TickerFlow='active';t.scrollTo({left:Math.max(0,Math.min(t.scrollWidth-t.clientWidth,x)),behavior:'smooth'})
 }schedule()}
const io=new IntersectionObserver(es=>{for(const e of es){const s=states.get(e.target);if(s){s.visible=e.isIntersecting&&e.intersectionRatio>=.5;if(!s.visible){s.track.dataset.r23TickerFlow='paused'}}}schedule()},{threshold:[0,.5,1]});
function mount(){for(const t of document.querySelectorAll('.kr-data-ticker')){if(states.has(t))continue;const s={track:t,fig:t.closest('figure')||t,visible:false,hover:false,cooldown:0};states.set(t,s);io.observe(t);
 s.fig.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen'){s.hover=true;pause(s)}});s.fig.addEventListener('pointerleave',()=>{s.hover=false;schedule()});
 s.fig.addEventListener('focusin',()=>pause(s));s.fig.addEventListener('focusout',()=>schedule());t.addEventListener('pointerdown',()=>pause(s),{passive:true});t.addEventListener('wheel',()=>pause(s),{passive:true});
 }schedule()}
function clear(){for(const s of states.values()){s.track.dataset.r23TickerFlow='paused';s.track.scrollTo({left:s.track.scrollLeft,behavior:'instant'})}schedule()}
rm.addEventListener('change',clear);document.addEventListener('visibilitychange',clear);window.addEventListener('pagehide',stop);window.addEventListener('pageshow',schedule);document.addEventListener('hpa:chart-slide',e=>{const t=e.target.querySelector('.peer-track');if(t&&states.has(t))pause(states.get(t));mount()});mount();
