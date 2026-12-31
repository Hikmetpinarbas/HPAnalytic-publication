(function(){'use strict';
const C={bg:'#0A0A0C',panel:'#14151A',fg:'#F4F2EC',muted:'#8A8A93',grid:'#2A2A33',lime:'#B4FF39',orange:'#FF6B35'},ns='http://www.w3.org/2000/svg';
const short=[['İlerletici','isabet'],['Son üçte','isabet'],['Şuta giden','pas'],['Pas isabeti'],['Pas arası'],['Top','kazanımı'],['Savunma','mücadele','kazanma'],['Kayıp','(ters)']];
const E=(t,a={},children=[])=>{const n=document.createElement(t);for(const[k,v]of Object.entries(a))k==='text'?n.textContent=v:n.setAttribute(k,v);for(const c of children)n.append(c);return n};
const S=(t,a={},v)=>{const n=document.createElementNS(ns,t);for(const[k,x]of Object.entries(a))n.setAttribute(k,String(x));if(v!==undefined)n.textContent=v;return n};
function valid(d){
 if(!d||d.schema!=='hpa.peer.rpl.role.v1'||d.cohort_n!==10||!Array.isArray(d.players)||d.players.length!==2||!Array.isArray(d.metrics)||d.metrics.length!==8)return false;
 return d.metrics.every(m=>m&&typeof m.label==='string'&&typeof m.unit==='string'&&[1,-1].includes(m.direction))&&
 d.players.every(p=>p&&typeof p.name==='string'&&Number.isFinite(p.minutes)&&p.minutes>0&&
 Array.isArray(p.values)&&p.values.length===8&&p.values.every(Number.isFinite)&&
 Array.isArray(p.ranks)&&p.ranks.length===8&&p.ranks.every(v=>Number.isFinite(v)&&v>=0&&v<=100));
}
function mount(root,d){if(root.dataset.peerMounted||!valid(d))return;
 const [k,p]=d.players,minutes=r=>r.minutes.toLocaleString('tr-TR'),live=root.querySelector('.peer-live');let mode='pizza',active=-1,groups=[],gesture=null,suppressClickUntil=0;const svg=root.querySelector('.peer-donor-static svg')||S('svg',{viewBox:'0 0 440 440',class:'peer-svg',role:'group','aria-label':'Seçilebilir yüzdelik grafik'}),donor=svg.querySelector('[id^=hpa-wedge-]')?svg.cloneNode(true):null,legend=E('div',{class:'peer-chart-legend'}),detail=E('section',{class:'peer-detail','aria-live':'polite'}),tabs=E('div',{class:'peer-tabs',role:'group','aria-label':'Grafik biçimi'});
 const modes=[['pizza','Rol portresi'],['radar','Oyuncu kıyası'],['dumbbell','Metrik farkı'],['cohort','Rol akranları']];const peerTrack=E('div',{class:'kr-data-ticker peer-track',role:'group','aria-label':'Grafik verileri — yatay kaydır'});const opts=modes.map(([v,name])=>{const b=E('button',{type:'button','aria-pressed':String(v===mode),text:name});b.addEventListener('click',()=>switchMode(v));tabs.append(b);return b});
 const nav=E('div',{class:'peer-carousel-nav',role:'group','aria-label':'Grafik sayfaları'}),prev=E('button',{type:'button','aria-label':'Önceki grafik',text:'‹'}),next=E('button',{type:'button','aria-label':'Sonraki grafik',text:'›'}),page=E('span',{class:'peer-page','aria-live':'polite'});
 function switchMode(v){if(mode==='cohort'||v==='cohort')active=-1;mode=v;draw()}function step(delta){switchMode(modes[(modes.findIndex(m=>m[0]===mode)+delta+modes.length)%modes.length][0])}prev.addEventListener('click',()=>step(-1));next.addEventListener('click',()=>step(1));nav.append(prev,page,next);tabs.hidden=true;
 nav.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}});
 let navGesture=null,navSuppress=0;
 nav.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.isPrimary)navGesture={id:e.pointerId,x:e.clientX,y:e.clientY};});
 nav.addEventListener('pointercancel',()=>navGesture=null);
 nav.addEventListener('pointerup',e=>{if(!navGesture||navGesture.id!==e.pointerId)return;const dx=e.clientX-navGesture.x,dy=e.clientY-navGesture.y;navGesture=null;if(Math.abs(dx)>35&&Math.abs(dx)>1.4*Math.abs(dy)){step(dx<0?1:-1);navSuppress=performance.now()+400;}});
 nav.addEventListener('click',e=>{if(performance.now()<navSuppress){e.preventDefault();e.stopImmediatePropagation()}},true);
 const sel=E('select',{'aria-label':'Metrik seçin'});sel.append(E('option',{value:'-1',text:'Tümü · ölçüm seç'}));d.metrics.forEach((m,i)=>sel.append(E('option',{value:String(i),text:m.label})));sel.addEventListener('change',()=>select(+sel.value));
 function point(r,a){return [220+r*Math.sin(a),220-r*Math.cos(a)]}
 const angle=i=>i*Math.PI/4,R=144,H=26;const rad=v=>H+(R-H)*v/100;
 function wedge(i,v){let a=angle(i)-Math.PI/8+.018,b=angle(i)+Math.PI/8-.018,ri=H,ro=rad(v),p1=point(ri,a),p2=point(ro,a),p3=point(ro,b),p4=point(ri,b);return 'M'+p1+'L'+p2+'A'+ro+' '+ro+' 0 0 1 '+p3+'L'+p4+'A'+ri+' '+ri+' 0 0 0 '+p1+'Z'}
 function rank(v){return v.toLocaleString('tr-TR',{minimumFractionDigits:1,maximumFractionDigits:1})}
 function val(v,m){return v.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+m.unit}
 function select(i){active=i;sel.value=String(i);show(i)}
 function buildPeerTrack(){peerTrack.replaceChildren();for(const [i,g] of groups){const name=mode==='cohort'?(g.dataset.label||'Rol akranı'):d.metrics[i].label;
 const sub=mode==='cohort'?Number(g.dataset.progress90).toFixed(2)+' /90 · %'+Number(g.dataset.duelPct).toFixed(2):(rank(k.ranks[i])+(mode==='pizza'?'':' · '+rank(p.ranks[i]))+' yüzdelik');
 const b=E('button',{class:'kr-ticker-item',type:'button','aria-pressed':'false',text:name+' · '+sub});b.addEventListener('click',()=>select(active===i?-1:i));b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')show(i,false)});b.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')show(active,false)});b.addEventListener('focus',()=>show(i,false));b.addEventListener('blur',()=>show(active,false));peerTrack.append(b)}peerTrack.scrollLeft=0}
 
 function show(i,sync=true){[...peerTrack.children].forEach((b,j)=>{b.dataset.active=String(i===j);b.setAttribute('aria-pressed',String(active===j));if(sync&&i===j){const r=b.getBoundingClientRect(),tr=peerTrack.getBoundingClientRect();peerTrack.scrollTo({left:Math.max(0,r.left-tr.left+peerTrack.scrollLeft-(tr.width-r.width)/2),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}});keys.forEach((b,j)=>{b.dataset.active=String(i===j)});for(const [j,g]of groups){g.classList.toggle('dim',i>=0&&i!==j);g.classList.toggle('active',i===j);g.setAttribute('aria-pressed',String(active===j))}
 if(mode==='cohort'){
 const g=groups.find(([j])=>j===i)?.[1];
 if(!g){detail.replaceChildren(E('h3',{text:'Rol akranları · 10 oyuncu'}),E('p',{class:'peer-sub',text:'İsabetli ilerletici pas/90 × savunma mücadelesi kazanma oranı. Noktalara dokun.'}));return}
 const name=g.dataset.label||g.getAttribute('aria-label')||'Rol akranı';
 detail.replaceChildren(E('h3',{text:name}),E('p',{class:'peer-sub',text:Number(g.dataset.progress90).toLocaleString('tr-TR',{maximumFractionDigits:2,minimumFractionDigits:2})+' isabetli ilerletici pas/90 · %'+Number(g.dataset.duelPct).toLocaleString('tr-TR',{maximumFractionDigits:2,minimumFractionDigits:2})+' savunma mücadelesi kazanma · '+g.dataset.minutes+' dk'}));return
 }
 if(i<0){detail.replaceChildren(E('h3',{text:mode==='pizza'?k.name+' · '+d.position:k.name+' ve '+p.name}),E('p',{class:'peer-sub',text:mode==='dumbbell'?'İki oyuncunun 8 yüzdelik ölçümünü karşılaştır.':'Dilim veya eksen seç: ham değer ve yüzdelik sıra. Dış halka 100.'}));return}
 const m=d.metrics[i],participants=mode==='pizza'?[k]:[k,p];
 detail.replaceChildren(E('h3',{text:m.label}),E('div',{class:'peer-values'},participants.map((r,j)=>E('div',{class:j?'peer-compare':''},[E('strong',{text:val(r.values[i],m)}),E('span',{text:r.name+' · '+rank(r.ranks[i])+' yüzdelik sıra'})]))),E('p',{class:'peer-sub',text:d.metrics[i].direction===-1?'Düşük değer = yüksek sıra; maç bağlamı eşitlenmedi.':'Sıra yalnız bu 10 oyuncuya aittir.'}));}
 function wire(g,i){g.addEventListener('click',e=>{if(performance.now()<suppressClickUntil){e.stopPropagation();return}select(active===i?-1:i)});g.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')show(i)});g.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')show(active)});g.addEventListener('focus',()=>show(i));g.addEventListener('blur',()=>show(active));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(active===i?-1:i)}else if(e.key==='Escape'){e.preventDefault();select(-1)}else if(['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.key)){e.preventDefault();groups[(i+(['ArrowRight','ArrowDown'].includes(e.key)?1:groups.length-1))%groups.length]?.[1]?.focus()}})}
 function label(m){return m.label+', '+k.name+' '+val(k.values[d.metrics.indexOf(m)],m)+', yüzde sırası '+rank(k.ranks[d.metrics.indexOf(m)])}
 function draw(){groups=[];svg.replaceChildren();root.dataset.peerMode=mode;svg.classList.add('peer-svg');svg.classList.toggle('svglite',mode==='dumbbell'||mode==='cohort');svg.classList.toggle('peer-donor-live',mode==='pizza'&&Boolean(donor));svg.setAttribute('role','group');svg.removeAttribute('aria-labelledby');svg.setAttribute('aria-label',mode==='pizza'?'Kislyak rol profili; dilimlere dokun veya klavyeyle seç':'Kislyak ve Umyarov kıyası; eksenleri seç');opts.forEach((b,i)=>b.setAttribute('aria-pressed',String(modes[i][0]===mode)));page.textContent=modes.find(m=>m[0]===mode)[1]+' · '+String(modes.findIndex(m=>m[0]===mode)+1).padStart(2,'0')+' / '+String(modes.length).padStart(2,'0');root.dispatchEvent(new CustomEvent('hpa:chart-slide',{bubbles:true,detail:{mode}}));
 if(mode==='pizza'&&donor){svg.setAttribute('viewBox',donor.getAttribute('viewBox'));svg.removeAttribute('width');svg.removeAttribute('height');svg.replaceChildren(...Array.from(donor.children,n=>n.cloneNode(true)));
 for(let i=0;i<8;i++){const g=svg.querySelector('#hpa-wedge-'+i),m=d.metrics[i];g.classList.add('peer-hit');g.setAttribute('tabindex','0');g.setAttribute('role','button');g.setAttribute('aria-pressed','false');g.setAttribute('aria-label',label(m));
 const a=i*Math.PI/4-Math.PI/8,b=a+Math.PI/4,xy=t=>[168+96.75*Math.sin(t),168.56-96.75*Math.cos(t)];g.append(S('path',{class:'peer-donor-hitarea',d:'M168 168.56L'+xy(a)+'A96.75 96.75 0 0 1 '+xy(b)+'Z',fill:'transparent',stroke:'none','aria-hidden':'true'}));wire(g,i);groups.push([i,g])}
 legend.replaceChildren(...[['#749d39','Yüzdelik ≥50'],['#c25a35','Yüzdelik <50']].map(([c,t])=>E('span',{},[E('i',{style:'background:'+c}),document.createTextNode(t)])));buildPeerTrack();select(active);return}
 if(mode==='radar'){
  const tpl=root.querySelector('#r45-radar-template')?.content.firstElementChild;
  if(tpl){
   svg.setAttribute('viewBox',tpl.getAttribute('viewBox'));svg.removeAttribute('width');svg.removeAttribute('height');
   svg.replaceChildren(...Array.from(tpl.children,n=>n.cloneNode(true)));
   for(const g of svg.querySelectorAll('[data-radar-index]')){
    const i=Number(g.dataset.radarIndex);if(!Number.isInteger(i)||!d.metrics[i])continue;
    g.setAttribute('aria-label',label(d.metrics[i])+'; '+p.name+' '+val(p.values[i],d.metrics[i])+', yüzdelik sıra '+rank(p.ranks[i]));
    wire(g,i);groups.push([i,g]);
   }
   legend.replaceChildren(...[[C.lime,k.name+' · '+minutes(k)+' dk'],[C.fg,p.name+' · '+minutes(p)+' dk']].map(([c,t])=>E('span',{},[E('i',{style:'background:'+c}),document.createTextNode(t)])));
   buildPeerTrack();select(active);return;
  }
 }
 if(mode==='dumbbell'||mode==='cohort'){
 const tpl=root.querySelector('#r23-'+mode+'-template')?.content.firstElementChild;
 if(!tpl){detail.textContent='Grafik yüklenemedi';return}
 svg.setAttribute('viewBox',tpl.getAttribute('viewBox'));svg.setAttribute('aria-label',tpl.getAttribute('aria-label')||'Rol akranı kıyası');
 svg.replaceChildren(...Array.from(tpl.children,n=>n.cloneNode(true)));
 const prefix=mode==='dumbbell'?'hpa-dumbbell-':'hpa-cohort-';
 for(const g of svg.querySelectorAll('[id^="'+prefix+'"]')){const i=Number(g.id.slice(prefix.length));if(!Number.isInteger(i))continue;g.classList.add('peer-hit','peer-donor-row');g.setAttribute('tabindex','0');g.setAttribute('role','button');g.setAttribute('aria-pressed','false');if(mode==='dumbbell'){const m=d.metrics[i];g.setAttribute('aria-label',m.label+', '+k.name+' '+rank(k.ranks[i])+', '+p.name+' '+rank(p.ranks[i])+' yüzdelik sıra')}else g.setAttribute('aria-label',g.getAttribute('aria-label')||g.dataset.label);wire(g,i);groups.push([i,g])}
 groups.sort((a,b)=>a[0]-b[0]);
 legend.replaceChildren(...[[C.lime,k.name+' · '+minutes(k)+' dk'],[C.fg,p.name+' · '+minutes(p)+' dk']].map(([c,t])=>E('span',{},[E('i',{style:'background:'+c}),document.createTextNode(t)])));
 if(mode==='cohort')legend.append(E('span',{},[E('i',{style:'background:#8A8A93'}),document.createTextNode('Diğer 8 rol akranı')]));
 buildPeerTrack();select(active);return
 }
 svg.setAttribute('viewBox','0 0 440 440');
 
 svg.append(S('circle',{cx:220,cy:220,r:R,fill:C.panel,stroke:C.grid}));[25,50,75,100].forEach(v=>svg.append(S('circle',{cx:220,cy:220,r:rad(v),fill:'none',stroke:C.grid,'stroke-width':1})));
 if(mode==='radar'){for(let i=0;i<8;i++){const q=point(R,angle(i));svg.append(S('line',{x1:220,y1:220,x2:q[0],y2:q[1],stroke:C.grid}))}for(const [r,color,dash,opacity]of [[p,C.fg,'6 4',.10],[k,C.lime,'',.18]]){const pts=r.ranks.map((v,i)=>point(rad(v),angle(i)).join(',')).join(' ');svg.append(S('polygon',{points:pts,fill:color,'fill-opacity':opacity,stroke:color,'stroke-width':2.3,'stroke-dasharray':dash,'stroke-linejoin':'round'}));}}
 for(let i=0;i<8;i++){const m=d.metrics[i],g=S('g',{class:'peer-hit',tabindex:0,role:'button','aria-pressed':'false','aria-label':m.label+', '+k.name+' '+val(k.values[i],m)+', yüzde sırası '+rank(k.ranks[i])+(mode==='radar'?'; '+p.name+' '+val(p.values[i],m)+', yüzde sırası '+rank(p.ranks[i]):'')});
 const q=point(mode==='pizza'?rad(k.ranks[i]):R,angle(i)),lab=point(R+(i===6?40:37),angle(i));g.append(S('path',{d:wedge(i,100),fill:'transparent',stroke:'none'}));
 if(mode==='pizza'){g.append(S('path',{d:wedge(i,k.ranks[i]),fill:k.ranks[i]>=50?C.lime:C.orange,stroke:C.bg,'stroke-width':1.2}),S('text',{x:point(rad(k.ranks[i])-12,angle(i))[0],y:point(rad(k.ranks[i])-12,angle(i))[1]+4,fill:C.bg,class:'peer-wedge-value','font-size':11,'font-weight':800,'text-anchor':'middle'},Math.round(k.ranks[i])));}else g.append(S('circle',{cx:q[0],cy:q[1],r:12,fill:'transparent'}));
 if(mode==='radar'){const a=point(rad(k.ranks[i]),angle(i)),b=point(rad(p.ranks[i]),angle(i));g.append(S('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:'#8A8A93','stroke-width':1.2,'pointer-events':'none'}),S('circle',{cx:a[0],cy:a[1],r:5.2,fill:C.lime,stroke:C.bg,'stroke-width':1.5,class:'peer-radar-node','pointer-events':'none'}),S('circle',{cx:b[0],cy:b[1],r:4.2,fill:C.bg,stroke:C.fg,'stroke-width':1.8,class:'peer-radar-node','pointer-events':'none'}))}
 const label=S('text',{x:lab[0],y:lab[1]-(short[i].length-1)*6,class:'peer-axis-label','text-anchor':'middle'});short[i].forEach((line,j)=>label.append(S('tspan',{x:lab[0],dy:j?13:0},line)));g.append(label,S('text',{x:lab[0],y:lab[1]+6,class:'peer-axis-index','text-anchor':'middle','aria-hidden':'true'},String(i+1)));
 wire(g,i);groups.push([i,g]);svg.append(g);}
 svg.append(S('circle',{cx:220,cy:220,r:H,fill:C.bg,stroke:C.grid,'pointer-events':'none'}));
 legend.replaceChildren(...(mode==='pizza'?[[C.lime,'Yüzdelik ≥50'],[C.orange,'Yüzdelik <50']]:[[C.lime,k.name+' · '+minutes(k)+' dk'],[C.fg,p.name+' · '+minutes(p)+' dk']]).map(([c,t])=>E('span',{},[E('i',{style:'background:'+c}),document.createTextNode(t)])));
 buildPeerTrack();select(active);
 }
 const keylist=E('ol',{class:'peer-mobile-key','aria-label':'Grafik eksenleri'}),keys=d.metrics.map((m,i)=>{const row=E('li',{'data-active':'false'},[E('span',{class:'peer-key-index',text:String(i+1)}),E('span',{class:'peer-key-label',text:m.label})]);keylist.append(row);return row});
 // Horizontal touch exploration is opt-in after intent; vertical reading remains native.
 svg.addEventListener('pointerdown',e=>{if(mode==='pizza'&&e.pointerType==='touch'&&e.isPrimary)gesture={id:e.pointerId,x:e.clientX,y:e.clientY,drag:false,index:-1}});
 svg.addEventListener('pointermove',e=>{if(!gesture||e.pointerId!==gesture.id)return;
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
  if(!gesture.drag){if(Math.abs(dy)>12&&Math.abs(dy)>=Math.abs(dx)){gesture=null;return}if(Math.abs(dx)<12||Math.abs(dx)<1.3*Math.abs(dy))return;
   gesture.drag=true;svg.setPointerCapture(e.pointerId)}
  const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('.peer-hit'),i=groups.findIndex(([,g])=>g===hit);if(i>=0&&i!==gesture.index){gesture.index=i;show(i)}});
 function endGesture(e,cancel){if(!gesture||gesture.id!==e.pointerId)return;const g=gesture;gesture=null;
  if(g.drag){suppressClickUntil=performance.now()+450; if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);if(!cancel&&g.index>=0)select(g.index);else show(active)}}
 svg.addEventListener('pointerup',e=>endGesture(e,false));svg.addEventListener('pointercancel',e=>endGesture(e,true));
 svg.addEventListener('click',e=>{if(performance.now()<suppressClickUntil)return;if(!e.target.closest('.peer-hit'))select(-1)});live.append(tabs,nav,svg,peerTrack,detail,legend,keylist,E('div',{class:'peer-selectrow'},[E('span',{class:'peer-select-label',text:'Ölçüm'}),sel]));draw();live.hidden=false;root.querySelector('.peer-static').hidden=true;root.dataset.peerMounted='true';}
window.HPAPeer={mount};
const boot=()=>{const s=document.getElementById('hpa-peer-data');if(s){let d;try{d=JSON.parse(s.textContent)}catch{return}document.querySelectorAll('[data-hpa-peer]').forEach(r=>mount(r,d))}};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
