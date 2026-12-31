/* HPAnalytic R67: observed two-variable comparisons; no inferred tracking. */
(()=>{'use strict';
const NS='http://www.w3.org/2000/svg',rm=matchMedia('(prefers-reduced-motion: reduce)');
const S=(tag,a={},t)=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(a))e.setAttribute(k,v);if(t!=null)e.textContent=t;return e};
const fmt=n=>Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2});
const scale=(domain,range)=>window.d3?.scaleLinear?d3.scaleLinear().domain(domain).range(range):v=>range[0]+(v-domain[0])/(domain[1]-domain[0])*(range[1]-range[0]);
function mount(root){
 let d;try{d=JSON.parse(root.querySelector('.r67-data').textContent)}catch{return}
 if(!d.players?.length||!d.metrics?.length)return;
 const svg=root.querySelector('svg'),rail=root.querySelector('.r67-ticker'),read=root.querySelector('.r67-read'),buttons=[];
 let selected=0,over=null,marks=[],lastWidth=0;
 const valid=d.players.filter(p=>p.values?.slice(0,d.metrics.length).every(Number.isFinite));
 if(!valid.length)return;
 const metric=(v,j)=>fmt(v)+(d.metrics[j].unit==='%'?'%':' '+d.metrics[j].unit);
 const description=p=>p.name+' · '+d.metrics.map((m,j)=>m.label+' '+metric(p.values[j],j)).join(' · ');
 function state(announce=false){
  const active=over??selected;
  marks.forEach((g,i)=>{g.classList.toggle('is-active',i===active);g.setAttribute('aria-pressed',String(i===selected))});
  buttons.forEach((b,i)=>{b.classList.toggle('is-active',i===active);b.setAttribute('aria-pressed',String(i===selected))});
  if(announce||read.textContent!==description(valid[active]))read.textContent=description(valid[active]);
 }
 function pick(i){selected=(i+valid.length)%valid.length;over=null;state(true)}
 function bind(e,i){
  e.addEventListener('pointerenter',ev=>{if(ev.pointerType==='mouse'){over=i;state()}});
  e.addEventListener('pointerleave',()=>{over=null;state()});
  e.addEventListener('focus',()=>{over=i;state()});
  e.addEventListener('blur',()=>{over=null;state()});
  e.addEventListener('click',()=>pick(i));
  e.addEventListener('keydown',ev=>{
   if(ev.key==='ArrowRight'||ev.key==='ArrowLeft'){ev.preventDefault();pick(i+(ev.key==='ArrowRight'?1:-1));buttons[selected].focus()}
   else if(e.namespaceURI===NS&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();pick(i)}
   else if(ev.key==='Escape'){over=null;state()}
  });
 }
 valid.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.textContent=p.name;b.dataset.shape=String(i%4);bind(b,i);rail.append(b);buttons.push(b)});
 function draw(){
  const w=Math.max(290,Math.min(680,Math.round(root.querySelector('.r67-plot').clientWidth||root.clientWidth-36)));
  if(w===lastWidth)return;lastWidth=w;svg.replaceChildren();marks=[];
  const one=d.metrics.length===1,h=one?Math.max(170,valid.length*36+62):Math.round(w*.65+72);
  svg.setAttribute('viewBox','0 0 '+w+' '+h);
  const l=one?Math.min(118,w*.36):48,r=w-22,top=30,bot=h-42;
  const domain=j=>{const vals=valid.map(p=>p.values[j]),lo=Math.min(...vals),hi=Math.max(...vals),pad=Math.max((hi-lo)*.18,hi*.045,.1);return [Math.max(0,lo-pad),Math.min(d.metrics[j].unit==='%'?100:Infinity,hi+pad)]};
  const xd=domain(0),x=scale(xd,[l,r]);
  const line=(x1,y1,x2,y2,cls)=>svg.append(S('line',{x1,y1,x2,y2,class:cls}));
  const label=(x,y,t,anchor='start',cls='r67-axis')=>svg.append(S('text',{x,y,'text-anchor':anchor,class:cls},t));
  for(let k=0;k<=4;k++){const v=xd[0]+(xd[1]-xd[0])*k/4,px=x(v);line(px,top,px,bot,'r67-grid');label(px,bot+17,fmt(v),'middle')}
  label(r,h-5,d.metrics[0].label+' '+d.metrics[0].unit,'end','r67-axis-title');
  let y;
  if(one){y=i=>top+12+i*(bot-top-24)/Math.max(1,valid.length-1);valid.forEach((p,i)=>{label(l-7,y(i)+4,p.name.length>17?p.name.slice(0,15)+'…':p.name,'end');line(l,y(i),r,y(i),'r67-grid')})}
  else{
   const yd=domain(1);y=scale(yd,[bot,top]);
   for(let k=0;k<=4;k++){const v=yd[0]+(yd[1]-yd[0])*k/4,py=y(v);line(l,py,r,py,'r67-grid');label(l-6,py+4,fmt(v),'end')}
   label(l,15,d.metrics[1].label+' '+d.metrics[1].unit,'start','r67-axis-title');
  }
  valid.forEach((p,i)=>{
   const cx=x(p.values[0]),cy=one?y(i):y(p.values[1]),g=S('g',{class:'r67-mark',tabindex:0,role:'button','aria-label':description(p)});
   g.append(S('circle',{cx,cy,r:17,fill:'transparent'}),S('circle',{cx,cy,r:10,class:'r67-halo'}));
   const shape=i%4,cls='r67-dot';
   if(shape===0)g.append(S('circle',{cx,cy,r:4.5,class:cls}));
   else if(shape===1)g.append(S('path',{d:'M'+cx+' '+(cy-6)+'l6 6 -6 6 -6 -6Z',class:cls}));
   else if(shape===2)g.append(S('rect',{x:cx-4.5,y:cy-4.5,width:9,height:9,rx:1,class:cls}));
   else g.append(S('path',{d:'M'+cx+' '+(cy-6)+'l6 11 -12 0Z',class:cls}));
   if(!one){const rightSide=cx>w*.63;g.append(S('text',{x:cx+(rightSide?-10:10),y:cy-12,'text-anchor':rightSide?'end':'start',class:'r67-tag'},p.name.split(' ').at(-1)))}
   bind(g,i);svg.append(g);marks.push(g);
  });state();
 }
 draw();
 if('ResizeObserver'in window){const ro=new ResizeObserver(draw);ro.observe(root)}
 else addEventListener('resize',draw,{passive:true});
 if(!rm.matches&&'IntersectionObserver'in window){
  const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){
   io.disconnect();if(rm.matches)return;
   if(window.gsap?.fromTo){gsap.fromTo(svg,{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)',duration:.38,clearProps:'clipPath',ease:'power2.out'});gsap.fromTo(svg.querySelectorAll('.r67-dot,.r67-halo'),{opacity:.25},{opacity:1,duration:.28,stagger:.025,clearProps:'opacity',ease:'power2.out'})}
  }},{threshold:.2});io.observe(root);
 }
 root.classList.add('r67-mounted');
}
function motion(){
 if(rm.matches||!('IntersectionObserver'in window))return;
 const els=[...document.querySelectorAll('article.prose figure, .r67-compare, main .premier-card, .home-feature, .home-hero')];
 const visible=new Set();let pending=false;
 const update=()=>{pending=false;const H=innerHeight||1;for(const e of visible){
  const b=e.getBoundingClientRect(),dist=Math.abs((b.top+b.bottom)/2-H/2),p=Math.min(1,Math.max(0,(dist-H*.2)/(H*.55)));
  e.style.setProperty('--r67-dim',String(1-.09*p));
 }};
 const queue=()=>{if(!pending){pending=true;const S=window.__AG_SCHEDULER__;if(S?.scheduleOnce)S.scheduleOnce('r67-reading-focus',update,{allowReducedMotion:true});else requestAnimationFrame(update)}};
 const io=new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting){visible.add(e.target);e.target.classList.add('r67-seen')}else{visible.delete(e.target);e.target.style.removeProperty('--r67-dim')}}queue()},{rootMargin:'12% 0px'});
 els.forEach(e=>{e.classList.add('r67-focus');io.observe(e)});
 const trigger=window.ScrollTrigger?.create?ScrollTrigger.create({start:'top top',end:'max',onUpdate:queue}):null;
 if(!trigger)addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});
 rm.addEventListener('change',()=>{if(rm.matches){io.disconnect();els.forEach(e=>{e.classList.remove('r67-focus','r67-seen');e.style.removeProperty('--r67-dim')});trigger?.kill();removeEventListener('scroll',queue);removeEventListener('resize',queue)}},{once:true});
}
function boot(){document.querySelectorAll('[data-r67-compare]').forEach(mount);motion()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
