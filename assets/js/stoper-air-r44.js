(()=>{'use strict';
function boot(){
 const fig=document.querySelector('#stoper-hava');if(!fig)return;
 const data=JSON.parse(fig.querySelector('.stoper-air-data').textContent);
 const pts=[...fig.querySelectorAll('.stoper-air-point')],bar=fig.querySelector('.stoper-air-choices'),read=fig.querySelector('.stoper-air-read');
 if(data.length!==pts.length||data.some(r=>!Number.isFinite(r.x)||!Number.isFinite(r.y)))return;
 const rm=matchMedia('(prefers-reduced-motion: reduce)');let pin=null,hover=null;
 const fmt=n=>n.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
 const buttons=data.map((r,i)=>{const b=document.createElement('button');b.type='button';b.textContent=r.name;bar.append(b);return b});
 function paint(){
  const active=hover??pin;
  pts.forEach((p,i)=>{const opacity=active===null||active===i?1:.32;
   if(window.gsap&&!rm.matches)window.gsap.to(p,{opacity,duration:.2,overwrite:true});else p.style.opacity=opacity;
   p.classList.toggle('active',active===i);p.setAttribute('aria-pressed',String(pin===i));
  });
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(pin===i)));
  read.textContent=active===null?'Oyuncu seçerek iki ölçümü birlikte gör.':data[active].name+' · '+fmt(data[active].x)+' hava mücadelesi / 90 · %'+fmt(data[active].y)+' kazanma';
 }
 function bind(el,i){el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=i;paint()}});
  el.addEventListener('pointerleave',()=>{hover=null;paint()});
  el.addEventListener('focus',()=>{hover=i;paint()});el.addEventListener('blur',()=>{hover=null;paint()});
  const toggle=()=>{pin=pin===i?null:i;hover=null;paint()};
  el.addEventListener('click',toggle);
  el.addEventListener('keydown',e=>{if(e.key==='Escape'){pin=hover=null;paint()}else if(el===pts[i]&&(e.key==='Enter'||e.key===' ')){e.preventDefault();toggle()}});
 }
 pts.forEach(bind);buttons.forEach(bind);paint();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
