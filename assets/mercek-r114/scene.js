/* Mercek: three independent fixed-pitch views. All scenario geometry is editorial. */
(function(root){
'use strict';
const NS='http://www.w3.org/2000/svg',L='#B4FF39',O='#FF6B35',W='#F4F2EC',M='#8A8A93',
 views=['Tehdit alanları','Takım şekli','Pas ağı'],times=[0,.30,.65,1];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,sm=t=>t*t*(3-2*t);
const icon='<svg class="mk-icon" viewBox="0 0 32 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17 6 6Q7 3 10 4L13 7 13 15M29 17 26 6Q25 3 22 4L19 7 19 15M13 9Q16 7 19 9M13 13Q16 11 19 13"/><circle cx="8" cy="17" r="5"/><circle cx="24" cy="17" r="5"/><path d="M7 3 10 3M22 3 25 3"/></g></svg>';
function el(t,a={},p){let n=document.createElementNS(NS,t);for(const [k,v] of Object.entries(a))n.setAttribute(k,v);if(p)p.append(n);return n}
function sample(st,p){
 p=clamp(p,0,1);let i=0;while(i<2&&p>times[i+1])i++;
 let u=clamp((p-times[i])/(times[i+1]-times[i]),0,1),z=sm(u),pos={};
 for(const k of Object.keys(st.frames[0])){
  let a=st.frames[i][k],b=st.frames[i+1][k];pos[k]=[mix(a[0],b[0],z),mix(a[1],b[1],z)]
 }
 let from=st.ball[i],to=st.ball[i+1],ball=from===to?pos[from]:[mix(pos[from][0],pos[to][0],u),mix(pos[from][1],pos[to][1],u)];
 return {pos,ball,from,to,segment:i,u,phase:i+(u>.88?1:0)}
}
function hull(points){
 let p=points.map(x=>[...x]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(p.length<3)return p;
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 let lo=[],hi=[];for(const a of p){while(lo.length>1&&cross(lo.at(-2),lo.at(-1),a)<=0)lo.pop();lo.push(a)}
 for(const a of [...p].reverse()){while(hi.length>1&&cross(hi.at(-2),hi.at(-1),a)<=0)hi.pop();hi.push(a)}
 return lo.slice(0,-1).concat(hi.slice(0,-1))
}
function influence(sets){
 const pts=[];
 for(const st of sets)for(let i=0;i<4;i++){
  const f=st.frames[i],p=f.p;pts.push([p[0],p[1],.75+p[0]/105*.5]);
  if(st.ball[i]==='p'&&i<3&&st.ball[i+1]!=='p'){
   const q=f[st.ball[i+1]];if(q)pts.push([q[0],q[1],.45+Math.max(0,q[0]-p[0])/45])
  }
 }return pts
}
function density(sets,key=null,nx=106,ny=69){
 const pts=influence(sets),v=new Float32Array(nx*ny);let max=0;
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  let sum=0;for(const [a,b,w] of pts){let dx=(x*105/(nx-1)-a)/8,dy=(y*68/(ny-1)-b)/6;sum+=w*Math.exp(-.5*(dx*dx+dy*dy))}
  v[y*nx+x]=sum;max=Math.max(max,sum)
 }
 // Kislyak's observed reception totals constrain only the three broad regions.
 // Within each region the surface remains a scenario model, not event locations.
 const prior=typeof key==='string'?root.HPAAttackData?.[key]?.regionPrior:key;
 if(prior?.counts?.length===3&&prior.counts.every(n=>Number.isFinite(n)&&n>=0)){
  const sums=[0,0,0],counts=prior.counts;
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){let z=Math.min(2,Math.floor(x*105/(nx-1)/35));sums[z]=Math.max(sums[z],v[y*nx+x])}
  max=0;
  const factors=counts.map((c,z)=>c/(sums[z]||1));
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
   let xm=x*105/(nx-1),z=Math.min(2,Math.floor(xm/35)),factor=factors[z],i=y*nx+x;
   for(const boundary of [35,70])if(Math.abs(xm-boundary)<12){
    let t=(xm-boundary+12)/24;t=t*t*(3-2*t);
    factor=mix(factors[boundary/35-1],factors[boundary/35],t)
   }
   v[i]*=factor;max=Math.max(max,v[i])
  }
 }
 for(let i=0;i<v.length;i++)v[i]/=max||1;return {v,nx,ny}
}
function heat(canvas,sets,key){
 const d=density(sets,key),small=document.createElement('canvas');small.width=d.nx;small.height=d.ny;
 const a=small.getContext('2d'),im=a.createImageData(d.nx,d.ny);
 for(let i=0;i<d.v.length;i++){
  const v=Math.pow(d.v[i],.8),j=i*4;
  im.data[j]=Math.round(55+125*v);im.data[j+1]=Math.round(76+179*v);
  im.data[j+2]=Math.round(40+17*v);im.data[j+3]=Math.round(220*v)
 }a.putImageData(im,0,0);
 canvas.width=840;canvas.height=544;let c=canvas.getContext('2d');c.fillStyle='#101116';c.fillRect(0,0,840,544);
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(small,0,0,840,544)
}
function field(svg){
 const g=el('g',{fill:'none',stroke:'#686974','stroke-width':.23},svg);
 el('rect',{x:.15,y:.15,width:104.7,height:67.7},g);el('path',{d:'M52.5 0V68'},g);
 for(const x of [0,88.5])el('rect',{x,y:13.84,width:16.5,height:40.32},g);
 for(const x of [0,99.5])el('rect',{x,y:24.84,width:5.5,height:18.32},g);
 const goals=el('g',{class:'mk-goals',fill:'none',stroke:'#c0c1c9','stroke-width':.3},svg);
 el('rect',{x:-1.6,y:30.34,width:1.6,height:7.32},goals);el('rect',{x:105,y:30.34,width:1.6,height:7.32},goals);
 const marks=el('g',{class:'mk-circles',fill:'#b2b2bb',stroke:'#686974','stroke-width':.23},svg);
 el('circle',{cx:52.5,cy:34,r:9.15,fill:'none'},marks);
 for(const x of [11,52.5,94])el('circle',{cx:x,cy:34,r:.34,stroke:'none'},marks);
 const grid=el('g',{class:'mk-grid',stroke:'#41424a','stroke-width':.15,'stroke-dasharray':'1 1.2',opacity:.65},svg);
 for(const x of [35,70])el('path',{d:'M'+x+' 0V68'},grid);
 for(const y of [13.6,27.2,40.8,54.4])el('path',{d:'M0 '+y+'H105'},grid)
}
const path=pts=>root.d3?root.d3.line().curve(root.d3.curveLinearClosed)(pts):pts.map((q,i)=>(i?'L':'M')+q[0].toFixed(2)+' '+q[1].toFixed(2)).join(' ')+' Z';
const away=k=>['d','e','f','g'].includes(k);
const labels={p:'●',c:'S',l:'S',m:'6',t:'10',w:'K',v:'K',a:'B',b:'B',s:'8',d:'R',e:'R',f:'R',g:'R'};
function shape(g,st,p){
 const now=sample(st,p),before=st.frames[0],keys=Object.keys(before).filter(k=>!away(k));
 const prev=hull(keys.map(k=>before[k])),cur=hull(keys.map(k=>now.pos[k]));
 if(prev.length>2)el('path',{d:path(prev),fill:'none',stroke:'#a0a0aa','stroke-width':.35,'stroke-dasharray':'1.1 .9',opacity:.8},g);
 if(cur.length>2)el('path',{d:path(cur),fill:L,'fill-opacity':.12,stroke:W,'stroke-opacity':.55,'stroke-width':.35},g);
 const opp=Object.keys(before).filter(away).map(k=>now.pos[k]),oh=hull(opp);
 if(oh.length>2)el('path',{d:path(oh),fill:O,'fill-opacity':.06,stroke:O,'stroke-opacity':.4,'stroke-width':.28},g);
 return now
}
function network(g,st,p){
 const f=sample(st,p),edges=new Map();
 // Only the passes actually authored in the scenario, never inferred all-to-all links.
 for(let i=0;i<3;i++){
  let a=st.ball[i],b=st.ball[i+1];if(a===b)continue;
  let k=a+'>'+b;edges.set(k,(edges.get(k)||0)+1)
 }
 const degree={};for(const [k,n] of edges){let [a,b]=k.split('>');degree[a]=(degree[a]||0)+n;degree[b]=(degree[b]||0)+n}
 for(const [k,n] of edges){let [a,b]=k.split('>'),u=f.pos[a],v=f.pos[b],dx=v[0]-u[0],dy=v[1]-u[1],len=Math.hypot(dx,dy)||1;
  let x=v[0]-dx/len*2,y=v[1]-dy/len*2;
  el('path',{d:'M'+u.join(' ')+' L'+x+' '+y,stroke:W,'stroke-opacity':.56,'stroke-width':.27+n*.13,fill:'none'},g);
  const ax=dx/len,ay=dy/len;el('path',{d:'M'+(x-ax*1.1-ay*.5)+' '+(y-ay*1.1+ax*.5)+' L'+x+' '+y+' L'+(x-ax*1.1+ay*.5)+' '+(y-ay*1.1-ax*.5),stroke:W,'stroke-width':.3,fill:'none'},g)
 }return {f,degree}
}
function mount(host,key){
 const spec=root.HPAAttackData[key];if(!spec)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const fixed=key==='cb'&&!!host.dataset.mercekPlayer;
 let player=key==='cb'?(host.dataset.mercekPlayer||'r'):null,view=0,set=0,p=0,playing=false,raf=0,last=0,elapsed=0,visible=true,built=false;
 host.classList.add('mercek');host.innerHTML='<header class="mk-head"><span class="mk-brand">Saha sahnesi</span><span class="mk-k">TAKTİK SENARYO</span></header>'+
 '<div class="mk-tabs" role="tablist" aria-label="Mercek görünümleri"></div><div class="mk-players"></div>'+
 '<div class="mk-stage"><canvas class="mk-gl" aria-hidden="true" hidden></canvas><canvas class="mk-heat" aria-hidden="true"></canvas><svg viewBox="-3 -3 111 74" role="img" aria-label="Taktik saha"></svg></div>'+
 '<div class="mk-caption"></div><div class="mk-legend"></div><div class="mk-insight"></div><div class="mk-actions"></div>'+
 '<details class="mk-method"><summary>Yöntem</summary>Tehdit yüzeyi setlerdeki odak oyuncunun yerleşimlerini ve ileri pas seçeneklerini birleştiren göreli bir modeldir. Şekil, yalnız şemada gösterilen oyuncuları kapsar. Şekil ve ağ aynı taktik senaryodan hesaplanır; maç olay koordinatı, xG veya gerçek pas sayısı değildir.</details>';
 const $=s=>host.querySelector(s),svg=$('.mk-stage svg'),cv=$('.mk-heat'),tabs=$('.mk-tabs'),actions=$('.mk-actions');
 field(svg);const scene=el('g',{class:'mk-scene'},svg);
 const sets=()=>key==='cb'?spec.setsByPlayer[player]:spec.sets,focus=()=>key==='cb'?spec.players[player]:spec.focus;
 let pointer=null,glKey='',enterTween=null;
 function stop(){playing=false;if(raf)cancelAnimationFrame(raf);raf=0;last=0}
 function buttons(parent,arr,current,choose){
  parent.replaceChildren();arr.forEach(([id,name])=>{let b=document.createElement('button');b.type='button';b.textContent=name;
   b.setAttribute('aria-current',String(id===current));if(parent===tabs){b.setAttribute('role','tab');b.setAttribute('aria-selected',String(id===current))}b.addEventListener('click',()=>choose(id));parent.append(b)})
 }
 function nav(){
  buttons(tabs,views.map((n,i)=>[i,n]),view,i=>switchView(i));
  const ps=$('.mk-players');ps.hidden=key!=='cb'||fixed;
  if(key==='cb'&&!fixed)buttons(ps,Object.entries(spec.players),player,k=>{stop();player=k;set=0;p=elapsed=0;nav();render()});
  actions.replaceChildren();
  if(view!==0){
   const sel=document.createElement('select');sel.setAttribute('aria-label','Hücum seti');
   sets().forEach((s,i)=>{let o=document.createElement('option');o.value=i;o.textContent=s.title;sel.append(o)});sel.value=set;
   sel.addEventListener('change',()=>{stop();set=Number(sel.value);p=elapsed=0;render();enterScene()});actions.append(sel);
   let b=document.createElement('button');b.type='button';b.className='mk-play';b.addEventListener('click',toggle);actions.append(b)
  }
 }
 function enterScene(){
  if(reduced.matches||!root.gsap)return;
  enterTween?.kill();enterTween=gsap.fromTo(scene,{opacity:.55},{opacity:1,duration:.42,ease:'power2.out',clearProps:'opacity'})
 }
 function switchView(i){stop();view=clamp(i,0,2);nav();render();enterScene()}
 function backdrop(st){
  const id=key+'-'+player+'-'+view+'-'+set;
  if(id===glKey)return;glKey=id;
  const canvas=$('.mk-gl');if(!canvas||!root.HPAWebGL)return;
  // Subtle light from the initial scenario only; not a tracking or control surface.
  const pts=Object.entries(st.frames[0]).filter(([k])=>!away(k)).map(([,v])=>v),tex=[];
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
   let v=0;for(const p of pts){const dx=(x*105/63-p[0])/13,dy=(y*68/63-p[1])/11;v+=Math.exp(-.5*(dx*dx+dy*dy))}
   v=Math.min(1,v/3);tex.push([Math.round(180*v),Math.round(255*v),Math.round(57*v)])
  }
  canvas.hidden=!root.HPAWebGL.paint(canvas,tex,64,64,.12)
 }
 function render(){
  scene.replaceChildren();
  cv.hidden=view!==0;let st=sets()[set],f=sample(st,p),g=scene;backdrop(st);
  if(view===0){
   heat(cv,sets(),key);$('.mk-caption').textContent=focus()+' · Tehdit alanları';
   $('.mk-legend').innerHTML='<span class="mk-scale"></span><span>Daha seyrek</span><span>Daha yoğun</span>';
   $('.mk-insight').textContent=spec.regionPrior
    ?spec.regionPrior.source+' · '+spec.regionPrior.counts.map((n,i)=>(i+1)+'. bölge '+n).join(' / ')+'. Bölge ağırlığı kaynaktan, bölge içi yüzey taktik modelden gelir.'
    :'Senaryo yerleşimleri ve ileri bağlantılar · maç olay haritası değildir.';
  }else if(view===1){
   shape(g,st,p);drawPlayers(g,st,f,false);
   $('.mk-caption').textContent=focus()+' · '+st.title;
   const move=Math.hypot(f.pos.p[0]-st.frames[0].p[0],f.pos.p[1]-st.frames[0].p[1]);
   $('.mk-insight').textContent='Odak kayması '+move.toFixed(1).replace('.',',')+' m · '+st.notes[f.phase];
   $('.mk-legend').innerHTML='<span><i class="mk-before"></i>Başlangıç</span><span><i class="mk-now"></i>Şimdiki yerleşim</span>';
   const home=Object.keys(st.frames[0]).filter(k=>!away(k));
   const width=ps=>Math.max(...home.map(k=>ps[k][1]))-Math.min(...home.map(k=>ps[k][1]));
   const depth=ps=>Math.max(...home.map(k=>ps[k][0]))-Math.min(...home.map(k=>ps[k][0]));
   $('.mk-legend').append(document.createTextNode('Şemadaki blok · genişlik '+width(st.frames[0]).toFixed(0)+' → '+width(f.pos).toFixed(0)+' m · derinlik '+depth(st.frames[0]).toFixed(0)+' → '+depth(f.pos).toFixed(0)+' m'));
  }else{
   network(g,st,p);drawPlayers(g,st,f,true);
   $('.mk-caption').textContent=focus()+' · '+st.title;$('.mk-insight').textContent=st.notes[f.phase];
   $('.mk-legend').innerHTML='<span><i class="mk-line"></i>Senaryo pası</span><span><i class="mk-focus"></i>Odak oyuncu</span>';
  }
  if(view!==0){let b=$('.mk-play');if(b)b.textContent=playing?'Duraklat':p>=1?'Yeniden oynat':'Oynat'}
 }
 function drawPlayers(g,st,f,networkView){
  for(const [k,q] of Object.entries(f.pos)){
   const a=away(k),focusK=k==='p',r=focusK?1.9:1.55;
   const n=el('g',{transform:'translate('+q.join(' ')+')'},g);
   if(focusK)el('circle',{r:2.75,fill:'none',stroke:L,'stroke-width':.5},n);
   el('circle',{r,fill:focusK?L:'#14151a',stroke:a?O:focusK?L:W,'stroke-width':.42},n);
   const t=el('text',{x:0,y:.68,'font-size':1.9,'font-family':'system-ui,sans-serif','text-anchor':'middle',fill:focusK?'#0a0a0c':a?O:W},n);
   t.textContent=focusK?'●':a?'R':labels[k]||'K';
   el('title',{},n).textContent=focusK?focus():spec.roles[k]||k
  }
  if(view===1||networkView)el('circle',{cx:f.ball[0],cy:f.ball[1],r:.78,fill:W,stroke:'#0a0a0c','stroke-width':.3},g)
 }
 function tick(now){if(!playing||!visible||document.hidden){stop();render();return}
  if(!last)last=now;elapsed=clamp(elapsed+Math.min(50,now-last)/6600,0,1);last=now;
  p=pace(elapsed);if(elapsed>=1)stop();render();if(playing)raf=requestAnimationFrame(tick)
 }
 function toggle(){
  if(playing){stop();render();return}
  if(reduced.matches){p=times.find(t=>t>p+1e-4)??0;elapsed=times.indexOf(p)/3;render();return}
  if(p>=1){p=elapsed=0}playing=true;last=0;render();raf=requestAnimationFrame(tick)
 }
 const stage=$('.mk-stage');stage.tabIndex=0;stage.setAttribute('aria-label','Saha. Yatay kaydır: görünüm değiştir.');
 stage.addEventListener('pointerdown',e=>{if(e.button!==0)return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY};stage.setPointerCapture(e.pointerId)});
 stage.addEventListener('pointerup',e=>{if(!pointer||pointer.id!==e.pointerId)return;
  let dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;pointer=null;
  if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)*1.3)switchView(view+(dx<0?1:-1));
  else if(Math.hypot(dx,dy)<16&&view!==0)toggle()
 });
 stage.addEventListener('pointercancel',()=>pointer=null);stage.addEventListener('lostpointercapture',()=>pointer=null);
 stage.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();switchView(view+(e.key==='ArrowRight'?1:-1))}
 else if((e.key==='Enter'||e.key===' ')&&view!==0){e.preventDefault();toggle()}});
 const io=typeof IntersectionObserver==='function'?new IntersectionObserver(es=>{let en=es[0];visible=en.isIntersecting;
  if(visible&&!built){built=true;host.classList.add('mk-built');io.unobserve(host)}
 },{threshold:.12}):null;
 if(io)io.observe(host);else host.classList.add('mk-built');
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();render()}});
 reduced.addEventListener('change',()=>{if(reduced.matches){stop();render()}});
 nav();render();return {destroy(){stop();enterTween?.kill();io?.disconnect()}}
}
function pace(t){const a=[[0,0],[.26,.30],[.32,.30],[.61,.65],[.68,.65],[1,1]];let i=1;while(i<a.length-1&&t>a[i][0])i++;
 return mix(a[i-1][1],a[i][1],(t-a[i-1][0])/(a[i][0]-a[i-1][0]))}
root.HPAMercek={mount,sample,hull,density,heat,icon,pace,views,times};
})(globalThis);
