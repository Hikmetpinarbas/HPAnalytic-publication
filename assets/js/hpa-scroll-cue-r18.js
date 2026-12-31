/* Reusable opt-in GSAP native-scroll cue, using the existing HPA scheduler. */
(()=>{'use strict';
function boot(){
 const g=window.gsap,sch=window.__AG_SCHEDULER__,nodes=[...document.querySelectorAll('[data-hpa-scroll-cue]')];
 if(!g?.timeline||!sch?.scheduleOnce||!nodes.length)return;
 const rm=matchMedia('(prefers-reduced-motion: reduce)'),ctl=new AbortController(),opts={signal:ctl.signal,passive:true};
 let disposed=false;const tracks=nodes.flatMap((el,i)=>{const horizontal=el.dataset.hpaCueAxis==='x',source=horizontal?document.querySelector(el.dataset.hpaCueSource||':not(*)'):el;if(!source||(horizontal&&source.querySelectorAll('[data-hpf-slide]').length<2))return [];const v={p:0},tl=g.timeline({paused:true});tl.to(v,{p:1,duration:1,ease:'power1.inOut'});return [{el,source,horizontal,v,tl,key:'hpa-scroll-cue-'+i}]});const visible=new Set(tracks.map(t=>t.el));
 
 const io=typeof IntersectionObserver==='function'?new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting)visible.add(e.target);else visible.delete(e.target)} schedule()}):null;
 tracks.forEach(t=>{io?.observe(t.el);if(t.horizontal)t.source.addEventListener('scroll',schedule,opts)});
 function clear(t){t.el.style.removeProperty('--hpa-scroll-cue');delete t.el.dataset.hpaGsapCue}
 function schedule(){if(disposed||document.hidden||rm.matches)return;for(const t of tracks){if(!visible.has(t.el))continue;sch.scheduleOnce(t.key,()=>{
 if(disposed||document.hidden||rm.matches||!visible.has(t.el))return;
 const r=t.el.getBoundingClientRect(),range=t.source.scrollWidth-t.source.clientWidth;
 if(t.horizontal&&range<=1){clear(t);return;}
 const p=Math.max(0,Math.min(1,t.horizontal?t.source.scrollLeft/range:(innerHeight-r.top)/Math.max(1,innerHeight*.65)));
 t.tl.progress(p,false);t.el.style.setProperty('--hpa-scroll-cue',t.v.p.toFixed(4));t.el.dataset.hpaGsapCue='active';
 })}}
 function reset(){for(const t of tracks)clear(t);}
 addEventListener('scroll',schedule,opts);addEventListener('resize',schedule,opts);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()},opts);
 rm.addEventListener('change',()=>{if(rm.matches)reset();else schedule()},opts);
 addEventListener('pageshow',schedule,opts);
 addEventListener('pagehide',e=>{if(!e.persisted){disposed=true;ctl.abort();io?.disconnect();tracks.forEach(t=>{t.tl.kill();clear(t)})}},opts);
 if(!rm.matches)schedule();
}
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',boot,{once:true}):boot();
})();
