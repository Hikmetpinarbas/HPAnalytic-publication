/* HPAnalytic Grafik Skalası. Geometry is derived only from the source-pinned payloads. */
(function(root){
'use strict';
const NS='http://www.w3.org/2000/svg',L='#B4FF39',O='#FF6B35',W='#F4F2EC',M='#A0A0AA',D='#2A2A33';
const fmt=n=>Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2});
const el=(t,c,p,s)=>{let e=document.createElement(t);if(c)e.className=c;if(s!=null)e.textContent=s;if(p)p.append(e);return e};
const sv=(t,a,p,s)=>{let e=document.createElementNS(NS,t);Object.entries(a||{}).forEach(([k,v])=>e.setAttribute(k,v));if(s!=null)e.textContent=s;if(p)p.append(e);return e};
const txt=(p,x,y,s,size=3,c=M,anchor='middle')=>sv('text',{x,y,fill:c,'font-size':size,'font-family':'system-ui,sans-serif','text-anchor':anchor,'pointer-events':'none'},p,s);
function stage(p,view='0 0 111 74'){let box=el('div','hv-stage',p),svg=sv('svg',{viewBox:view,role:'group','aria-label':'Etkileşimli grafik'},box);return [box,svg]}
function field(g){
 const a=sv('g',{fill:'none',stroke:'#777982','stroke-width':.25,'pointer-events':'none'},g);
 sv('rect',{x:3,y:3,width:105,height:68,rx:.3},a);sv('path',{d:'M55.5 3V71'},a);sv('circle',{cx:55.5,cy:37,r:9.15},a);
 for(let x of [3,91.5])sv('rect',{x,y:16.84,width:16.5,height:40.32},a);
 for(let x of [3,102.5])sv('rect',{x,y:27.84,width:5.5,height:18.32},a);
 for(let x of [14,55.5,97])sv('circle',{cx:x,cy:37,r:.25,fill:M},a);
}
function btn(p,label,on,cb){let b=el('button','',p,label);b.type='button';b.setAttribute('aria-pressed',String(on));b.onclick=cb;return b}
function legend(p,items){p.replaceChildren();for(const [label,c] of items){let e=el('span','',p);let i=el('i','',e);i.style.background=c;e.append(document.createTextNode(label))}}
function hit(g,label,cb){g.setAttribute('tabindex','0');g.setAttribute('role','button');g.setAttribute('aria-label',label);g.addEventListener('click',cb);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();cb()}})}
function motion(n){if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&root.gsap)gsap.fromTo(n,{opacity:.65},{opacity:1,duration:.28,clearProps:'opacity'})}
function swipe(box,cb){let a=null;box.addEventListener('pointerdown',e=>{a=[e.clientX,e.clientY]});box.addEventListener('pointerup',e=>{if(!a)return;let dx=e.clientX-a[0],dy=e.clientY-a[1];a=null;if(Math.abs(dx)>45&&Math.abs(dx)>1.3*Math.abs(dy))cb(dx<0?1:-1)});box.addEventListener('pointercancel',()=>a=null)}
const dataFile=n=>fetch('/assets/visual-scale-r118/'+n+'.json').then(r=>{if(!r.ok)throw Error(n);return r.json()});const load=Promise.all([document.querySelector('[data-v118-player],[data-v118-set]')?dataFile('players'):null,document.querySelector('[data-v118-topo]')?dataFile('topography'):null,document.querySelector('[data-v118-metrica]')?dataFile('metrica'):null]);
function player(host,all,name,allowShots){
 const p=all.players.find(x=>x.name===name);if(!p)throw Error('Oyuncu bulunamadı');
 host.replaceChildren();host.classList.add('hv');let index=0,zone=-1;
 const head=el('div','hv-head',host),title=el('div','',head);el('div','hv-k',title,'Mercek · son 12 görünüm');el('h3','',title,name);
 const nav=el('div','hv-nav',head),body=el('div','',host),meta=el('p','hv-meta',host);
 const hasShots=allowShots&&p.shots.matches>0; const n=hasShots?3:2;
 function draw(){
  body.replaceChildren();nav.replaceChildren();
  if(n>1){let prev=el('button','',nav,'‹');prev.type='button';prev.disabled=index===0;prev.setAttribute('aria-label','Önceki grafik');prev.onclick=()=>{index--;zone=-1;draw()};
   el('span','hv-count',nav,(index+1)+' / '+n);let next=el('button','',nav,'›');next.type='button';next.disabled=index===n-1;next.setAttribute('aria-label','Sonraki grafik');next.onclick=()=>{index++;zone=-1;draw()}}
  if(index===0){
   const row=el('div','hv-region',body),[box,svg]=stage(row),copy=el('div','',row);
   field(svg);const counts=p.receptions.counts,total=counts.reduce((a,b)=>a+b,0),max=Math.max(...counts,1);
   counts.forEach((v,i)=>{let g=sv('g',{},svg);sv('rect',{x:3+i*35+.35,y:3.35,width:34.3,height:67.3,fill:L,'fill-opacity':.08+.47*v/max,stroke:zone===i?L:'none','stroke-width':.6},g);
    txt(g,20.5+i*35,31,(i+1)+'. Bölge',3.5,W);txt(g,20.5+i*35,41,fmt(v),6,W);
    hit(g,(i+1)+'. Bölge '+fmt(v),()=>{zone=zone===i?-1:i;draw()})});
   el('div','hv-k',copy,'Pas alış bölgeleri');el('p','hv-read',copy,zone<0?fmt(total)+' müdahalesiz pas alışı':(zone+1)+'. Bölge · '+fmt(counts[zone])+' / '+fmt(total));
   el('p','hv-scope',copy,p.receptions.matches+' / '+p.scope.matches+' kayıt · '+fmt(p.receptions.minutes)+' dk');
   meta.textContent='Üç eşit bölge · renk aynı oyuncu içinde göreli yoğunluk.';
  }else if(index===1&&hasShots){
   const row=el('div','hv-region',body),[box,svg]=stage(row,'0 0 180 180');box.classList.add('hv-outcome');
   const vals=p.shots.counts,total=vals.reduce((a,b)=>a+b,0),labels=['İsabetli','Dışarı','Engellenen'],colors=[L,O,'#747782'];let acc=-Math.PI/2;
   vals.forEach((v,i)=>{if(!v)return;let a=acc,b=a+2*Math.PI*v/total;acc=b;let g=sv('g',{},svg),r=62,cx=90,cy=90;
    const pt=t=>[cx+r*Math.cos(t),cy+r*Math.sin(t)],q=pt(a),z=pt(b-.00001);
    sv('path',{d:'M '+q.join(' ')+' A '+r+' '+r+' 0 '+(b-a>Math.PI?1:0)+' 1 '+z.join(' '),fill:'none',stroke:colors[i],'stroke-width':zone===i?17:12},g);
    hit(g,labels[i]+' '+v,()=>{zone=zone===i?-1:i;draw()})});
   txt(svg,90,89,zone<0?fmt(total):fmt(vals[zone]),25,W);txt(svg,90,104,zone<0?'şut':labels[zone],10,M);
   const copy=el('div','',row);el('div','hv-k',copy,'Şut sonuçları');
   labels.forEach((l,i)=>{let b=btn(copy,l+' · '+fmt(vals[i]),zone===i,()=>{zone=zone===i?-1:i;draw()});b.style.margin='2px';b.style.borderLeft='3px solid '+colors[i]});
   el('p','hv-scope',copy,p.shots.matches+' / '+p.scope.matches+' kayıt · '+fmt(p.shots.minutes)+' dk');
   if(p.shots.xg.sum!=null)el('p','hv-scope',copy,'xG: '+fmt(p.shots.xg.sum)+' · '+p.shots.xg.matches+' kayıt');
   meta.textContent='Sonuç toplamları; şut konumu ve şut başına xG ölçeği içermez.';
  }else{
   const axes=[['passes','Pas',80],['progressive','Progresif',20],['dribbles','Çalım',10],['defensive','Savunma K.',10],['aerial','Hava K.',8],['carries','Taşıma',20]];
   const row=el('div','hv-region',body),[box,svg]=stage(row,'0 0 220 190'),copy=el('div','',row);
   const cx=110,cy=96,R=58,pt=(i,r)=>[cx+r*Math.cos(-Math.PI/2+i*2*Math.PI/6),cy+r*Math.sin(-Math.PI/2+i*2*Math.PI/6)];
   const polygon=pts=>pts.map(q=>q.join(',')).join(' ');
   for(let k=1;k<=4;k++)sv('polygon',{points:polygon(axes.map((_,i)=>pt(i,R*k/4))),fill:'none',stroke:D,'stroke-width':.8},svg);
   const values=axes.map(([key])=>p.actions[key].per90);
   axes.forEach(([key,label,max],i)=>{const a=pt(i,R),l=pt(i,R+19);
    sv('line',{x1:cx,y1:cy,x2:a[0],y2:a[1],stroke:D,'stroke-width':.8},svg);
    txt(svg,l[0],l[1]+3,label,8.5,i===zone?L:W);
    const b=btn(copy,label+' · '+(values[i]==null?'—':fmt(values[i]))+' /90',zone===i,()=>{zone=zone===i?-1:i;draw()});b.style.margin='2px';
   });
   const complete=values.every(v=>v!=null);
   if(complete){const points=axes.map((a,i)=>pt(i,R*Math.min(1,values[i]/Math.max(a[2],...all.players.map(q=>q.actions[a[0]].per90||0)))));
    sv('polygon',{points:polygon(points),fill:L,'fill-opacity':.15,stroke:L,'stroke-width':1.8},svg);
    points.forEach((q,i)=>{let dot=sv('circle',{cx:q[0],cy:q[1],r:zone===i?4:2.8,fill:L},svg);hit(dot,axes[i][1],()=>{zone=zone===i?-1:i;draw()})});
   }
   el('p','hv-scope',copy,zone<0?'90 dakika başına · altı ölçü':p.actions[axes[zone][0]].matches+' kayıt · '+fmt(p.actions[axes[zone][0]].minutes)+' dk');
   meta.textContent='Eksen üst sınırları sırasıyla 80 / 20 / 10 / 10 / 8 / 20. Sınır aşılırsa yedi oyuncu için ortak eksen genişler. Mevki yüzdeliği değildir.';
  }motion(body)
 }
 swipe(body,dir=>{index=Math.max(0,Math.min(n-1,index+dir));zone=-1;draw()});draw();
}
function pent(svg,x,y,r,up,col,op){let pts=Array.from({length:5},(_,j)=>{let a=(up?-Math.PI/2:Math.PI/2)+j*2*Math.PI/5;return [x+r*Math.cos(a),y+r*Math.sin(a)].join(',')}).join(' ');return sv('polygon',{points:pts,fill:col,opacity:op},svg)}
function topo(host,d){
 host.replaceChildren();host.classList.add('hv');el('div','hv-k',host,'Takım · aksiyon topografyası');el('h3','',host,d.match);
 const controls=el('div','hv-controls',host),area=el('div','',host),leg=el('div','hv-legend',host),meta=el('p','hv-meta',host);let selected=0;
 const names=d.teams.map(x=>x.name).concat('Birlikte');
 function draw(){controls.replaceChildren();area.replaceChildren();names.forEach((n,i)=>btn(controls,n,i===selected,()=>{selected=i;draw()}));
  if(selected===2)area.className='hv-split';else area.className='';
  const list=selected===2?d.teams:[d.teams[selected]],max=Math.max(...d.teams.flatMap(t=>t.positive.map((v,i)=>v+t.negative[i])),1);
  list.forEach(t=>{const part=el('div','',area);if(selected===2)el('div','hv-k',part,t.name);const [box,svg]=stage(part);field(svg);
   t.positive.forEach((p,i)=>{let n=t.negative[i],v=p+n;if(!v)return;let net=(p-n)/v,col=d3.interpolateRgb(O,L)((net+1)/2);
    pent(svg,3+(i%24+.5)*105/24,3+(Math.floor(i/24)+.5)*68/15,.35+1.55*Math.sqrt(v/max),net>=0,col,.3+.7*Math.sqrt(v/max))});
   el('p','hv-meta',part,t.name+' · '+fmt(t.records)+' etiket kaydı');motion(svg)
  });
  legend(leg,[['Negatif net',O],['Pozitif net',L]]);meta.textContent='13.10.2026 · sabit kaynak ekseni · boyut: kayıt yoğunluğu; yön: net etiket işareti.';
 }
 const det=el('details','',host);el('summary','',det,'Kaynak ve yöntem');el('p','',det,d.note+' SHA-256: '+d.sha256);draw()
}
function metrica(host,d){
 host.replaceChildren();host.classList.add('hv');el('div','hv-k',host,'Metrica · anonim örnek maç');el('h3','',host,'Saha laboratuvarı');
 const families=el('div','hv-controls',host),controls=el('div','hv-controls',host),body=el('div','',host),leg=el('div','hv-legend',host),read=el('p','hv-read',host),meta=el('p','hv-meta',host);
 let kind='network',gi=0,si=0,hi=0,shotMode='all',sector=-1,showSubs=false;
 const fam=[['network','Pas ağı'],['sonar','3 bölgeli sonar'],['heat','Oyuncu ısı haritası'],['shots','Şut / gol hexbin']];
 const groups=d.groups,group=()=>groups[gi],stints=()=>d.stints.filter(s=>s.team===group().team&&s.half===group().half);
 const cur=()=>stints()[Math.min(si,stints().length-1)];
 function draw(){
  families.replaceChildren();controls.replaceChildren();body.replaceChildren();read.textContent='';
  fam.forEach(([k,l])=>btn(families,l,k===kind,()=>{kind=k;sector=-1;draw()}));
  groups.forEach((g,i)=>btn(controls,(g.team==='Home'?'Ev':'Konuk')+' · '+g.half+'. yarı',gi===i,()=>{gi=i;si=hi=0;sector=-1;draw()}));
  const [box,svg]=stage(body),g=group(),color=g.team==='Home'?L:O;field(svg);
  if(kind==='network'){
   let ss=stints(),st=cur();if(!st){read.textContent='Bu kesitte bağlantı yok.';return}
   let nav=el('div','hv-nav',controls);
   let prev=el('button','',nav,'‹');prev.type='button';prev.disabled=si===0;prev.setAttribute('aria-label','Önceki kadro kesiti');prev.onclick=()=>{si--;draw()};
   el('span','hv-count',nav,'Kadro '+(si+1)+' / '+ss.length);
   let next=el('button','',nav,'›');next.type='button';next.disabled=si===ss.length-1;next.setAttribute('aria-label','Sonraki kadro kesiti');next.onclick=()=>{si++;draw()};
   let nodes=Object.fromEntries(st.nodes.map(n=>[n.id,n])),max=Math.max(...st.edges.map(e=>e.count),1);
   st.edges.forEach(e=>{let a=nodes[e.from],b=nodes[e.to];if(!a||!b)return;let dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,bend=Math.min(3,len*.12);
    sv('path',{d:'M '+(a.x+3)+' '+(a.y+3)+' Q '+((a.x+b.x)/2+3-dy/len*bend)+' '+((a.y+b.y)/2+3+dx/len*bend)+' '+(b.x+3)+' '+(b.y+3),fill:'none',stroke:color,'stroke-opacity':.24+.5*e.count/max,'stroke-width':.17+.75*Math.sqrt(e.count/max)},svg)});
   let maxN=Math.max(...st.nodes.map(n=>n.sent),1);
   st.nodes.forEach(n=>{let r=1.1+1.55*Math.sqrt(n.sent/maxN);sv('circle',{cx:n.x+3,cy:n.y+3,r,fill:'#14151A',stroke:color,'stroke-width':.48},svg);txt(svg,n.x+3,n.y+3.55,n.id.replace('Player',''),1.65,W)});
   read.textContent=st.edges.reduce((a,e)=>a+e.count,0)+' bağlantılı pas · '+st.active.length+' izlenen oyuncu · '+st.start_frame+'–'+(st.end_frame_exclusive-1)+' kare';
   meta.textContent='Düğüm: ortalama pas başlangıcı (yoksa alış bitişi veya izlenen konum). Kenar: kaynakta kayıtlı gönderen–alıcı. Kadro kesitleri takipteki 11 kişiye göre ayrıldı.';
  }else if(kind==='sonar'){
   let max=Math.max(...g.sonar.flat(),1);g.sonar.forEach((bins,z)=>{
    let cx=20.5+35*z,cy=36,R=13;
    for(let k=1;k<=3;k++)sv('circle',{cx,cy,r:R*k/3,fill:'none',stroke:D,'stroke-width':.28},svg);
    for(let j=0;j<12;j++){let a=j*Math.PI/6;sv('line',{x1:cx,y1:cy,x2:cx+R*Math.cos(a),y2:cy+R*Math.sin(a),stroke:D,'stroke-width':.2},svg)}
    bins.forEach((v,j)=>{let a=j*Math.PI/6,b=(j+1)*Math.PI/6,r=R*Math.sqrt(v/max),pt=t=>[cx+r*Math.cos(t),cy+r*Math.sin(t)];if(!v)return;let u=pt(a),w=pt(b);
     let path=sv('path',{d:'M '+cx+' '+cy+' L '+u.join(' ')+' A '+r+' '+r+' 0 0 1 '+w.join(' ')+' Z',fill:color,'fill-opacity':.65,stroke:'#0a0a0c','stroke-width':.18},svg);
     hit(path,(z+1)+'. Bölge '+(j*30)+' derece '+v+' pas',()=>{sector=[z,j];read.textContent=(z+1)+'. Bölge · '+(j*30)+'–'+((j+1)*30)+'° · '+v+' pas'});
    });txt(svg,cx,54,(z+1)+'. Bölge',3.5,W);
   });read.textContent=g.vectors+' yönü bilinen pas · ortak sektör ölçeği';
   meta.textContent='12 yön sektörü · 0° sağa, saat yönünde. Pasın başlangıç bölgesi esas alınır.';
  }else if(kind==='heat'){
   let hh=d.heat.filter(h=>h.team===g.team&&h.half===g.half).sort((a,b)=>a.player.localeCompare(b.player,undefined,{numeric:true}));
   hi=Math.min(hi,hh.length-1);let h=hh[hi];if(!h)return;
   let sel=el('select','',controls);sel.setAttribute('aria-label','İzlenen oyuncu');hh.forEach((v,i)=>{let o=new Option(v.player,i);sel.add(o)});sel.value=hi;sel.onchange=()=>{hi=Number(sel.value);draw()};
   let mx=Math.max(...d.heat.map(t=>Math.max(...t.cells)/Math.max(1,t.frames)),.0001);
   h.cells.forEach((v,i)=>{if(!v)return;let x=3+(i%21)*5+2.5,y=3+Math.min(67.5,Math.floor(i/21)*5+2.5);
    let pts=Array.from({length:6},(_,j)=>{let a=j*Math.PI/3;return [x+1.9*Math.cos(a),y+1.9*Math.sin(a)].join(',')}).join(' ');
    sv('polygon',{points:pts,fill:color,opacity:.15+.85*Math.sqrt((v/h.frames)/mx)},svg)});
   read.textContent=h.player+' · '+fmt(h.frames)+' gözlenen kare · '+fmt(h.frames/d.fps)+' sn';
   meta.textContent='5 m hücreler · ortak ölçek: oyuncunun izlenen kareleri içindeki pay. Kesit yarı bazlıdır.';
  }else{
   btn(controls,'Tüm şutlar',shotMode==='all',()=>{shotMode='all';draw()});btn(controls,'Goller',shotMode==='goals',()=>{shotMode='goals';draw()});
   const rows=d.shots.filter(s=>s.team===g.team&&s.half===g.half&&(shotMode==='all'||s.outcome==='goal'));
   let bins=new Map(),radius=2.2;function axial(x,y){let q=(Math.sqrt(3)/3*x-1/3*y)/radius,r=(2/3*y)/radius;let a=q,b=r,c=-a-b,ra=Math.round(a),rb=Math.round(b),rc=Math.round(c);let da=Math.abs(ra-a),db=Math.abs(rb-b),dc=Math.abs(rc-c);if(da>db&&da>dc)ra=-rb-rc;else if(db>dc)rb=-ra-rc;return [ra,rb]}
   rows.forEach(s=>{let [q,r]=axial(s.x,s.y),k=q+','+r;bins.set(k,(bins.get(k)||0)+1)});
   let mx=Math.max(...bins.values(),1);for(const [k,n] of bins){let [q,r]=k.split(',').map(Number),x=3+radius*Math.sqrt(3)*(q+r/2),y=3+radius*1.5*r;
    let pts=Array.from({length:6},(_,j)=>{let a=(30+60*j)*Math.PI/180;return [x+radius*.9*Math.cos(a),y+radius*.9*Math.sin(a)].join(',')}).join(' ');
    sv('polygon',{points:pts,fill:color,opacity:.25+.75*n/mx},svg)}
   read.textContent=rows.length+' '+(shotMode==='all'?'şut':'gol')+' · '+bins.size+' dolu hücre';meta.textContent='Kaynak başlangıç koordinatları · 2,2 m altıgenler · gol sayısı ve şut sayısı ayrı görünüm.';
  }
  legend(leg,[[g.team==='Home'?'Ev · kaynak takımı':'Konuk · kaynak takımı',color]]);motion(svg)
 }
 const det=el('details','',host);el('summary','',det,'Kaynak, yön ve hesap');el('p','',det,d.orientation+' '+d.angle+'. '+Object.entries(d.sha256).map(([k,v])=>k+' SHA256 '+v).join(' · '));
 draw()
}
root.HPAVisualScale={load,player,topo,metrica};
})(globalThis);
