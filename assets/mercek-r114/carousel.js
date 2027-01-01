/* Mercek: one editorial carousel per article. Each card has its own scale and scope. */
(function(root){
'use strict';
const L='#B4FF39',O='#FF6B35',W='#F4F2EC',M='#8A8A93',D='#2A2A33',NS='http://www.w3.org/2000/svg';
const rm=matchMedia('(prefers-reduced-motion: reduce)'),fmt=n=>n==null?'Veri yok':Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2});
const el=(tag,cl,p,text)=>{let n=document.createElement(tag);n.className=cl||'';if(text!=null)n.textContent=text;if(p)p.append(n);return n};
function mount(host,cards){
 if(!root.d3||!cards?.length)return;
 host.replaceChildren();
 const head=el('div','mr-card-head',host),title=el('h3','mr-card-title',head),scope=el('p','mr-scope',head);
 const stage=el('div','mr-stage',host);stage.tabIndex=0;stage.setAttribute('aria-label','Dairesel grafik. Yatay kaydırarak sonraki grafiğe geçin.');
 const gl=el('canvas','mr-gl',stage);gl.setAttribute('aria-hidden','true');
 const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 400 350');svg.setAttribute('role','group');stage.append(svg);
 const peers=el('div','mr-peers',host),legend=el('div','mr-legend',host),read=el('p','mr-read',host);read.setAttribute('aria-live','polite');
 const details=el('details','mr-keys',host);el('summary','',details,'Ölçü anahtarı');const keys=el('div','mr-key-list',details);
 const nav=el('div','mr-nav',host),prev=el('button','mr-prev',nav,'‹'),position=el('span','mr-position',nav),next=el('button','mr-next',nav,'›');
 prev.type=next.type='button';prev.setAttribute('aria-label','Önceki grafik');next.setAttribute('aria-label','Sonraki grafik');
 const progress=el('div','mr-progress',host);progress.setAttribute('aria-hidden','true');const bar=el('i','',progress);
 let index=0,peer=1,selected=0,tween=null,visible=true,seen=false,gesture=null,swiped=false;
 const d3=root.d3;
 const val=(p,j,m)=>p.display?.[j]??(p.values[j]==null?'Veri yok':fmt(p.values[j])+m.unit);
 function text(g,x,y,s,size=12,col=W,anchor='middle'){
  g.append('text').attr('x',x).attr('y',y).attr('fill',col).attr('font-size',size).attr('font-family','system-ui,sans-serif').attr('text-anchor',anchor).text(s)
 }
 function choice(j){selected=j;updateRead();draw(1);updateKeys()}
 function updateKeys(){
  [...keys.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===selected)))
 }
 function updateRead(){
  const c=cards[index],m=c.metrics[selected],p=c.players[0],v=c.players[peer];
  if(c.kind==='parts'){const z=c.players[selected];read.textContent=z.name+' · '+fmt(z.values[0])+' dk';return}
  if(!m)return;
  if(c.kind==='percentile'){read.textContent=m.label+' · '+val(p,selected,m)+' · yüzdelik '+fmt(p.values[selected]);return}
  read.textContent=m.label+' · '+p.name+' '+val(p,selected,m)+(v?' / '+v.name+' '+val(v,selected,m):'')
 }
 function draw(q){
  const c=cards[index],g=d3.select(svg);g.selectAll('*').remove();
  const group=g.append('g').attr('transform','translate(200,169)');
  const hit=(n,j,label)=>n.attr('tabindex',0).attr('role','button').attr('aria-label',label).style('cursor','pointer')
   .on('click',()=>choice(j)).on('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choice(j)}});
  const arc=d3.arc().cornerRadius(1.2);
  const path=(a,b,r0,r1,col,op=1)=>group.append('path').attr('d',arc({startAngle:a,endAngle:b,innerRadius:r0,outerRadius:Math.max(r0+.001,r1)})).attr('fill',col).attr('opacity',op);
  if(c.kind==='parts'){
   const total=c.players.reduce((a,p)=>a+p.values[0],0);
   const pie=d3.pie().sort(null).value(p=>p.values[0])(c.players);
   pie.forEach((v,j)=>{path(v.startAngle+.015,v.endAngle-.015,76,119,D);const n=path(v.startAngle+.015,v.startAngle+(v.endAngle-v.startAngle)*q-.015,76,119,j?O:L,selected===j?1:.75);hit(n,j,v.data.name)});
   text(group,0,-1,fmt(total),25);text(group,0,19,'dakika',12,M);return
  }
  const p=c.players[0],v=c.players[peer],n=c.metrics.length;
  if(c.kind==='pizza'||c.kind==='percentile'){
   const r0=24,R=125,step=2*Math.PI/n,rad=(x,m)=>Math.sqrt(r0*r0+(R*R-r0*r0)*Math.max(0,Math.min(1,(x??0)/m.max))*q);
   for(const f of [.25,.5,.75,1])group.append('circle').attr('r',Math.sqrt(r0*r0+(R*R-r0*r0)*f)).attr('fill','none').attr('stroke',D).attr('stroke-width',.8);
   c.metrics.forEach((m,j)=>{
    const a=j*step+.02,b=(j+1)*step-.02,mid=(a+b)/2;
    path(a,b,r0,R,'#14151A');
    if(v&&peer>0){
     if(p.values[j]!=null)path(a,mid-.008,r0,rad(p.values[j],m),L,.62);
     if(v.values[j]!=null)path(mid+.008,b,r0,rad(v.values[j],m),O,.62)
    }else if(p.values[j]!=null)path(a,b,r0,rad(p.values[j],m),L,.62);
    const n0=path(a,b,r0,R,'transparent');hit(n0,j,m.label);
    if(j===selected)path(a,b,R+1,R+2,W,.9);
    const x=144*Math.sin(mid),y=-144*Math.cos(mid);text(group,x,y+4,String(j+1).padStart(2,'0'),11,M)
   });text(group,0,4,v&&peer>0?'×':c.kind==='percentile'?'%':'HPA',13,W)
  }else{
   const outer=116,step=n>1?27:0;
   c.metrics.forEach((m,j)=>{
    const r=outer-j*step,ri=r-5,ro=r+5,frac=x=>Math.max(0,Math.min(1,(x??0)/m.max))*q;
    path(0,Math.PI*2-.001,ri,ro,D);
    if(v&&peer>0){
     if(p.values[j]!=null)path(Math.PI,Math.PI+Math.PI*frac(p.values[j])-.01,ri,ro,L);
     if(v.values[j]!=null)path(.01,Math.PI*frac(v.values[j]),ri,ro,O)
    }else if(p.values[j]!=null)path(0,Math.PI*2*frac(p.values[j])-.001,ri,ro,j?O:L);
    const target=group.append('circle').attr('r',r).attr('fill','none').attr('stroke','transparent').attr('stroke-width',20).style('pointer-events','stroke');hit(target,j,m.label);
    if(j===selected)group.append('circle').attr('r',ro+2).attr('fill','none').attr('stroke',W).attr('stroke-width',.8).attr('pointer-events','none')
   });text(group,0,-2,v&&peer>0?'×':'HPA',18,W);text(group,0,18,'ortak ölçek',10,M)
  }
 }
 function paint(){
  // Decorative low-intensity light, not an additional metric.
  if(!root.HPAWebGL)return;
  const c=cards[index],p=c.players[0],v=c.players[peer],tex=[];
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
   const dx=(x-31.5)/32,dy=(y-31.5)/32,r=Math.hypot(dx,dy),a=Math.max(0,1-Math.abs(r-.55)*3)*.45;
   tex.push(dx>0&&v&&peer>0?[255*a,107*a,53*a].map(Math.round):[180*a,255*a,57*a].map(Math.round))
  }
  gl.hidden=!root.HPAWebGL.paint(gl,tex,64,64,.15)
 }
 function renderNav(){
  peers.replaceChildren();legend.replaceChildren();keys.replaceChildren();
  const c=cards[index];
  if(c.kind!=='parts'&&c.players.length>1){
   el('span','mr-base',peers,c.players[0].name);
   for(let j=1;j<c.players.length;j++){
    const b=el('button','mr-peer',peers,c.players[j].name);b.type='button';b.setAttribute('aria-pressed',String(j===peer));
    b.addEventListener('click',()=>{peer=j;selected=0;render(false);animate()})
   }
  }
  const chip=(s,col)=>{const a=el('span','',legend,s);a.style.borderLeft='3px solid '+col};
  if(c.kind==='parts'){c.players.forEach((p,j)=>chip(p.name,j?O:L))}
  else if(c.players.length>1){chip(c.players[0].name,L);chip(c.players[peer].name,O)}
  else chip(c.kind==='percentile'?'Yüzdelik · 0–100':'Ölçeğe göre değer',L);
  const labels=c.kind==='parts'?c.players.map(p=>p.name):c.metrics.map(m=>m.label);
  labels.forEach((l,j)=>{const b=el('button','',keys,String(j+1).padStart(2,'0')+' · '+l);b.type='button';b.setAttribute('aria-pressed',String(j===selected));b.onclick=()=>choice(j)});
 }
 function render(navToo=true){
  const c=cards[index];title.textContent=c.title;scope.textContent=c.scope;
  if(navToo)renderNav();else{
   [...peers.querySelectorAll('button')].forEach((b,j)=>b.setAttribute('aria-pressed',String(j+1===peer)));
   legend.replaceChildren();const chip=(s,col)=>{const a=el('span','',legend,s);a.style.borderLeft='3px solid '+col};
   chip(c.players[0].name,L);if(c.players[peer])chip(c.players[peer].name,O);updateKeys()
  }
  position.textContent=String(index+1).padStart(2,'0')+' / '+String(cards.length).padStart(2,'0');
  prev.disabled=index===0;next.disabled=index===cards.length-1;bar.style.width=(100*(index+1)/cards.length)+'%';
  updateRead();draw(1);paint()
 }
 function animate(){
  tween?.kill();if(rm.matches||!root.gsap||!visible)return;
  const state={v:0};draw(0);tween=gsap.to(state,{v:1,duration:.55,ease:'power2.out',onUpdate:()=>draw(state.v)})
 }
 function go(i){i=Math.max(0,Math.min(cards.length-1,i));if(i===index)return;index=i;peer=cards[i].players.length>1?1:0;selected=0;render();animate()}
 peer=cards[0].players.length>1?1:0;
 prev.onclick=()=>go(index-1);next.onclick=()=>go(index+1);
 stage.addEventListener('pointerdown',e=>{if(e.button===0)gesture={id:e.pointerId,x:e.clientX,y:e.clientY}});
 stage.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;
  if(Math.abs(dx)>35&&Math.abs(dx)>1.3*Math.abs(dy)){swiped=true;go(index+(dx<0?1:-1));setTimeout(()=>swiped=false,220)}});
 stage.addEventListener('pointercancel',()=>gesture=null);
 stage.addEventListener('click',e=>{if(swiped){e.stopImmediatePropagation();swiped=false}},true);
 stage.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(index+(e.key==='ArrowRight'?1:-1))}});
 const io=typeof IntersectionObserver==='function'?new IntersectionObserver(es=>es.forEach(e=>{
  visible=e.isIntersecting;if(visible&&!seen){seen=true;animate();io.unobserve(host)}
 }),{threshold:.12}):null;
 render();if(io&&!rm.matches)io.observe(host);
}
root.HPAMercekCarousel={mount};
})(globalThis);
