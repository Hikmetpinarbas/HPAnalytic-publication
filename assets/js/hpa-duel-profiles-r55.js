/* R55: paired duel-success rates from a single provider summary per player.
   No inferred locations, tracking or competition equivalence. */
(()=>{
 'use strict';
 const root=document.querySelector('[data-hpa-duel-profiles]'),dataEl=document.querySelector('.decision-data');
 if(!root||!dataEl)return;
 let data;try{data=JSON.parse(dataEl.textContent)}catch{return}
 const rows=data.duelProfiles,ns='http://www.w3.org/2000/svg',rm=matchMedia('(prefers-reduced-motion: reduce)');
 if(!Array.isArray(rows)||rows.length!==4||!rows.every(p=>typeof p.name==='string'&&Number.isFinite(p.minutes)&&p.minutes>0&&[p.aerial,p.defensive].every(v=>Number.isFinite(v)&&v>=0&&v<=100)))return;
 const E=(tag,cls,t)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(t!==undefined)e.textContent=t;return e};
 const S=(tag,attrs,t)=>{const e=document.createElementNS(ns,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,String(v));if(t!==undefined)e.textContent=t;return e};
 const display=n=>n.replace('Leo Pereira','Léo Pereira');
 const fmt=n=>n.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
 const head=E('p','duel-scope',data.duelProfileScope),track=E('div','duel-track'),detail=E('p','duel-detail');
 track.setAttribute('role','group');track.setAttribute('aria-label','Dört stoperin mücadele profilleri');
 detail.setAttribute('aria-live','polite');
 const nav=E('div','duel-nav'),prev=E('button','','‹'),next=E('button','','›');
 prev.type=next.type='button';prev.setAttribute('aria-label','Önceki stoper');next.setAttribute('aria-label','Sonraki stoper');nav.append(prev,next);
 let selected=0,preview=null;const cards=[];
 function ring(svg,r,value,cls){
  const circ=2*Math.PI*r,base={cx:90,cy:90,r,fill:'none','stroke-width':5};
  svg.append(S('circle',{...base,class:'duel-ring-track'}));
  if(value>0)svg.append(S('circle',{...base,class:cls,'stroke-linecap':'round','stroke-dasharray':(circ*value/100)+' '+circ,transform:'rotate(-90 90 90)'}));
 }
 function paint(){
  const i=preview??selected;cards.forEach((c,j)=>{c.classList.toggle('is-active',i===j);c.setAttribute('aria-pressed',String(j===selected))});
  const p=rows[i];detail.textContent=display(p.name)+' · Hava %'+fmt(p.aerial)+' · Savunma %'+fmt(p.defensive)+' · '+p.minutes.toLocaleString('tr-TR')+' dk';
  prev.disabled=selected===0;next.disabled=selected===rows.length-1;
 }
 function choose(i,scroll=false){
  selected=Math.max(0,Math.min(rows.length-1,i));preview=null;paint();
  const b=cards[selected],left=b.offsetLeft;
  if(scroll&&track.scrollWidth>track.clientWidth)track.scrollTo({left,behavior:rm.matches?'auto':'smooth'});
 }
 rows.forEach((p,i)=>{
  const b=E('button','duel-card');b.type='button';b.setAttribute('aria-label',display(p.name)+', hava yüzde '+fmt(p.aerial)+', savunma yüzde '+fmt(p.defensive)+', '+p.minutes+' dakika');
  const svg=S('svg',{viewBox:'0 0 180 180','aria-hidden':'true'});ring(svg,76,p.aerial,'duel-ring-air');ring(svg,61,p.defensive,'duel-ring-def');
  svg.append(S('text',{x:90,y:88,'text-anchor':'middle',class:'duel-initials'},p.name.split(' ').map(x=>x[0]).slice(0,2).join('')),S('text',{x:90,y:105,'text-anchor':'middle',class:'duel-min'},p.minutes.toLocaleString('tr-TR')+' dk'));
  const key=E('span','duel-key');key.append(E('span','duel-key-air','Hava %'+fmt(p.aerial)),E('span','duel-key-def','Savunma %'+fmt(p.defensive)));
  b.append(E('strong','duel-name',display(p.name)),svg,key);b.addEventListener('click',()=>choose(i));
  b.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&e.buttons===0){preview=i;paint()}});
  b.addEventListener('pointerleave',()=>{preview=null;paint()});
  b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))choose(i,true)});b.addEventListener('blur',()=>{preview=null;paint()});
  cards.push(b);track.append(b);
 });
 prev.onclick=()=>choose(selected-1,true);next.onclick=()=>choose(selected+1,true);
 track.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();choose(selected+(e.key==='ArrowLeft'?-1:1),true);cards[selected].focus({preventScroll:true})}});
 root.append(head,track,nav,detail);paint();
})();
