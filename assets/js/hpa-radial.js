/* Comparative radial nodes from the article's existing, source-labelled SVG.
   Selecting a metric compares the same axis across players, never a fake value. */
(() => {
'use strict';
const ns='http://www.w3.org/2000/svg';
const svgEl=(tag,attrs)=>{const e=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,v);return e};
const el=(tag,cl,text)=>{const e=document.createElement(tag);e.className=cl;if(text!==undefined)e.textContent=text;return e};
function mount(figure){
 const svg=figure.querySelector('.hpa-radial-svg'),read=figure.querySelector('.hpa-radial-readout');
 if(!svg||!read||figure.dataset.radialBound)return;
 const nodes=[...svg.querySelectorAll('.hpa-radial-node')],profiles=[...svg.querySelectorAll('.hpa-radial-profile')];
 if(!nodes.length||!profiles.length)return;
 figure.dataset.radialBound='true';
 const byAxis=new Map(),legend=[...svg.querySelectorAll('.hpa-radial-legend')];
 for(const node of nodes){
  const m=node.id.match(/-node-(\d+)-(\d+)$/),c=node.querySelector('circle');
  if(!m||!c)continue;
  const axis=+m[2],profile=+m[1],text=node.dataset.readout||'',parts=text.split(' · ');
  const label=(parts[1]||'Ölçüm').split(':')[0],value=text.includes(': ')?text.slice(text.lastIndexOf(': ')+2):text;
  const item={node,profile,name:parts[0],label,value,x:+c.getAttribute('cx'),y:+c.getAttribute('cy')};
  if(!byAxis.has(axis))byAxis.set(axis,[]);byAxis.get(axis).push(item);
 }
 const axes=[...byAxis.keys()].sort((a,b)=>a-b);if(!axes.length)return;
 const track=el('div','hpa-compare-ticker');track.setAttribute('role','group');track.setAttribute('aria-label','Karşılaştırma eksenleri');
 const status=el('div','hpa-compare-status');status.setAttribute('aria-live','polite');
 read.before(track);read.replaceWith(status);
 const connectors=svgEl('g',{'class':'hpa-axis-connectors','pointer-events':'none'});svg.insertBefore(connectors,profiles[0]);
 let pinned=null,hover=null,profile=null;
 const buttons=axes.map(axis=>{
  const items=byAxis.get(axis),b=el('button','',items[0].label);b.type='button';b.setAttribute('aria-pressed','false');
  b.addEventListener('click',()=>{pinned=pinned===axis?null:axis;hover=null;profile=null;paint()});
  b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=axis;paint()}});
  b.addEventListener('pointerleave',()=>{hover=null;paint()});
  b.addEventListener('focus',()=>{hover=axis;paint()});b.addEventListener('blur',()=>{hover=null;paint()});
  track.append(b);return b;
 });
 function paint(){
  const axis=hover??pinned,items=axis===null?[]:byAxis.get(axis)||[];
  for(const n of nodes){const active=items.some(x=>x.node===n);n.classList.toggle('is-axis-active',active);n.setAttribute('aria-pressed',String(active&&pinned===axis))}
  profiles.forEach(p=>p.classList.toggle('is-axis-muted',profile!==null&&p.dataset.profile!==String(profile)));
  buttons.forEach((b,i)=>{b.setAttribute('aria-pressed',String(pinned===axes[i]));b.dataset.active=String(axis===axes[i])});
  connectors.replaceChildren();
  if(items.length>1){
   const points=items.map(v=>v.x+','+v.y).join(' ');
   connectors.append(svgEl('polyline',{points,fill:'none',stroke:'#F4F2EC','stroke-width':'1.1','stroke-dasharray':'2 2',opacity:'.85'}));
  }
  status.replaceChildren();
  if(items.length){
   status.append(el('strong','',items[0].label));
   const row=el('div','hpa-compare-values');
   for(const v of items)row.append(el('span','',v.name+' · '+v.value));status.append(row);
  }else status.append(el('span','','Bir ekseni seçerek aynı ölçümü karşılaştır.'));
 }
 for(const axis of axes)for(const item of byAxis.get(axis)){
  const n=item.node;n.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=axis;paint()}});
  n.addEventListener('pointerleave',()=>{hover=null;paint()});
  n.addEventListener('focus',()=>{hover=axis;paint()});n.addEventListener('blur',()=>{hover=null;paint()});
  const select=()=>{pinned=pinned===axis?null:axis;hover=null;profile=null;paint()};
  n.addEventListener('click',e=>{e.stopPropagation();select()});
  n.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select()}else if(e.key==='Escape'){pinned=hover=profile=null;paint()}});
 }
 for(const l of legend){
  l.addEventListener('click',e=>{e.stopPropagation();profile=profile===l.dataset.profile?null:l.dataset.profile;pinned=hover=null;paint()});
  l.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();l.click()}});
 }
 svg.addEventListener('click',e=>{if(!e.target.closest('.hpa-radial-node,.hpa-radial-legend')){pinned=hover=profile=null;paint()}});
 paint();
}
const boot=()=>document.querySelectorAll('.hpa-radial-figure').forEach(mount);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
