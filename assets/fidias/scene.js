(()=>{const scenes=[...document.querySelectorAll('[data-hpa-scene]')];const visible=new Map();
const sync=()=>{for(const el of scenes)el.dataset.sceneActive=String(!document.hidden&&visible.get(el)===true)};
if(!('IntersectionObserver' in window))return;
const observer=new IntersectionObserver(entries=>{for(const entry of entries)visible.set(entry.target,entry.isIntersecting);sync()},{rootMargin:'40px',threshold:0});
scenes.forEach(el=>{visible.set(el,false);observer.observe(el)});sync();
document.addEventListener('visibilitychange',sync);
})();
