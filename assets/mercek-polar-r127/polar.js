/* HPAnalytic polar role plots. Independent implementation; no shot coordinates are inferred. */
(function(){
'use strict';
const NS='http://www.w3.org/2000/svg',L='#B4FF39',O='#FF6B35',M='#8A8A93',D='#2A2A33';
const el=(t,c,s)=>{const n=document.createElement(t);if(c)n.className=c;if(s!=null)n.textContent=s;return n};
const sv=(t,a,p)=>{const n=document.createElementNS(NS,t);for(const [k,v] of Object.entries(a))n.setAttribute(k,String(v));if(p)p.append(n);return n};
const fmt=n=>n==null?'Veri yok':Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2});
const point=(a,r)=>[100+70*r*Math.cos(a),92+70*r*Math.sin(a)];
const val=(s,i,m)=>s.display?.[i]??(s.values[i]==null?'Veri yok':fmt(s.values[i])+' '+m.unit);
function sector(a,b){
 const p=point(a,1.22),q=point(b,1.22);
 return 'M100 92 L'+p.join(' ')+' A85.4 85.4 0 '+(b-a>Math.PI?1:0)+' 1 '+q.join(' ')+' Z';
}
function plot(frame,axes){
 const card=el('article','hp-polar-slide'),title=el('h4','hp-polar-title',frame.title);
 card.append(title);
 const body=el('div','hp-polar-body'),chart=el('div','hp-polar-chart');
 chart.tabIndex=0;chart.setAttribute('role','group');chart.setAttribute('aria-label','Polar ölçü grafiği. Yukarı ve aşağı oklarla ölçü seçin.');
 const g=sv('svg',{viewBox:'0 0 200 184','aria-hidden':'true'},chart);
 const read=el('p','hp-polar-read');read.setAttribute('aria-live','polite');
 const info=el('div','hp-polar-info'),legend=el('div','hp-polar-legend');
 frame.series.forEach((s,j)=>{const n=el('span','hp-polar-series',s.name+(s.scope?' · '+s.scope:'')+((s.scope&&/^\d+\s*dk/.test(s.scope)&&parseInt(s.scope,10)<180)?' · kısa örneklem':''));n.style.setProperty('--series',j?O:L);legend.append(n)});
 info.append(legend,read);body.append(chart,info);card.append(body);
 let selected=0;const hits=[],marks=[],labels=[];
 for(const r of [.25,.5,.75,1])sv('circle',{cx:100,cy:92,r:70*r,fill:'none',stroke:D,'stroke-width':.65,'stroke-dasharray':r===1?'none':'2 3'},g);
 const n=axes.length,step=2*Math.PI/n,start=-Math.PI/2;
 axes.forEach((m,i)=>{
  const a=start+i*step,p=point(a,1);sv('path',{d:'M100 92 L'+p.join(' '),stroke:D,'stroke-width':.8},g);
  const lp=point(a,1.2),lab=sv('text',{x:lp[0],y:lp[1]+3,'text-anchor':'middle',fill:M,'font-size':9,'font-family':'monospace'},g);
  lab.textContent=String(i+1).padStart(2,'0');labels.push(lab);
  frame.series.forEach((s,j)=>{
   if(s.values[i]==null||!Number.isFinite(s.values[i]))return;
   const q=Math.max(0,Math.min(1,s.values[i]/m.max)),p=point(a+(j-(frame.series.length-1)/2)*.075,q);
   const dot=sv('circle',{cx:p[0],cy:p[1],r:3.2,fill:j?O:L,stroke:'#0A0A0C','stroke-width':.9,class:'hp-polar-dot'},g);
   marks.push({dot,i});
  });
 });
 axes.forEach((m,i)=>{
  const a=start+i*step,hit=sv('path',{d:sector(a-step/2,a+step/2),fill:'transparent',class:'hp-polar-hit'},g);
  hit.addEventListener('click',()=>select(i));hit.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')select(i)});hits.push(hit);
 });
 function select(i){
  selected=(i+n)%n;
  labels.forEach((n,j)=>n.setAttribute('fill',j===selected?L:M));
  marks.forEach(({dot,i})=>{dot.setAttribute('r',i===selected?4.5:3.2);dot.setAttribute('opacity',i===selected?'1':'.78')});
  read.textContent=axes[selected].label+' · '+frame.series.map(s=>val(s,selected,axes[selected])).join(' / ');
 }
 chart.addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();e.stopPropagation();select(selected+(e.key==='ArrowDown'?1:-1))}});
 select(0);return card;
}
function mount(host,model){
 if(!model?.frames?.length||!model.axes?.every(a=>a.max>0))return;
 host.replaceChildren();host.classList.add('hp-polar');
 const header=el('div','hp-polar-head'),title=el('h3','hp-polar-heading',model.title);
 header.append(title);
 const rail=el('div','hp-polar-rail');rail.tabIndex=0;rail.setAttribute('role','region');rail.setAttribute('aria-label',model.title+' karşılaştırmaları');
 model.frames.forEach(f=>rail.append(plot(f,model.axes)));
 const foot=el('div','hp-polar-foot'),count=el('span','hp-polar-count');
 foot.append(count,el('span','',model.frames.length>1?'Yana kaydır ↔':'Ölçüye dokun'),el('span','hp-polar-credit','Graphic by Harsh Krishna · HPAnalytic uyarlaması'));
 const detail=el('details','hp-polar-method'),sum=el('summary','','Kapsam ve ölçüler');
 detail.append(sum,el('p','',model.scope.includes('SportsBase')?model.scope:'SportsBase · '+model.scope));
 model.axes.forEach((m,i)=>detail.append(el('p','',String(i+1).padStart(2,'0')+' · '+m.label+' · ölçek 0–'+fmt(m.max)+' '+m.unit)));
 host.append(header,rail,foot,detail);
 function update(){const n=Math.max(0,Math.min(model.frames.length-1,Math.round(rail.scrollLeft/(rail.clientWidth||1))));count.textContent=String(n+1).padStart(2,'0')+' / '+String(model.frames.length).padStart(2,'0')}
 let raf=0;rail.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;update()})},{passive:true});
 rail.addEventListener('keydown',e=>{if(e.target!==rail||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();rail.scrollBy({left:(e.key==='ArrowRight'?1:-1)*rail.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});
 update();
}
function heat(host,d){
 if(!d?.teams?.length||!d.cols||!d.rows)return;
 const rail=el('div','hp-heat-rail');rail.tabIndex=0;rail.setAttribute('role','region');rail.setAttribute('aria-label','Takım olay yoğunluğu haritaları');
 const max=Math.max(1,...d.teams.flatMap(t=>[...t.positive,...t.negative]));
 const ramp=[[27,27,33],[54,77,27],[111,168,41],[180,255,57],[216,255,133]],warm=[[27,27,33],[88,43,26],[172,70,35],[255,107,53],[255,176,140]];
 function color(v,negative){
  const a=negative?warm:ramp,q=Math.min(a.length-1,Math.max(0,v)*(a.length-1)),i=Math.min(a.length-2,Math.floor(q)),f=q-i;
  return 'rgb('+a[i].map((x,k)=>Math.round(x+(a[i+1][k]-x)*f)).join(',')+')';
 }
 for(const team of d.teams)for(const [key,label,negative] of [['positive','Pozitif aksiyon',false],['negative','Negatif aksiyon',true]]){
  const c=el('article','hp-heat-card');c.append(el('h4','',team.name+' · '+label));
  const g=sv('svg',{viewBox:'0 0 105 68',role:'img','aria-label':team.name+' '+label+' olay yoğunluğu'},c);
  const w=105/d.cols,h=68/d.rows,detail=el('p','hp-heat-spot','Hücreye dokun');detail.setAttribute('aria-live','polite');let chosen=0;
  team[key].forEach((v,i)=>{if(!v)return;let x=(i%d.cols)*w,y=Math.floor(i/d.cols)*h;
   const cell=sv('polygon',{points:[[(x+w/2),y+.25],[x+w-.25,y+h*.38],[x+w*.82,y+h-.25],[x+w*.18,y+h-.25],[x+.25,y+h*.38]].map(p=>p.join(',')).join(' '),fill:color(v/max,negative)},g); const show=()=>{chosen=i;detail.textContent='x '+fmt(x+w/2)+' m · y '+fmt(y+h/2)+' m · '+v+' etiket'};cell.addEventListener('click',show);cell.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')show()});
  });
  const lines=sv('g',{fill:'none',stroke:'#55565E','stroke-width':.23,'pointer-events':'none'},g);
  sv('rect',{x:.2,y:.2,width:104.6,height:67.6},lines);sv('path',{d:'M52.5 0V68'},lines);sv('circle',{cx:52.5,cy:34,r:9.15},lines);
  for(const x of [0,88.5])sv('rect',{x,y:13.84,width:16.5,height:40.32},lines);
  for(const x of [0,99.5])sv('rect',{x,y:24.84,width:5.5,height:18.32},lines);
  const legend=el('div','hp-heat-legend',negative?'0 → '+max+' · turuncu':'0 → '+max+' · lime');c.append(legend,detail);rail.append(c);
 }
 host.replaceChildren(el('h3','hp-polar-heading','Aksiyon ısı haritası'),rail,el('p','hp-polar-scope',d.match+' · '+d.date+' · SportsBase · ortak ölçek 0–'+max+' · aksiyon etiketleri örtüşebilir.'));
 rail.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();rail.scrollBy({left:(e.key==='ArrowRight'?1:-1)*rail.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});
}
function boot(){
 const targets=[...document.querySelectorAll('[data-hpa-polar]')];
 const run=n=>mount(n,globalThis.HPAPolarModels?.[n.dataset.hpaPolar]);
 if('IntersectionObserver'in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){run(e.target);io.unobserve(e.target)}}),{rootMargin:'240px'});targets.forEach(n=>io.observe(n))}else targets.forEach(run);
 for(const h of document.querySelectorAll('[data-hpa-heat]')){
  const load=()=>fetch('/assets/visual-scale-r118/topography.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(d=>heat(h,d)).catch(()=>{h.textContent='Isı haritası verisi yüklenemedi.'});
  if('IntersectionObserver'in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){load();io.unobserve(h)}}),{rootMargin:'240px'});io.observe(h)}else load();
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
