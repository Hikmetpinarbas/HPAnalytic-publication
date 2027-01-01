import {silhouette,reception,validateKislyakScenes} from './hpa-kislyak-signatures-r79.mjs';
const root=document.querySelector('.aw');if(!root)throw Error('Atölye bulunamadı');
const $=s=>root.querySelector(s),NS='http://www.w3.org/2000/svg';
const names={'kislyak':'Matvey Kislyak','boteli':'Winsley Boteli','hadj-moussa':'Anis Hadj Moussa','besiktas-stoper':'Beşiktaş stoperleri'};
const keys={'kislyak':'kislyak','boteli':'boteli','hadj-moussa':'hadj','besiktas-stoper':'cb'};
let player='kislyak',scene='kislyak',collection='players',slide=0,data=null,gesture=null,peer='Gabriel Sara',metric=0,zone=0,mode='dagilim';
const archive=[
 ['Rol Parmak İzi','Kislyak · 34 rol grubu oyuncusu','/graphics/rol-parmak-izi.png','Sekiz ölçü, rol grubu yüzdelikleri. 1.567 dakika; özgün statik çıktı.'],
 ['Rekabet Haritası','Kislyak · rol grubu','/graphics/rekabet-haritasi.png','Progresif pas isabeti ve savunma mücadelesi kazanma oranı. Statik referans; yüzdelerin paydaları ayrıdır.'],
 ['Mücadele Mührü','Galatasaray–Stuttgart','/graphics/mucadele-muhru.png','278 ikili mücadele sonucu · bölgesel örneklem.'],
 ['Kayıp & Kazanım','Galatasaray–Stuttgart','/graphics/kayip-kazanim.png','210 top kaybı ve kazanımı kaydı · kategori payları.'],
 ['Skorun Gölgesi','Galatasaray–Stuttgart','/graphics/skorun-golgesi.png','865 kaynak olayı · dört skor aralığı.'],
 ['Progresif Pas & İsabet','Süper Lig','/graphics/ilerletme-isabet.png','143 maç · 18 takım · maç başına deneme ve toplam isabet.'],
 ['Eylemin İki Yüzü','Şampiyonlar Ligi','/graphics/eylemin-iki-yuzu.png','108 maç · 36 takım · başarılı ve başarısız eylem oranları.']
];
let ai=0;const scenePanels=new Map();
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
function pressed(selector,key,val){root.querySelectorAll(selector).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[key]===val)))}
function chooseCollection(c){
 collection=c;pressed('[data-collection]','collection',c);
 root.querySelectorAll('[data-panel]').forEach(n=>n.hidden=n.dataset.panel!==c);
 if(c==='players')renderPlayer();if(c==='scenes')renderScene();if(c==='archive')renderArchive();
}
const feature=()=>{let f=el('div','aw-feature'),top=el('div','aw-feature-top');f.append(top);return [f,top]};
function foot(f,text,url){const n=el('div','aw-feature-foot');n.append(el('span','aw-small',text));if(url){let a=el('a','aw-small','İncelemeye git ↗');a.href=url;n.append(a)}f.append(n)}
function showSlide(i){slide=Math.max(0,Math.min(player==='kislyak'?2:0,i));renderPlayer()}
function renderPlayer(){
 const host=$('#aw-player-content');host.replaceChildren();
 const [f,top]=feature();host.append(f);
 const titles=player==='kislyak'?['Rol imzası','Galatasaray kıyası','Pas alış bölgeleri']:['Dairesel karşılaştırma'];
 const tag=el('span','aw-label',names[player]+' · '+titles[slide]);top.append(tag);
 if(titles.length>1){
  const nav=el('div','aw-nav'),prev=el('button','','‹'),next=el('button','','›');
  prev.type=next.type='button';prev.setAttribute('aria-label','Önceki grafik');next.setAttribute('aria-label','Sonraki grafik');
  prev.disabled=slide===0;next.disabled=slide===titles.length-1;prev.onclick=()=>showSlide(slide-1);next.onclick=()=>showSlide(slide+1);
  nav.append(prev,el('span','aw-count',(slide+1)+' / '+titles.length),next);top.append(nav);
 }
 if(player==='kislyak'&&slide!==1){
  if(!data){f.append(el('p','aw-small','Kislyak kaynağı yükleniyor.'));return}
  renderSignature(f);
 }else{
  const wrap=el('div','mercek-review'),stage=el('div','mr-carousel');wrap.append(stage);f.append(wrap);
  HPAMercekCarousel.mount(stage,HPAMercekCards[player]);
 }
 foot(f,'HPANALYTIC · '+titles[slide],'/premier-'+player+'.html');
 f.addEventListener('pointerdown',e=>{if(e.target.closest('.mr-stage,button,summary,a'))return;gesture={x:e.clientX,y:e.clientY,id:e.pointerId}});
 f.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;let dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4)showSlide(slide+(dx<0?1:-1))});
 f.addEventListener('pointercancel',()=>gesture=null);
}
function renderSignature(f){
 const wrap=el('div','aw-visual'),art=el('div','aw-art'),copy=el('div','aw-copy'),svg=document.createElementNS(NS,'svg');
 svg.setAttribute('role','group');svg.setAttribute('aria-label',slide===0?'Rol imzası':'Pas alış bölgeleri');art.append(svg);wrap.append(art,copy);f.append(wrap);
 const read=el('p','aw-read');read.setAttribute('aria-live','polite');
 if(slide===0){
  const d=data['hpa.signature.v1'],h=el('h3','','Rol imzası'),p=el('p','','Aynı rolün yüzdeliklerini karşılaştır. Yapılanma, progresyon, savunma ve güvenlik ayrı yapraklarda.');
  copy.append(el('p','aw-kicker','ROL YÜZDELİKLERİ'),h,p);
  const peers=el('div','aw-peers'),metrics=el('div','aw-metric');
  if(!d.players[peer])peer=d.order[1];
  function draw(){
   silhouette(svg,400,360,d,peer,metric,j=>{metric=j;draw()});
   const m=d.metrics[metric],a=d.players[d.focus].vals[m.k],b=d.players[peer].vals[m.k];
   read.textContent=m.long+' · Kislyak '+String(a.disp).replace('.',',')+' (P'+String(a.p).replace('.',',')+') / '+peer+' '+String(b.disp).replace('.',',')+' (P'+String(b.p).replace('.',',')+')';
   peers.replaceChildren();d.order.slice(1).forEach(n=>{let b=el('button','',n);b.type='button';b.setAttribute('aria-pressed',String(n===peer));b.onclick=()=>{peer=n;draw()};peers.append(b)});
   metrics.replaceChildren();d.metrics.forEach((m,j)=>{let b=el('button','',String(j+1).padStart(2,'0'));b.type='button';b.title=m.long;b.setAttribute('aria-label',m.long);b.setAttribute('aria-pressed',String(j===metric));b.onclick=()=>{metric=j;draw()};metrics.append(b)});
  }
  copy.append(peers,read);let details=el('details','aw-sub');details.append(el('summary','','Ölçü anahtarı'),metrics);copy.append(details);draw();
  const legend=el('p','','Dolu yaprak Kislyak, turuncu çizgi seçili oyuncu. Her oyuncu kendi rol havuzunda değerlendirilir.');copy.append(legend);
 }else{
  const d=data['hpa.reception.v1'];copy.append(el('p','aw-kicker','BÖLGE DAĞILIMI'),el('h3','','Pas alış bölgeleri'),el('p','','Müdahalesiz pas alışlarının üç eşit bölgeye dağılımı. Bölge seçerek sayıyı ve 90 dakika karşılığını gör.'));
  const toggles=el('div','aw-metric');function draw(){
   reception(svg,d,mode,zone,j=>{zone=j;draw()});
   // Original pitch has a wide aspect; keep its native proportions.
   svg.style.aspectRatio='1050/680';
   const z=d.zones[zone];read.textContent=z.name+' · '+z.count+' alış · '+z.p90.toLocaleString('tr-TR')+'/90 · %'+z.share.toLocaleString('tr-TR')+(mode==='fark'?' · fark '+z.diff.toLocaleString('tr-TR')+' puan':'');
   toggles.replaceChildren();[['dagilim','Dağılım'],['fark','Rol farkı']].forEach(([k,t])=>{let b=el('button','',t);b.type='button';b.setAttribute('aria-pressed',String(mode===k));b.onclick=()=>{mode=k;draw()};toggles.append(b)});
  }copy.append(toggles,read,el('p','','Hücum yönü soldan sağa. Gösterim bölgesel; olay koordinatı değildir.'));draw();
 }
 const detail=el('details','aw-sub');detail.append(el('summary','','Kaynak ve yöntem'));
 detail.append(el('p','','SportsBase · rol grubu kaynak kesiti. Ölçümler kendi kapsamlarında okunur.'));
 const a=el('a','aw-small','Özgün statik referansı aç ↗');a.href=slide===0?'/graphics/rol-parmak-izi.png':'/premier-kislyak.html';detail.append(a);copy.append(detail);
}
function renderScene(){
 const host=$('#aw-scene-content');
 if(!scenePanels.has(scene)){const n=el('section','mr-scene');host.append(n);HPAMercek.mount(n,scene);scenePanels.set(scene,n)}
 scenePanels.forEach((n,k)=>n.hidden=k!==scene);
}
function renderArchive(){
 const host=$('#aw-archive-content');host.replaceChildren();const list=el('div','aw-archive-list');host.append(list);
 const [f,top]=feature();host.append(f);const tag=el('span','aw-label','Kaynak arşivi');top.append(tag);
 const wrap=el('div','aw-visual'),art=el('div','aw-art'),copy=el('div','aw-archive-copy');wrap.append(art,copy);f.append(wrap);
 function draw(){
  list.replaceChildren();archive.forEach((a,i)=>{let b=el('button','',a[0]);b.type='button';b.setAttribute('aria-pressed',String(i===ai));b.onclick=()=>{ai=i;draw()};list.append(b)});
  const a=archive[ai];art.replaceChildren();copy.replaceChildren();let img=el('img');img.src=a[2];img.alt=a[0]+' · '+a[1];img.loading='lazy';art.append(img);
  copy.append(el('p','aw-kicker',a[1]),el('h3','',a[0]),el('p','',a[3]));let link=el('a','aw-small','Tam boyut aç ↗');link.href=a[2];copy.append(link);
 }draw();
}
root.querySelectorAll('[data-collection]').forEach(b=>b.onclick=()=>chooseCollection(b.dataset.collection));
root.querySelectorAll('[data-player]').forEach(b=>b.onclick=()=>{player=b.dataset.player;slide=0;pressed('[data-player]','player',player);renderPlayer()});
root.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>{scene=b.dataset.scene;pressed('[data-scene]','scene',scene);renderScene()});
fetch('/assets/atelier-r116/kislyak-scenes.json').then(r=>{if(!r.ok)throw Error('Kaynak yüklenemedi');return r.json()}).then(d=>{data=validateKislyakScenes(d);if(collection==='players'&&player==='kislyak'&&slide!==1)renderPlayer()}).catch(()=>{if(collection==='players'&&player==='kislyak'){$('#aw-player-content').replaceChildren(el('p','aw-small','Rol imzası yüklenemedi. Galatasaray kıyasına geçebilirsiniz.'));}});
chooseCollection('players');
