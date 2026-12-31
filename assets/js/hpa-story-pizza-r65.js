/* HPAnalytic R65: paired dark pizza, area-scaled to each metric's declared ceiling.
   Inspired by mplsoccer PyPizza / ggshakeR; original rendering, existing measured data. */
(()=>{'use strict';
const NS='http://www.w3.org/2000/svg';
const make=(tag,attrs={},text)=>{const e=document.createElementNS(NS,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));if(text!==undefined)e.textContent=text;return e};
const fmt=n=>n===null?'Veri yok':Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2});
function init(){
 for(const root of document.querySelectorAll('[data-r65-pizza]')){
  let data;try{data=JSON.parse(root.querySelector('.r50-data')?.textContent||'')}catch{continue}
  if(!Array.isArray(data?.axes)||!Array.isArray(data?.players)||data.players.length<2||data.axes.some(a=>!Array.isArray(a)||!Number.isFinite(a[2])||a[2]<=0))continue;
  const plot=root.querySelector('.r65-plot'),
  peers=root.querySelector('.r65-peers'), metrics=root.querySelector('.r65-metrics'), out=root.querySelector('.r65-readout');
  let player=1,active=0,hover=null;
  const pt=(a,r)=>[160+r*Math.cos(a),160+r*Math.sin(a)];
  const fmtpt=p=>p.map(v=>v.toFixed(2)).join(' ');
  function wedge(a,b,r0,r1){
   const A=pt(a,r0),B=pt(a,r1),C=pt(b,r1),D=pt(b,r0);
   return 'M '+fmtpt(A)+' L '+fmtpt(B)+' A '+r1+' '+r1+' 0 0 1 '+fmtpt(C)+' L '+fmtpt(D)+' A '+r0+' '+r0+' 0 0 0 '+fmtpt(A)+' Z';
  }
  function radius(v,max){return Math.sqrt(29*29+Math.max(0,Math.min(1,v/max))*(126*126-29*29))}
  function draw(){
   plot.replaceChildren();
   const n=data.axes.length,step=2*Math.PI/n;
   for(const f of [0,.25,.5,.75,1])plot.append(make('circle',{cx:160,cy:160,r:Math.sqrt(29*29+f*(126*126-29*29)),class:'r65-ring'}));
   data.axes.forEach((axis,i)=>{
    const a=-Math.PI/2+i*step+.028,b=a+step-.056,m=(a+b)/2;
    const group=make('g',{'data-sector':i,class:'r65-sector'});
    for(const [lo,hi,cls,v] of [[a,m-.012,'r65-lime',data.players[0].values[i]],[m+.012,b,'r65-peer',data.players[player].values[i]]]){
     group.append(make('path',{d:wedge(lo,hi,29,126),class:'r65-bed'}));
     if(v!=null&&Number.isFinite(v)&&v>0)group.append(make('path',{d:wedge(lo,hi,29,radius(v,axis[2])),class:cls}));
    }
    const [x,y]=pt((a+b)/2,144);group.append(make('text',{x,y:y+4,'text-anchor':'middle',class:'r65-num'},String(i+1).padStart(2,'0')));
    group.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=i;paint()}});
    group.addEventListener('pointerleave',()=>{hover=null;paint()});
    group.addEventListener('click',()=>{active=i;hover=null;paint()});plot.append(group);
   });
   plot.append(make('circle',{cx:160,cy:160,r:25,class:'r65-core'}));
   plot.append(make('text',{x:160,y:164,'text-anchor':'middle',class:'r65-coretext'},'HPA'));
   paint();
  }
  function paint(){
   const i=hover??active,axis=data.axes[i],a=data.players[0],b=data.players[player];
   const motion=window.gsap&&window.gsap.to&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
   if(motion)root.dataset.r65Motion='gsap';else delete root.dataset.r65Motion;
   plot.querySelectorAll('[data-sector]').forEach(e=>{
    const selected=+e.dataset.sector===i;
    e.classList.toggle('is-active',selected);
    if(motion){window.gsap.killTweensOf(e);window.gsap.to(e,{opacity:selected?1:.74,duration:.18,ease:'power2.out',overwrite:true})}
    else e.style.removeProperty('opacity');
   });
   metrics.querySelectorAll('button').forEach((e,j)=>{e.setAttribute('aria-pressed',String(j===active));e.classList.toggle('is-preview',j===i)});
   peers.querySelectorAll('button').forEach((e,j)=>e.setAttribute('aria-pressed',String(j+1===player)));
   const val=v=>v==null||!Number.isFinite(Number(v))?'Veri yok':fmt(v)+' '+axis[1];
   out.textContent=axis[0]+' · '+a.name+' '+val(a.values[i])+' / '+b.name+' '+val(b.values[i]);
   const label=root.querySelector('[data-peer-name]');if(label)label.textContent=b.name;
   const select=root.querySelector('.r65-metric-select');if(select)select.value=String(i);
  }
  data.players.slice(1).forEach((p,j)=>{const b=document.createElement('button');b.type='button';b.textContent=p.name;b.addEventListener('click',()=>{player=j+1;hover=null;draw()});peers.append(b)});
  data.axes.forEach((a,i)=>{const b=document.createElement('button');b.type='button';b.textContent=String(i+1).padStart(2,'0')+' · '+a[0];b.addEventListener('click',()=>{active=i;hover=null;paint()});b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=i;paint()}});b.addEventListener('pointerleave',()=>{hover=null;paint()});metrics.append(b)});
  const select=document.createElement('select');select.className='r65-metric-select';select.setAttribute('aria-label','Karşılaştırılan ölçü');data.axes.forEach((a,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=String(i+1).padStart(2,'0')+' · '+a[0];select.append(o)});select.addEventListener('change',()=>{active=Number(select.value);hover=null;paint()});metrics.after(select);
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&hover!==null){hover=null;paint()}});
  draw();
 }
 for(const root of document.querySelectorAll('[data-r65-story]')){
  const track=root.querySelector('.r65-story-track'),buttons=[...root.querySelectorAll('[data-story-step]')];
  if(!track||!buttons.length)continue;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const update=()=>{const i=Math.round(track.scrollLeft/Math.max(1,track.clientWidth));buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))};
  buttons.forEach((b,i)=>b.addEventListener('click',()=>track.scrollTo({left:i*track.clientWidth,behavior:reduced.matches?'instant':'smooth'})));
  track.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update,{passive:true});update();
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();