(()=>{'use strict';
function boot(){for(const fig of document.querySelectorAll('.hpa-target-radar')){
 if(fig.dataset.bound)continue;fig.dataset.bound='true';
 const d=JSON.parse(fig.querySelector('.tr-data').textContent),sel=fig.querySelector('select'),read=fig.querySelector('.tr-read'),p=fig.querySelector('.tr-p1.tr-profile'),nodes=[...fig.querySelectorAll('.tr-node.tr-p1')],hits=[...fig.querySelectorAll('[data-axis][role=button],button[data-axis]')],allNodes=[...fig.querySelectorAll('.tr-node')],rm=matchMedia('(prefers-reduced-motion: reduce)');
 let pin=null,hover=null,team=1;
 const xy=(i,v)=>[210+128*v*Math.sin(i*Math.PI/2),210-128*v*Math.cos(i*Math.PI/2)];
 const fmt=v=>v.toLocaleString('tr-TR',{maximumFractionDigits:2});
 function paint(){const a=hover??pin;
  hits.forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.axis===pin)));
  allNodes.forEach(el=>{const active=a===null||+el.dataset.axis===a;el.classList.toggle('tr-active',a!==null&&active);el.classList.toggle('tr-muted',!active)});
  if(a===null){read.textContent='Bir eksene dokunarak iki oyuncunun değerini gör.';return}
  read.textContent=d.labels[a]+' · '+[0,team].map(i=>d.players[i].name+': '+fmt(d.players[i].values[a])).join(' / ');
 }
 function change(){team=+sel.value;const vals=d.players[team].values.map((v,i)=>xy(i,v/d.maxima[i]));const pts=vals.map(p=>p.join(',')).join(' ');
  if(window.gsap&&!rm.matches)window.gsap.to(p,{attr:{points:pts},duration:.35,ease:'power2.out',overwrite:true});else p.setAttribute('points',pts);
  nodes.forEach((n,i)=>{if(window.gsap&&!rm.matches)window.gsap.to(n,{attr:{cx:vals[i][0],cy:vals[i][1]},duration:.35,overwrite:true});else {n.setAttribute('cx',vals[i][0]);n.setAttribute('cy',vals[i][1])}});
  paint();
 }
 sel.addEventListener('change',change);
 hits.forEach(el=>{const i=+el.dataset.axis;const toggle=()=>{pin=pin===i?null:i;hover=null;paint()};
  el.addEventListener('click',toggle);el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=i;paint()}});
  el.addEventListener('pointerleave',()=>{hover=null;paint()});el.addEventListener('focus',()=>{hover=i;paint()});el.addEventListener('blur',()=>{hover=null;paint()});
  el.addEventListener('keydown',e=>{if(e.key==='Escape'){pin=hover=null;paint()}else if(el.tagName.toLowerCase()==='g'&&(e.key==='Enter'||e.key===' ')){e.preventDefault();toggle()}});
 });paint();
}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
