import {countTo,ripple as pulseRipple,shakeLocal,moveCamera,reveal,bootHud,bindTilt,ambient,lockLabel,drawAtmosphere} from './hpa-motion-kit-r68.mjs';
import {HPA_PALETTE,computeBlockMetrics} from './hpa-workshop-core-r68.mjs';
const root=document.querySelector('[data-hpa-spatial-scene]');
if(root)boot(root);
async function boot(root){
 const svg=d3.select('#sp-pitch'),stage=root,field=root.querySelector('.hpa-sp-field'),canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');
 const out=document.querySelector('#sp-read'),rail=document.querySelector('#sp-rail'),note=document.querySelector('#sp-note'),title=document.querySelector('#sp-title'),sub=document.querySelector('#sp-sub');
 const rm=matchMedia('(prefers-reduced-motion: reduce)'),S=window.__AG_SCHEDULER__,abort=new AbortController(),signal=abort.signal;
 const setText=(e,t)=>{if(e.textContent!==t)e.textContent=t};
 let data;try{const r=await fetch('/assets/data/spatial-r68.json');if(!r.ok)throw Error('data');data=await r.json()}catch{setText(out,'Saha verisi yüklenemedi.');return}
 const views={
  sut:['Şut Evreni','Şutların 5 metrelik alanlarda dağılımı.','Şut bölgeleri · turuncu: gol içeren bölge.'],
  pas:['Pas Ağı','Oyuncuların ortalama pas başlangıçları.','Bağlar konumsal yakınlığı gösterir; gerçekleşmiş pas bağlantısı değildir.'],
  alan:['Alan Dokusu','Pasların başladığı bölgeler ve koridorlar.','Nokta boyutu: pas sayısı · turuncu: ilerletici pas payı.']
 };
 let radial=false,focusPlayer=0;let view='sut',team=data.teams.find(t=>t==='Galatasaray')||data.teams[0],active=0,hover=null,pinned=false,paused=rm.matches,marks=[],buttons=[],rows=[],cam={x:0,y:0,w:105,h:68},cameraTween=null,zoomed=false,visible=true,tickAt=0,lastStep=0,paintAt=0,mouse={x:0,y:0},size={w:1,h:1,dpr:1};
 const full=()=>({x:0,y:0,w:105,h:68}),fmt=n=>Number(n).toLocaleString('tr-TR');
 const on=(e,n,f,opt={})=>e.addEventListener(n,f,{...opt,signal});
 const canvasResize=()=>{const r=stage.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.75);size={w:Math.max(1,r.width),h:Math.max(1,r.height),dpr};canvas.width=Math.round(size.w*dpr);canvas.height=Math.round(size.h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);stars(0)};
 function stars(t){drawAtmosphere(ctx,size,mouse,t,rm.matches||paused)}
 function applyCam(){svg.attr('viewBox',[cam.x,cam.y,cam.w,cam.h].join(' '))}
 function camera(to,duration=.65){cameraTween?.kill();cameraTween=moveCamera(cam,to,applyCam,{enabled:!paused,duration})}
 function resetCamera(){zoomed=false;document.querySelector('#sp-zoom').setAttribute('aria-pressed','false');document.querySelector('#sp-zoom').textContent='Yakınlaş';camera(full())}
 function pitch(){
  svg.selectAll('*').remove();
  const defs=svg.append('defs'),g=defs.append('linearGradient').attr('id','sp-grass').attr('x2','0').attr('y2','1');
  g.append('stop').attr('stop-color','#14151a');g.append('stop').attr('offset','1').attr('stop-color','#0f0f13');
  const base=svg.append('g').attr('aria-hidden','true');
  base.append('rect').attr('width',105).attr('height',68).attr('fill','url(#sp-grass)');
  base.selectAll('rect.stripe').data(d3.range(7)).join('rect').attr('x',i=>i*15).attr('width',15).attr('height',68).attr('fill',(i)=>i%2?'#0a0a0c':'#1b1b21').attr('opacity',i=>i%2?.09:.055);
  const l=base.append('g').attr('class','hpa-sp-lines');
  l.append('rect').attr('x',.2).attr('y',.2).attr('width',104.6).attr('height',67.6);
  l.append('path').attr('d','M52.5 0V68 M0 13.84H16.5V54.16H0 M105 13.84H88.5V54.16H105 M0 24.84H5.5V43.16H0 M105 24.84H99.5V43.16H105 M16.5 26.69 A9.15 9.15 0 0 1 16.5 41.31 M88.5 26.69 A9.15 9.15 0 0 0 88.5 41.31');
  l.append('circle').attr('cx',52.5).attr('cy',34).attr('r',9.15);
  for(const x of [11,52.5,94])l.append('circle').attr('cx',x).attr('cy',34).attr('r',.23).attr('fill','#f4f2ec');
  return svg.append('g').attr('class','sp-layer');
 }
 const fmtRow=(r)=>r.desc;
 function select(i,lock=false){
  if(!rows.length)return;active=(i+rows.length)%rows.length;if(lock)pinned=true;hover=null;paint();
 }
 function paint(){
  const i=hover??active;lockLabel(document.querySelector('#sp-lock'),pinned);marks.forEach((m,j)=>m.classed('is-active',j===i).attr('aria-pressed',String(j===active)));
  buttons.forEach((b,j)=>{b.setAttribute('aria-pressed',String(j===active));b.classList.toggle('is-preview',j===i)});
  if(rows[i])setText(out,fmtRow(rows[i]));root._edgePaint?.(i);
 }
 function bindMark(sel,i){
  sel.attr('tabindex',0).attr('role','button').attr('aria-label',rows[i].desc);
  sel.on('pointerenter',(e)=>{if(e.pointerType==='mouse'){hover=i;paint()}})
   .on('pointerleave',()=>{hover=null;paint()}).on('focus',()=>{hover=i;paint()}).on('blur',()=>{hover=null;paint()})
   .on('click',e=>{e.stopPropagation();select(i,true);ripple(e);if(rows[i]?.goal)shake()})
   .on('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(i,true)}else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();select(i+(e.key==='ArrowRight'?1:-1),true);buttons[active]?.focus()}else if(e.key==='Escape'){pinned=false;hover=null;paint()}});
 }
 function ripple(e){pulseRipple(field,e,!paused)}
 function shake(){shakeLocal(svg.node(),!paused)}
 function radialPitch(){
  svg.selectAll('*').remove();svg.append('rect').attr('width',105).attr('height',68).attr('rx',2).attr('fill','#14151a');
  const g=svg.append('g').attr('fill','none').attr('stroke','#8a8a93').attr('stroke-opacity',.35);
  for(const r of [6,12,18,24,30])g.append('circle').attr('cx',52.5).attr('cy',34).attr('r',r).attr('stroke-width',.15).attr('stroke-dasharray','1 1.4');
  g.append('path').attr('d','M18 34H87 M52.5 2V66').attr('stroke-width',.12);
  const labels=svg.append('g').attr('fill','#8a8a93').attr('font-size',1.8).attr('text-anchor','middle');
  labels.append('text').attr('x',52.5).attr('y',3).text('Sol');labels.append('text').attr('x',52.5).attr('y',67).text('Sağ');
  labels.append('text').attr('x',88).attr('y',33).text('İleri');labels.append('text').attr('x',17).attr('y',33).text('Geri');
  return svg.append('g').attr('class','sp-layer');
 }
 function render(){
  marks=[];buttons=[];rows=[];rail.replaceChildren();const layer=view==='pas'&&radial?radialPitch():pitch();
  const [name,desc,bound]=views[view];setText(document.querySelector('#sp-kicker'),'SPORTSBASE · '+name.toLocaleUpperCase('tr-TR'));setText(title,name);setText(sub,desc);setText(note,'SportsBase · '+bound);
  const focusBtn=document.querySelector('#sp-focus'),fieldBtn=document.querySelector('#sp-field-view');
  focusBtn.hidden=view!=='pas';fieldBtn.hidden=view!=='pas'||!radial;
  focusBtn.textContent=radial?'Seçili oyuncuyu merkeze al':'Oyuncu odağı';if(view==='pas'&&radial)setText(note,'SportsBase · Merkeze göre konum farkı; çizgiler gerçekleşmiş pas değildir.');
  document.querySelectorAll('[data-view]').forEach(a=>a.setAttribute('aria-current',String(a.dataset.view===view)));
  document.querySelectorAll('[data-team]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.team===team)));
  const teamShots=data.shots.filter(s=>s.team===team);
  if(view==='sut'){
   rows=teamShots.map(s=>({...s,goal:!!s.goals,label:(Math.floor(s.x/35)+1)+'. Bölge · '+s.x+'m / '+s.y+'m',desc:team+' · '+s.x+'m / '+s.y+'m · '+fmt(s.shots)+' şut · '+fmt(s.goals||0)+' gol · '+fmt(s.on||0)+' isabetli · '+fmt(s.off||0)+' dışarı · '+fmt(s.blocked||0)+' blok'}));
   const scale=d3.scaleSqrt().domain([1,Math.max(1,...rows.map(r=>r.shots))]).range([1.05,2.5]);
   const m=layer.selectAll('g').data(rows).join('g').attr('class',r=>'hpa-sp-mark'+(r.goal?' is-goal':'')).attr('transform',r=>'translate('+r.x+' '+r.y+')');
   m.each(function(r,i){const g=d3.select(this);g.append('circle').attr('r',3.2).attr('fill','transparent');g.append('circle').attr('class','halo').attr('r',scale(r.shots)+.75);g.append('circle').attr('class','dot').attr('r',scale(r.shots));bindMark(g,i);marks.push(g)});
  }else if(view==='pas'){
   const ns=data.nodes[team],origin=ns[focusPlayer]||ns[0];
   const maxDist=Math.max(1,...ns.map(n=>Math.hypot(n.x-origin.x,n.y-origin.y))),factor=27/maxDist;
   const pos=(n)=>radial?[52.5+(n.x-origin.x)*factor,34+(n.y-origin.y)*factor]:[n.x,n.y];
   const es=radial?ns.map((_,i)=>[focusPlayer,i]).filter(e=>e[0]!==e[1]):data.edges[team];
   const hull=radial?null:computeBlockMetrics(ns,[],Object.fromEntries(ns.map(n=>[n.name,n]))).hull;
   if(hull)layer.append('path').attr('d','M'+hull.map(p=>p.join(',')).join('L')+'Z').attr('fill','#f4f2ec').attr('fill-opacity',.035).attr('stroke','#b4ff39').attr('stroke-opacity',.55).attr('stroke-width',.2);
   const lines=layer.append('g').selectAll('line').data(es).join('line').attr('class','hpa-sp-edge').attr('x1',e=>pos(ns[e[0]])[0]).attr('y1',e=>pos(ns[e[0]])[1]).attr('x2',e=>pos(ns[e[1]])[0]).attr('y2',e=>pos(ns[e[1]])[1]);
   rows=ns.map((n,i)=>({...n,label:n.name,desc:n.name+' · '+fmt(n.n)+' pas denemesi · '+fmt(n.accurate)+' isabetli · '+es.filter(e=>e.includes(i)).length+' yakın komşu'}));
   const m=layer.append('g').selectAll('g').data(rows).join('g').attr('class','hpa-sp-node').attr('transform',r=>'translate('+pos(r)[0]+' '+pos(r)[1]+')');
   m.each(function(r,i){const g=d3.select(this);g.append('circle').attr('r',3.3).attr('fill','transparent');g.append('circle').attr('class','halo').attr('r',2.5);g.append('circle').attr('class','core').attr('r',1.85);g.append('text').attr('y',.55).text(r.shirt);bindMark(g,i);marks.push(g)});
   const originalPaint=paint;root._edgePaint=i=>lines.classed('is-active',e=>e.includes(i));
  }else{
   rows=Array.from({length:15},(_,i)=>{const z=Math.floor(i/5),c=i%5,v=data.zones.find(x=>x.team===team&&x.zone===z&&x.corridor===c)||{passes:0,accurate:0};
    const corridor=['Sol çizgi','Sol iç koridor','Merkez','Sağ iç koridor','Sağ çizgi'][c];return {zone:z,corridor:c,label:(z+1)+'. Bölge · '+corridor,desc:(z+1)+'. Bölge · '+corridor+' · '+fmt(v.passes||0)+' pas · '+fmt(v.accurate||0)+' isabetli · '+fmt(v.progressive||0)+' ilerletici',n:v.passes||0}});
   const density=data.density.filter(x=>x.team===team),radius=d3.scaleSqrt().domain([0,Math.max(1,...density.map(x=>x.passes))]).range([.15,1.85]),color=d3.scaleLinear().domain([0,.5,1]).range(['#8a8a93','#b4ff39','#ff6b35']).clamp(true);
   layer.append('g').attr('aria-hidden','true').selectAll('circle').data(density).join('circle').attr('class','sp-density-dot')
    .attr('cx',d=>d.x).attr('cy',d=>d.y).attr('r',d=>radius(d.passes)).attr('fill',d=>color((d.progressive||0)/Math.max(1,d.passes)));
   const m=layer.append('g').selectAll('rect').data(rows).join('rect').attr('class','hpa-sp-zone').attr('x',r=>r.zone*35).attr('y',r=>r.corridor*68/5).attr('width',35).attr('height',68/5).attr('fill','transparent');
   m.each(function(r,i){const g=d3.select(this);bindMark(g,i);marks.push(g)});
  }
  active=view==='pas'&&radial?focusPlayer:0;hover=null;pinned=false;root._edgePaint?.(active);
  rows.forEach((r,i)=>{const b=document.createElement('button');b.type='button';b.textContent=r.label||(view==='sut'?fmt(r.shots)+' şut · '+(r.x<70?'2.':'3.')+' Bölge':'Seçim '+(i+1));b.setAttribute('aria-pressed','false');
   on(b,'click',()=>{select(i,true);root._edgePaint?.(i)});on(b,'pointerenter',e=>{if(e.pointerType==='mouse'){hover=i;paint();root._edgePaint?.(i)}});on(b,'pointerleave',()=>{hover=null;paint();root._edgePaint?.(active)});rail.append(b);buttons.push(b)});
  paint();root._edgePaint?.(active);
  const count=view==='sut'?teamShots.reduce((a,b)=>a+b.shots,0):view==='pas'?data.nodes[team].reduce((a,b)=>a+b.n,0):rows.reduce((a,b)=>a+b.n,0);
  const value=document.querySelector('#sp-count');value.dataset.value=String(count);value.textContent=fmt(count);
  setText(document.querySelector('#sp-count-label'),view==='sut'?'ŞUT':view==='pas'?'PAS · 11 OYUNCU':'PAS');
  countTo(value,count,{enabled:!paused})
  reveal(layer.node().children,{enabled:!paused})
 }
 const teamBar=document.querySelector('#sp-teams');
 data.teams.forEach(t=>{const b=document.createElement('button');b.type='button';b.textContent=t;on(b,'click',()=>{team=t;resetCamera();render()});teamBar.append(b)});
 function setView(v){if(!views[v])v='sut';view=v;radial=false;focusPlayer=0;root._edgePaint=null;resetCamera();render()}
 const hash=()=>setView(location.hash.slice(1)||document.body.dataset.initialView||'sut');on(window,'hashchange',hash);hash();
 on(document.querySelector('#sp-focus'),'click',()=>{radial=true;focusPlayer=active;root._edgePaint=null;resetCamera();render()});
 on(document.querySelector('#sp-field-view'),'click',()=>{radial=false;root._edgePaint=null;resetCamera();render()});
 on(document.querySelector('#sp-zoom'),'click',e=>{
  if(zoomed){resetCamera();return}
  zoomed=true;e.currentTarget.setAttribute('aria-pressed','true');e.currentTarget.textContent='Uzaklaş';
  camera({x:35,y:11.333,w:70,h:45.333});
 });
 on(document.querySelector('#sp-replay'),'click',()=>{
  pinned=false;lastStep=0;resetCamera();
  const marksEl=marks.map(m=>m.node());if(!rm.matches&&window.gsap){camera({x:35,y:11.333,w:70,h:45.333},.45);
   gsap.fromTo(marksEl,{opacity:0},{opacity:1,duration:.25,stagger:.035,delay:.15,clearProps:'opacity',onComplete:()=>{if(view==='sut'&&rows.some(r=>r.goal))shake();camera(full(),.55)}})}
  else paint();
 });
 const pause=document.querySelector('#sp-pause');
 function pauseUI(){pause.setAttribute('aria-pressed',String(paused));pause.textContent=paused?'Hareketi aç':'Hareketi durdur';stage.classList.toggle('is-paused',paused)}
 on(pause,'click',()=>{paused=!paused;pauseUI();if(paused){root._detach?.();cameraTween?.progress(1);window.gsap?.killTweensOf?.(svg.node());stars(0)}else root._attach?.()});pauseUI();
 document.querySelectorAll('[data-ratio]').forEach(b=>{if(b.tagName!=='BUTTON')return;on(b,'click',()=>{
  const frameEl=document.querySelector('.hpa-sp-frame');frameEl.dataset.ratio=b.dataset.ratio;frameEl.dataset.aspect=({tv:'16:9',square:'1:1',story:'9:16'})[b.dataset.ratio];
  document.querySelectorAll('button[data-ratio]').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));canvasResize();
 })});
 const tilt=bindTilt(field,{enabled:()=>!paused&&!rm.matches,onPointer:(x,y)=>{mouse={x,y}},signal});
 on(field,'pointerleave',()=>{hover=null;paint()});
 const ro=new ResizeObserver(canvasResize);ro.observe(stage);canvasResize();
 function frame(now){
  if(!visible||paused||rm.matches)return true;
  if(now-paintAt<33)return true;paintAt=now;stars(now/1000);
  if(!pinned&&hover===null&&rows.length&&now-tickAt>4500){tickAt=now;active=(active+1)%rows.length;paint();root._edgePaint?.(active)}
  return true;
 }
 bootHud(root.querySelector('.hpa-sp-stage-head'),root.querySelector('.hpa-sp-telemetry'),!paused);
 const io=new IntersectionObserver(es=>{visible=es[0].isIntersecting},{threshold:0});io.observe(stage);
 let unregister=null;const attach=()=>{if(!unregister&&!paused&&!rm.matches)unregister=ambient(S,'hpa-spatial-r68',stage,frame)};const detach=()=>{unregister?.();unregister=null};root._attach=attach;root._detach=detach;attach();
 if(window.ScrollTrigger?.create&&!rm.matches)ScrollTrigger.create({trigger:stage,start:'top 95%',once:true,onEnter:()=>{if(window.gsap&&!paused)gsap.fromTo(root.querySelector('.hpa-sp-stage-head'),{opacity:.75,y:5},{opacity:1,y:0,duration:.3,clearProps:'opacity,transform'})}});
 function motionChange(){if(rm.matches){paused=true;root._detach?.();cameraTween?.progress(1);tilt.reset();stars(0)}pauseUI()}
 rm.addEventListener('change',motionChange,{signal});
 on(document,'visibilitychange',()=>stage.classList.toggle('is-hidden',document.hidden));
 on(window,'pagehide',e=>{if(e.persisted)return;detach();io.disconnect();ro.disconnect();abort.abort();cameraTween?.kill();tilt.destroy()});
 if(!S||rm.matches)stars(0);
}
