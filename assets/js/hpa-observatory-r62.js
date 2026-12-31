(() => {
 'use strict';
 const mount=document.getElementById('hpa-saha-mount'), sch=window.__AG_SCHEDULER__;
 if(!mount || mount.dataset.obs==='1')return;
 mount.dataset.obs='1';
 const rm=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
 const rest={x:50,y:50,i:.18},cur={...rest},target={...rest};
 let hover=null,focused=null,run=false,stop=null,pending=false;
 const write=()=>{mount.style.setProperty('--obs-x',cur.x.toFixed(2)+'%');mount.style.setProperty('--obs-y',cur.y.toFixed(2)+'%');mount.style.setProperty('--obs-i',cur.i.toFixed(3))};
 function point(el,i){if(!el)return null;const a=el.getBoundingClientRect(),b=mount.getBoundingClientRect();return b.width&&b.height?{x:Math.max(0,Math.min(100,(a.left+a.width/2-b.left)/b.width*100)),y:Math.max(0,Math.min(100,(a.top+a.height/2-b.top)/b.height*100)),i}:null}
 function tick(_now,dt){const k=1-Math.exp(-(dt||16)/110);for(const p of ['x','y','i'])cur[p]+=(target[p]-cur[p])*k;write();if(Math.abs(cur.x-target.x)+Math.abs(cur.y-target.y)<.1&&Math.abs(cur.i-target.i)<.002){Object.assign(cur,target);write();run=false;return false}return true}
 function update(){pending=false;const pin=mount.querySelector('.hpai-cell.is-pinned.is-active')||mount.querySelector('.hpai-cell.is-pinned');const t=point(focused,.85)||point(hover,.6)||point(pin,1)||rest;Object.assign(target,t);
 if(rm.matches||!sch?.register||document.hidden){if(stop)stop();run=false;Object.assign(cur,target);write();return}
 if(!run){run=true;stop=sch.register('home-observatory-r62',tick,{element:mount})}}
 const queue=()=>{if(!pending){pending=true;queueMicrotask(update)}};
 mount.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||!fine.matches)return;const c=e.target.closest?.('.hpai-cell');if(c!==hover){hover=c;queue()}},{passive:true});
 mount.addEventListener('pointerleave',()=>{hover=null;queue()},{passive:true});
 mount.addEventListener('focusin',e=>{focused=e.target.closest?.('.hpai-cell')||null;queue()});
 mount.addEventListener('focusout',()=>{focused=null;queue()});
 const mo=new MutationObserver(queue);mo.observe(mount,{subtree:true,childList:true,attributes:true,attributeFilter:['class','data-ag-selected','data-ag-hover']});
 rm.addEventListener?.('change',queue);addEventListener('resize',queue,{passive:true});
 addEventListener('pagehide',()=>{if(stop)stop();run=false});
 write();queue();
})();