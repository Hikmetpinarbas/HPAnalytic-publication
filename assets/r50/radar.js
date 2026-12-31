/* R52: actual measured paired nodes, responsive CSS-pixel radar, compact metric ticker. */
(() => {
 const root=document.querySelector('.hpa-r50-radar#kislyak-gs-radar');if(!root)return;
 const d=JSON.parse(root.querySelector('.r50-data').textContent),svg=root.querySelector('svg'),ns='http://www.w3.org/2000/svg',menu=root.querySelector('.choice'),metrics=root.querySelector('.metric'),out=root.querySelector('.readout');
 let chosen=1,pin=0,hover=null,observed=[],size=0,c=0,radius=0,ro=null;
 const rm=matchMedia('(prefers-reduced-motion: reduce)');
 const N=(tag,attrs={},txt)=>{const el=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));if(txt!==undefined)el.textContent=txt;return el};
 const point=(i,v)=>[c+radius*v*Math.sin(i*Math.PI/3),c-radius*v*Math.cos(i*Math.PI/3)],xy=p=>p.join(','),fmt=n=>n===null?'Veri yok':n.toLocaleString('tr-TR',{maximumFractionDigits:2});
 const notes=[['İlerletici','isabet'],['Şuta giden','pas'],['Pas','isabeti'],['Pas arası'],['Top','kazanımı'],['Savunma','mücadelesi']];
 function scrollMetric(i){const a=metrics.getBoundingClientRect(),b=metrics.children[i]?.getBoundingClientRect();if(!b)return;if(b.left<a.left||b.right>a.right)metrics.scrollTo({left:metrics.scrollLeft+(b.left<a.left?b.left-a.left:b.right-a.right),behavior:rm.matches?'instant':'smooth'});}
 function read(){
  const i=hover??pin,p=d.players[chosen];out.replaceChildren();
  if(i===null){const q=document.createElement('div');q.textContent='Kislyak · '+d.players[0].minutes.toLocaleString('tr-TR')+' dk / '+p.name+' · '+p.minutes.toLocaleString('tr-TR')+' dk';out.append(q);return}
  const a=d.axes[i],head=document.createElement('div');head.className='r52-metric-name';head.textContent=a[0]+' · '+a[1];out.append(head);
  for(const [j,entry] of [[0,d.players[0]],[chosen,p]]){const q=document.createElement('div');q.className='r52-value'+(j===0?' is-candidate':'');const n=document.createElement('span'),v=document.createElement('strong');n.textContent=entry.name;v.textContent=fmt(entry.values[i])+(entry.values[i]===null?'':' '+a[1]);q.append(n,v);out.append(q)}
 }
 function paint(){
  const i=hover??pin;
  svg.querySelectorAll('[data-i]').forEach(n=>{const sel=+n.dataset.i===i;n.classList.toggle('hi',sel);if(n.classList.contains('hit'))n.setAttribute('aria-pressed',String(pin===+n.dataset.i))});
  metrics.querySelectorAll('button').forEach((n,j)=>{n.dataset.active=String(i===j);n.setAttribute('aria-pressed',String(pin===j));});read();
 }
 function choose(i){pin=pin===i?null:i;hover=null;paint();scrollMetric(i)}
 function bind(el,i){
  el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=i;paint()}});
  el.addEventListener('pointerleave',()=>{hover=null;paint()});el.addEventListener('focus',()=>{hover=i;paint()});el.addEventListener('blur',()=>{hover=null;paint()});
  el.addEventListener('click',e=>{e.stopPropagation();choose(i)});
  el.addEventListener('keydown',e=>{if(e.key==='Escape'){pin=hover=null;paint()}else if(el.namespaceURI===ns&&(e.key==='Enter'||e.key===' ')){e.preventDefault();choose(i)}});
 }
 function render(){
  size=Math.max(220,Math.min(420,Math.round(svg.parentElement.clientWidth||root.clientWidth||420)));c=size/2;radius=size*.29;
  svg.setAttribute('viewBox','0 0 '+size+' '+size);svg.style.maxWidth=size+'px';svg.replaceChildren();observed=[];
  for(const v of [.25,.5,.75,1])svg.append(N('polygon',{points:d.axes.map((_,i)=>xy(point(i,v))).join(' '),class:'ring'}));
  for(let i=0;i<6;i++){
   const [x,y]=point(i,1),[lx,ly]=point(i,1.30);svg.append(N('line',{x1:c,y1:c,x2:x,y2:y,class:'axis'}));
   const tx=N('text',{x:lx,y:ly-5,'text-anchor':'middle',class:'txt'});notes[i].forEach((s,j)=>tx.append(N('tspan',{x:lx,dy:j?11:0},s)));
   svg.append(tx,N('text',{x:lx,y:ly+23,'text-anchor':'middle',class:'max'},d.axes[i][2]+' '+d.axes[i][1]));
  }
  for(const j of [0,chosen]){
   const p=d.players[j],pts=p.values.map((v,i)=>v===null?null:point(i,v/d.axes[i][2])),cl=j===0?'k':'peer';
   if(pts.every(Boolean))svg.append(N('polygon',{points:pts.map(xy).join(' '),class:cl}));
   else for(let i=0;i<6;i++)if(pts[i]&&pts[(i+1)%6])svg.append(N('line',{x1:pts[i][0],y1:pts[i][1],x2:pts[(i+1)%6][0],y2:pts[(i+1)%6][1],class:cl}));
   pts.forEach((pt,i)=>{if(pt){observed.push({i,x:pt[0],y:pt[1]});svg.append(N('circle',{cx:pt[0],cy:pt[1],r:4.5,class:j===0?'kdot r52-node':'peerdot r52-node','data-i':i,'data-player':j}))}});
  }
  // Axis controls are keyboard accessible; actual paired measured nodes are pointer-selected by nearest measured location.
  for(let i=0;i<6;i++){const [x,y]=point(i,1.02),el=N('circle',{cx:x,cy:y,r:11,class:'hit',tabindex:0,role:'button','aria-label':d.axes[i][0],'data-i':i});bind(el,i);svg.append(el)}
  paint();
 }
 function nearest(e){
  const m=svg.getScreenCTM();if(!m)return null;const q=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());
  let chosen=null,min=22;for(const p of observed){const dist=Math.hypot(q.x-p.x,q.y-p.y);if(dist<=min){min=dist;chosen=p.i}}return chosen;
 }
 svg.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||e.target.classList.contains('hit'))return;const i=nearest(e);if(i!==hover){hover=i;paint()}});
 svg.addEventListener('pointerleave',()=>{hover=null;paint()});
 svg.addEventListener('click',e=>{if(e.target.classList.contains('hit'))return;const i=nearest(e);if(i!==null)choose(i);else{pin=hover=null;paint()}});
 menu.setAttribute('role','group');menu.setAttribute('aria-label','Kıyas oyuncusu');
 d.players.slice(1).forEach((p,j)=>{const b=document.createElement('button');b.type='button';b.textContent=p.name;b.setAttribute('aria-pressed',String(j+1===chosen));b.addEventListener('click',()=>{chosen=j+1;hover=null;menu.querySelectorAll('button').forEach((x,i)=>x.setAttribute('aria-pressed',String(i+1===chosen)));render();if(window.gsap&&!rm.matches)window.gsap.fromTo(svg,{opacity:.70},{opacity:1,duration:.2,overwrite:true})});menu.append(b)});
 metrics.setAttribute('role','group');metrics.setAttribute('aria-label','Grafikteki ölçüler');
 d.axes.forEach((a,i)=>{const b=document.createElement('button');b.type='button';b.textContent=a[0];b.setAttribute('aria-pressed','false');bind(b,i);metrics.append(b)});
 render();if('ResizeObserver' in window){ro=new ResizeObserver(()=>{const n=Math.max(220,Math.min(420,Math.round(svg.parentElement.clientWidth||root.clientWidth||420)));if(n!==size)render()});ro.observe(root);}
})();
