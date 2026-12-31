import {countTo,ripple as pulseRipple,bindMagnet,reveal} from './hpa-motion-kit-r68.mjs';
const mode=document.body.dataset.t1,root=document.querySelector('[data-t1-stage]'),rm=matchMedia('(prefers-reduced-motion: reduce)');
const fmt=n=>Number(n).toLocaleString('tr-TR',{maximumFractionDigits:1}),out=document.querySelector('#t1-read'),rail=document.querySelector('#t1-rail'),chart=d3.select('#t1-chart');
const S=window.__AG_SCHEDULER__;
let data,team,player=0,metric=0,anim=null;
const labels={passes:'Pas denemesi',accurate:'İsabetli pas',progressive:'İsabetli ilerletici pas',on:'İsabetli şut',goals:'Gol',recoveries:'Top kazanımı',shots:'Şut',inaccurate:'İsabetsiz pas'};
function text(e,t){e.textContent=t}
function counter(el,n){countTo(el,n)}
function ripple(e){pulseRipple(root,e)}
function button(label,active,fn){const b=document.createElement('button');b.type='button';text(b,label);b.setAttribute('aria-pressed',String(active));b.addEventListener('click',e=>{const i=[...rail.children].indexOf(b),focused=document.activeElement===b;fn();if(focused)rail.children[i]?.focus({preventScroll:true});ripple(e)});rail.append(b)}
function teamButtons(){const el=document.querySelector('#t1-teams');data.teams.forEach(t=>{const b=document.createElement('button');b.type='button';text(b,t);b.setAttribute('aria-pressed',String(t===team));b.onclick=()=>{team=t;player=0;metric=0;card();teamButtonsUpdate()};el.append(b)})}
function teamButtonsUpdate(){document.querySelectorAll('#t1-teams button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===team)))}
function card(){
 const list=data.players[team],p=list[player],keys=['passes','accurate','progressive','on','goals','recoveries'].filter(k=>k in p.metrics);
 chart.attr('viewBox','0 0 360 285');chart.selectAll('*').remove();const g=chart.append('g').attr('transform','translate(180 139)');
 const n=keys.length,step=2*Math.PI/n,outer=105,inner=27,arc=d3.arc().padAngle(.035).cornerRadius(2);
 const radial=v=>Math.sqrt(inner*inner+Math.max(0,Math.min(1,v))*(outer*outer-inner*inner));
 for(const r of [inner,55,80,outer])g.append('circle').attr('r',r).attr('fill','none').attr('stroke','#344039').attr('stroke-width',.75);
 const sectors=g.selectAll('g').data(keys).join('g').attr('class','t1-sector').attr('tabindex',0).attr('role','button');
 sectors.each(function(k,i){
  const s=d3.select(this),a=i*step,b=(i+1)*step,max=Math.max(1,...list.map(q=>q.metrics[k]||0)),v=p.metrics[k]||0;
  s.attr('aria-label',labels[k]+' '+fmt(v)).on('pointerenter',e=>{if(e.pointerType==='mouse'){metric=i;readCard()}}).on('focus',()=>{metric=i;readCard()}).on('click',e=>{metric=i;readCard();ripple(e)}).on('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();metric=i;readCard()}});
  s.append('path').attr('d',arc({innerRadius:inner,outerRadius:outer,startAngle:a,endAngle:b})).attr('fill','#202a22');
  s.append('path').attr('class','t1-fill').attr('d',arc({innerRadius:inner,outerRadius:radial(v/max),startAngle:a,endAngle:b})).attr('fill',i===5?'#ff6b35':'#b4ff39');
  const ang=(a+b)/2-Math.PI/2;s.append('text').attr('x',Math.cos(ang)*124).attr('y',Math.sin(ang)*124+4).attr('text-anchor','middle').attr('class','t1-axis-number').text(String(i+1).padStart(2,'0'));
 });
 g.append('text').attr('text-anchor','middle').attr('y',4).attr('class','t1-center').text(p.shirt);
 function readCard(){const k=keys[metric],n=p.metrics[k]||0;set();out.replaceChildren();const a=document.createTextNode(p.name+' · '+labels[k]+' · '),v=document.createElement('span');out.append(a,v);counter(v,n)}
 function set(){sectors.classed('is-active',(_,i)=>i===metric)}
 readCard();
 const mr=document.querySelector('#t1-metrics');mr.replaceChildren();
 keys.forEach((k,i)=>{const b=document.createElement('button');b.type='button';b.textContent=labels[k];b.setAttribute('aria-pressed',String(i===metric));b.onclick=()=>{metric=i;readCard();mr.querySelectorAll('button').forEach((v,j)=>v.setAttribute('aria-pressed',String(i===j)))};mr.append(b)});
 rail.replaceChildren();
 list.forEach((q,i)=>button(q.name,i===player,()=>{player=i;metric=0;card()}));
 document.querySelector('#t1-name').textContent=p.name;
 if(!rm.matches&&window.gsap)gsap.fromTo(g.selectAll('.t1-fill').nodes(),{opacity:.2},{opacity:1,duration:.32,stagger:.025,clearProps:'opacity'});
}
function summary(){
 const compact=innerWidth<600;chart.attr('viewBox',compact?'0 0 360 300':'0 0 640 270');chart.selectAll('*').remove();rail.replaceChildren();
 const [a,b]=data.teams,A=data.summary[a],B=data.summary[b];
 const names=[a,b],colors=['#b4ff39','#ff6b35'];
 const goal=chart.append('g').attr('transform',compact?'translate(180 39)':'translate(320 49)');
 goal.append('text').attr('text-anchor','middle').attr('class','t1-score').text((A.goals??'–')+'  :  '+(B.goals??'–'));
 if(!rm.matches&&window.gsap){const v={a:0,b:0},s=goal.select('text');gsap.to(v,{a:A.goals||0,b:B.goals||0,duration:.48,ease:'power2.out',onUpdate:()=>s.text(Math.round(v.a)+'  :  '+Math.round(v.b))})}
 goal.append('text').attr('y',24).attr('text-anchor','middle').attr('class','t1-label').text('Gol kayıtları');
 goal.append('text').attr('x',compact?-92:-105).attr('y',43).attr('text-anchor','middle').attr('class','t1-team-a').text(a);
 goal.append('text').attr('x',compact?92:105).attr('y',43).attr('text-anchor','middle').attr('class','t1-team-b').text(b);
 const keys=['shots','on','passes','accurate','recoveries'].filter(k=>k in A&&k in B);
 const step=540/keys.length;
 keys.forEach((k,i)=>{
  const cx=compact?(i<3?60+120*i:115+130*(i-3)):50+step*(i+.5),cy=compact?(i<3?125:225):151,max=Math.max(1,A[k],B[k]);
  const g=chart.append('g').attr('transform','translate('+cx+' '+cy+')').attr('tabindex',0).attr('role','button').attr('aria-label',labels[k]+' '+a+' '+A[k]+' '+b+' '+B[k]);
  g.append('circle').attr('r',compact?24:33).attr('fill','#19211b').attr('stroke','#303c32');
  [A[k],B[k]].forEach((v,j)=>{const ang=d3.scaleLinear().domain([0,max]).range([0,Math.PI*.88])(v),start=j?Math.PI:0;
   const arc=d3.arc().innerRadius(24-j*5).outerRadius(27-j*5).startAngle(start).endAngle(start+ang);
   g.append('path').attr('d',arc()).attr('fill',colors[j]);
  });
  g.append('text').attr('y',4).attr('text-anchor','middle').attr('class','t1-axis-number').text(i+1);
  g.append('text').attr('y',compact?40:52).attr('text-anchor','middle').attr('class','t1-label').text(labels[k]);
  g.append('text').attr('y',compact?56:69).attr('text-anchor','middle').attr('class','t1-label').text(fmt(A[k])+' · '+fmt(B[k]));
  g.on('click',e=>{metric=i;show();ripple(e)}).on('pointerenter',e=>{if(e.pointerType==='mouse'){metric=i;show()}}).on('focus',()=>{metric=i;show()}).on('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();metric=i;show()}});
 });
 function show(){text(out,labels[keys[metric]]+' · '+a+' '+fmt(A[keys[metric]])+' · '+b+' '+fmt(B[keys[metric]]));rail.querySelectorAll('button').forEach((n,i)=>n.setAttribute('aria-pressed',String(i===metric)))}
 keys.forEach((k,i)=>button(labels[k],i===metric,()=>{metric=i;show()}));show();
 if(!rm.matches&&window.gsap)gsap.fromTo(chart.selectAll('path').nodes(),{opacity:0},{opacity:1,duration:.3,stagger:.035,clearProps:'opacity'});
}
async function start(){
 try{const r=await fetch('/assets/data/t1-r68.json');if(!r.ok)throw Error();data=await r.json()}catch{text(out,'Veri yüklenemedi.');return}
 team=data.teams.find(t=>t==='Galatasaray')||data.teams[0];
 if(mode==='oyuncu'){teamButtons();card()}else{document.querySelector('#t1-teams').hidden=true;document.querySelector('#t1-metrics').hidden=true;summary()}
 const area=document.querySelector('.t1-area');document.querySelectorAll('[data-aspect-choice]').forEach(b=>b.onclick=()=>{area.dataset.aspect=b.dataset.aspectChoice;document.querySelectorAll('[data-aspect-choice]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});
 const stats=document.querySelectorAll('[data-count]');stats.forEach(e=>counter(e,Number(e.dataset.count)));
 if(mode==='oyuncu')bindMagnet(rail);
 root.addEventListener('click',e=>{if(e.target.closest('svg'))ripple(e)});
}
start();
