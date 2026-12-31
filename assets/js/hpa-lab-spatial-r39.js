/* Observed zone actions, not tracking or physical pitch control. */
(() => {
'use strict';
const svg=document.querySelector('#lab-pitch'), status=document.querySelector('#lab-status'),
 detail=document.querySelector('#lab-detail'), match=document.querySelector('#lab-match');
const ns='http://www.w3.org/2000/svg', xs=[0,35,70,105], ys=[0,13.84,24.84,43.16,54.16,68];
const thirds=['1. Bölge','2. Bölge','3. Bölge'];
const channels=['Sol kanat','Sol iç koridor','Merkez','Sağ iç koridor','Sağ kanat'];
const SHA='12133deb92d14dce5a73c289270d95d1e7b4f2fcfc4d7333b52ada88b6deea5f';
const buttons=[...document.querySelectorAll('[data-metric]')];
let data=null, selected=7, pinned=7, metric='pass', shapes=[];
const fine=matchMedia('(hover:hover) and (pointer:fine)');
const el=(tag,attrs={})=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n};
const html=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
const title=i=>thirds[Math.floor(i/5)]+' · '+channels[i%5];
const count=t=>metric==='pass'?t.pass_ok+t.pass_fail:metric==='duel'?t.duel_ok+t.duel_fail:t.gain+t.loss;
function valid(d){
 const n=v=>Number.isSafeInteger(v)&&v>=0;
 return d?.schema==='hpa.zone.observed.v1'&&d.source_sha256===SHA&&typeof d.match==='string'&&
 Array.isArray(d.zones)&&d.zones.length===15&&d.zones.every((z,i)=>z.id===i&&Number.isFinite(z.area_m2)&&z.area_m2>0&&Array.isArray(z.teams)&&z.teams.length===2&&z.teams.every(t=>typeof t.name==='string'&&['pass_ok','pass_fail','duel_ok','duel_fail','gain','loss'].every(k=>n(t[k]))));
}
function field(){
 const line=el('g',{class:'lab-field','aria-hidden':'true'});
 const rect=(x,y,width,height)=>line.append(el('rect',{x,y,width,height}));
 rect(0,0,105,68);rect(0,13.84,16.5,40.32);rect(88.5,13.84,16.5,40.32);
 rect(0,24.84,5.5,18.32);rect(99.5,24.84,5.5,18.32);
 line.append(el('path',{d:'M52.5 0V68'}),el('circle',{cx:52.5,cy:34,r:9.15}));
 svg.append(line);
}
function select(i,focus=false){
 selected=i;
 shapes.forEach((g,j)=>g.setAttribute('aria-pressed',String(i===j)));
 if(focus)shapes[i]?.focus();
 const head=html('h3','',title(i)), teams=html('div','lab-teams','');
 data.zones[i].teams.forEach(t=>{
  const card=html('article','lab-team','');
  card.append(html('h3','',t.name));
  if(metric==='pass')card.append(html('strong','',t.pass_ok+' / '+(t.pass_ok+t.pass_fail)),html('p','','İsabetli / toplam pas'));
  else if(metric==='duel')card.append(html('strong','',t.duel_ok+' / '+(t.duel_ok+t.duel_fail)),html('p','','Kazanılan / toplam mücadele'));
  else card.append(html('strong','',(t.gain-t.loss>0?'+':'')+(t.gain-t.loss)),html('p','','Net kazanım · '+t.gain+' kazanım / '+t.loss+' kayıp'));
  teams.append(card);
 });
 detail.replaceChildren(head,teams);detail.hidden=false;
 status.textContent=title(i)+' · '+data.zones[i].area_m2.toLocaleString('tr-TR')+' m²';
}
function paint(){
 const max=Math.max(0.000001,...data.zones.map(z=>z.teams.reduce((s,t)=>s+count(t),0)/z.area_m2));
 shapes.forEach((g,i)=>{
  const [a,b]=data.zones[i].teams, av=count(a),bv=count(b),total=av+bv;
  const fill=total===0||av===bv?'#8A8A93':av>bv?'#B4FF39':'#FF6B35';
  const r=g.querySelector('rect');r.setAttribute('fill',fill);
  r.setAttribute('fill-opacity',total===0?'.12':String(.10+.48*(total/data.zones[i].area_m2)/max));
  g.setAttribute('aria-label',title(i)+': '+a.name+' '+av+', '+b.name+' '+bv);
 });
 buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.metric===metric)));
 select(selected);
}
function pin(i,focus=false){
 pinned=i;select(i,focus);
 svg.dispatchEvent?.(new CustomEvent('hpa:zone-pin',{detail:{index:i},bubbles:true}));
}
function draw(){
 svg.replaceChildren();shapes=[];
 for(let i=0;i<15;i++){
  const x=Math.floor(i/5),y=i%5;
  const g=el('g',{class:'lab-zone',role:'button',tabindex:0,'aria-pressed':'false'});
  g.append(el('rect',{x:xs[x],y:ys[y],width:xs[x+1]-xs[x],height:ys[y+1]-ys[y]}));
  g.addEventListener('click',()=>pin(i));
  g.addEventListener('pointerenter',e=>{if(fine.matches&&e.pointerType!=='touch'&&!svg.hasAttribute?.('data-zoomed'))select(i)});
  g.addEventListener('pointerleave',e=>{if(fine.matches&&e.pointerType!=='touch'&&!svg.hasAttribute?.('data-zoomed'))select(pinned)});
  g.addEventListener('keydown',e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();pin(i);return}
   const dx={ArrowLeft:-5,ArrowRight:5,ArrowUp:-1,ArrowDown:1}[e.key];
   if(dx===undefined)return;
   e.preventDefault();
   const ni=i+dx;
   if(ni>=0&&ni<15&&(!(dx===1||dx===-1)||Math.floor(ni/5)===Math.floor(i/5))){pin(ni,true)}
  });
  svg.append(g);shapes.push(g);
 }
 field();paint();
}
buttons.forEach(b=>b.addEventListener('click',()=>{if(!data||metric===b.dataset.metric)return;metric=b.dataset.metric;paint();svg.parentElement.dispatchEvent(new CustomEvent('hpa:chart-slide',{bubbles:true}))}));
fetch('/graphics/zone-match-aggregate.json',{credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{
 if(!valid(d))throw Error();data=d;match.textContent=d.match;
 document.querySelector('#lab-credit').textContent='Veri: '+d.source;
 const legend=document.querySelector('.lab-legend');
 legend.children[0].textContent='● '+d.zones[0].teams[0].name;
 legend.children[1].textContent='● '+d.zones[0].teams[1].name;
 draw();svg.dataset.zonesReady='true';svg.dispatchEvent?.(new CustomEvent('hpa:zones-ready',{bubbles:true}));
}).catch(()=>{status.textContent='Alan verisi doğrulanamadı.';buttons.forEach(b=>b.disabled=true)});
})();
