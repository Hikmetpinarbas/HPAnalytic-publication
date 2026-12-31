/* R9 motion donor: local GSAP timeline, manually advanced by the existing canonical scheduler. */
(()=>{
 const root=document.getElementById('hpa-kislyak-scrolly'),rm=matchMedia('(prefers-reduced-motion: reduce)');
 if(!root)return;
 const stage=root.querySelector('.hpa-scrolly-stage'),sch=window.__AG_SCHEDULER__;if(!stage||!sch?.register)return;
 root.dataset.hpaChapterReady='';let visible=false,disposed=false,last=root.dataset.activeStage,tl=null,g=null,loading=null,serial=0;
 function inView(){const b=stage.getBoundingClientRect();return b.bottom>0&&b.top<innerHeight;}
 function clear(){serial++;sch.unregister('premier-zone-glint');tl?.kill();tl=null;stage.style.removeProperty('--hpa-chapter-glint');stage.style.removeProperty('--hpa-chapter-rise');}
 function load(){if(window.gsap)return Promise.resolve(window.gsap);if(!loading)loading=new Promise((res,rej)=>{const s=document.createElement('script');s.src='/js/sv-vendor/gsap.min.js';s.onload=()=>res(window.gsap);s.onerror=rej;document.head.append(s)});return loading}
 async function signal(){const v=root.dataset.activeStage;if(v===last)return;last=v;clear();const id=serial;
  if(disposed||!inView()||rm.matches||document.hidden)return;
  try{g=await load();if(!g||disposed||id!==serial||!inView()||rm.matches||document.hidden)return;
  const val={a:0,y:5};tl=g.timeline({paused:true}).to(val,{a:1,y:0,duration:.24,ease:'power2.out'}).to(val,{a:0,duration:.40,ease:'power2.inOut'});const start=performance.now();sch.register('premier-zone-glint',now=>{const p=Math.min(1,(now-start)/640);tl.progress(p,false);stage.style.setProperty('--hpa-chapter-glint',val.a.toFixed(4));stage.style.setProperty('--hpa-chapter-rise',val.y.toFixed(2)+'px');if(p===1){clear();return false}return true},{element:stage});
  }catch{clear()}}
 const mo=new MutationObserver(signal);mo.observe(root,{attributes:true,attributeFilter:['data-active-stage']});
 const io=new IntersectionObserver(es=>{visible=es.some(e=>e.isIntersecting);if(!visible)clear()});io.observe(stage);
 rm.addEventListener('change',()=>{if(rm.matches)clear()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
 addEventListener('pagehide',e=>{clear();if(!e.persisted){disposed=true;mo.disconnect();io.disconnect()}});
})();