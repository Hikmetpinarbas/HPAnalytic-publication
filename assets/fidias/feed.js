(()=>{const t=document.querySelector('#hpa-feed-track');if(!t)return;
const feed=t.closest('.hpa-feed');let visible=false;
const sync=()=>feed.dataset.visible=String(visible&&!document.hidden);
new IntersectionObserver(es=>{visible=es[0].isIntersecting;sync()}).observe(feed);
document.addEventListener('visibilitychange',sync);
fetch('/assets/data/editorial-feed.json',{credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error('feed');return r.json()}).then(d=>{
if(!Array.isArray(d.items)||!d.items.length)return;
const group=document.createElement('div');group.className='hpa-feed-group';
for(const item of d.items){if(typeof item.text!=='string'||typeof item.url!=='string')continue;
let u;try{u=new URL(item.url,location.origin)}catch{continue}
if(u.protocol!=='https:'&&u.origin!==location.origin)continue;
const a=document.createElement('a');a.href=u.href;a.textContent=item.text;group.append(a)}
if(!group.childNodes.length)return;
const clone=group.cloneNode(true);clone.setAttribute('aria-hidden','true');
clone.querySelectorAll('a').forEach(a=>a.tabIndex=-1);
const flow=document.createElement('div');flow.className='hpa-feed-flow';flow.append(group,clone);t.replaceChildren(flow);
}).catch(()=>{})})();
