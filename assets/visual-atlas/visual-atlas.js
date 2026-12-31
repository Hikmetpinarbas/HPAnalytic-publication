(()=>{'use strict';
const root=document.querySelector('#hpa-visual-observatory');if(!root||!window.d3)return;
const d3=window.d3,$=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)],rgb={lime:'#B4FF39',orange:'#FF6B35',ink:'#F4F2EC',muted:'#8A8A93',line:'#2A2A33'};
const rm=matchMedia('(prefers-reduced-motion: reduce)');let timer=null,visible=true,lastFocus=null;
const S={mode:'shot',team:null,selected:null,sector:null,hoverSector:null,zone:1,angle:0,frame:0,playing:false,role:'kislyak',player:null,roleMetric:null};
let data,roles,events=[],shots=[],passes=[];const availableModes=new Set();
const f=(v,n=2)=>v==null?'—':Number(v).toLocaleString('tr-TR',{maximumFractionDigits:n});
const time=e=>Math.floor(e.second/60)+':'+String(e.second%60).padStart(2,'0');
const svg=d3.select($('#hpa-va-field')),label=$('#hpa-va-caption'),read=$('#hpa-va-read'),slider=$('#hpa-va-time'),rolepane=$('#hpa-va-rolepane');
const bus=()=>window.__HPA_V3_BUS__;
function clearAtlasBus(){return bus()?.select({family:S.mode,team:S.team,playerId:null,zoneId:null,eventId:null,minute:null});}
function pickAtlas(entity){return bus()?.select({family:S.mode,team:S.team,playerId:null,zoneId:null,eventId:null,minute:null,...entity});}
function tag(parent,name,attrs){const p=parent.append(name);Object.entries(attrs).forEach(([k,v])=>p.attr(k,v));return p;}
function drawPitch(){
 const g=svg.append('g').attr('class','va-pitch');
 tag(g,'rect',{x:0,y:0,width:105,height:68,rx:0,fill:'#0F0F13',stroke:'#8A8A93','stroke-width':.2});
 for(let x=0;x<105;x+=7)tag(g,'rect',{x,y:0,width:7,height:68,fill:x%14===0?'#14151A':'#0F0F13',opacity:.4});
 const l=g.append('g').attr('fill','none').attr('stroke','#8A8A93').attr('stroke-width',.18);
 tag(l,'rect',{x:0,y:0,width:105,height:68});tag(l,'line',{x1:52.5,y1:0,x2:52.5,y2:68});tag(l,'circle',{cx:52.5,cy:34,r:9.15});
 for(const x of [0,88.5])tag(l,'rect',{x,y:13.84,width:16.5,height:40.32});
 for(const x of [0,99.5])tag(l,'rect',{x,y:24.84,width:5.5,height:18.32});
 for(const x of [-2.44,105])tag(l,'rect',{x,y:30.34,width:2.44,height:7.32});
 for(const x of [11,52.5,94])tag(g,'circle',{cx:x,cy:34,r:.22,fill:'#8A8A93'});
 const dy=Math.sqrt(9.15*9.15-5.5*5.5);tag(l,'path',{d:'M16.5 '+(34-dy)+' A9.15 9.15 0 0 1 16.5 '+(34+dy)});tag(l,'path',{d:'M88.5 '+(34-dy)+' A9.15 9.15 0 0 0 88.5 '+(34+dy)});
 return svg.append('g').attr('class','va-data');
}
function schedule(){const sch=window.__AG_SCHEDULER__;if(sch?.scheduleOnce)sch.scheduleOnce('hpa-va-paint',render,{allowReducedMotion:true});else render();}
function selectEntity(e,el){
 S.selected=S.selected===e.id?null:e.id;
 lastFocus=el||document.activeElement;
 if(S.selected)pickAtlas({eventId:String(e.id)});
 else clearAtlasBus();
 schedule();
}
function interact(sel,fn,desc){
 sel.attr('tabindex',0).attr('role','button').attr('aria-label',desc)
  .on('click',(ev,d)=>{ev.stopPropagation();fn(d,ev.currentTarget)})
  .on('keydown',(ev,d)=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();fn(d,ev.currentTarget)}});
}
const originalRead=document.createElement('div');const boardRoot=document.createElement('div');boardRoot.hidden=true;read.replaceChildren(originalRead,boardRoot);
function textRead(title,body,meta){originalRead.replaceChildren();let h=document.createElement('strong');h.textContent=title;let p=document.createElement('p');p.textContent=body;let m=document.createElement('small');m.textContent=meta;originalRead.append(h,p,m);}

function shotView(g){
 const list=shots.filter(x=>x.team===S.team),limit=Number(slider.value)||list.length,n=Math.min(list.length,limit);const drawn=list.slice(0,n),current=drawn.find(x=>x.id===S.selected)||drawn.at(-1);
 if(S.selected&&!drawn.some(e=>e.id===S.selected))S.selected=null;
 const size=d3.scaleSqrt().domain([0,1]).range([0,5.3]);
 const marks=g.selectAll('g.shot').data(drawn,d=>d.id).join('g')
  .attr('class',d=>'shot va-shot-mark'+(d.outcome==='Goal'?' is-goal':''))
  .attr('transform',d=>'translate('+d.x+','+d.y+')')
  .attr('opacity',d=>S.selected&&d.id!==S.selected?.35:1)
  .attr('aria-pressed',d=>String(d.id===S.selected));
 marks.append('circle').attr('r',d=>Math.max(.6,size(d.xg||0))).attr('fill',d=>d.outcome==='Goal'?rgb.lime:'#0A0A0C').attr('fill-opacity',d=>d.outcome==='Goal'?.62:.9).attr('stroke',d=>d.outcome==='Goal'?rgb.lime:rgb.ink).attr('stroke-width',.28);
 marks.append('circle').attr('r',d=>Math.max(3.5,size(d.xg||0))).attr('fill','transparent');
 marks.append('title').text(d=>d.player+' · '+time(d)+' · xG '+f(d.xg,3));
 interact(marks,selectEntity,d=>d.player+', '+time(d)+', xG '+f(d.xg,3));
 marks.on('mouseenter',(ev,d)=>{if(!S.selected)showShot(d,drawn)}).on('mouseleave',()=>{if(!S.selected&&current)showShot(current,drawn)});
 if(current){
  tag(g,'circle',{cx:current.x,cy:current.y,r:Math.max(1.6,size(current.xg||0)+.9),fill:'none',stroke:rgb.lime,'stroke-width':.3,'stroke-dasharray':'1.2 .7',class:rm.matches?'':'va-halo','pointer-events':'none'});
  showShot(current,drawn);
 }
 label.textContent='Şut alanı xG ile orantılıdır. Yeşil: gol, içi boş: diğer sonuçlar. Koordinatlar sağlayıcının hücum yönüne normalize.';
}
function showShot(d,arr){const tot=d3.sum(arr,e=>e.xg??0),missing=arr.filter(e=>e.xg==null).length;textRead(d.player+' · '+time(d),'xG '+f(d.xg,3)+' · '+d.outcome+' | Birikimli xG '+f(tot,2),'Seçili '+arr.length+' şut; xG eksik: '+missing+' · gerçek olay koordinatı');}
function passLine(g,e,opacity,cls=''){
 const len=Math.hypot((e.ex-e.x),(e.ey-e.y));
 const ln=tag(g,'line',{x1:e.x,y1:e.y,x2:e.ex,y2:e.ey,stroke:e.complete?rgb.lime:rgb.orange,'stroke-width':.45,'stroke-linecap':'round',opacity,class:cls,'pointer-events':'none'});
 if(cls.includes('va-path')&&!rm.matches&&len>0.1)ln.style('--va-len',len.toFixed(2));
 return ln;
}

function sonarView(g){
 const list=passes.filter(e=>e.team===S.team),m=new Map();for(let z=0;z<3;z++)for(let s=0;s<12;s++)m.set(z+':'+s,[]);
 for(const e of list)m.get(e.zone+':'+e.sector).push(e);
 const r0=2.2,k=(14.5**2-r0**2)/data.max_sector_count;
 const sc=S.hoverSector||S.sector;
 if(sc){
  const evs=m.get(sc)||[];
  evs.forEach((e,idx)=>passLine(g,e,S.hoverSector&&!S.sector?.18:.28,(!rm.matches&&idx<24)?'va-path':''));
 }
 const arr=[...m].map(([key,ev])=>({key,ev,z:Number(key.split(':')[0]),s:Number(key.split(':')[1])}));
 const centers=[17.5,52.5,87.5];
 const arc=d3.arc().innerRadius(r0).outerRadius(d=>Math.sqrt(r0*r0+k*d.ev.length)).startAngle(d=>Math.PI/2+(d.s-.5)*Math.PI/6).endAngle(d=>Math.PI/2+(d.s+.5)*Math.PI/6).padAngle(.035);
 for(const [z,x] of centers.entries()){
  const u=g.append('g').attr('transform','translate('+x+',34)');
  for(const r of [r0,7,11,14.5])tag(u,'circle',{cx:0,cy:0,r,fill:'none',stroke:rgb.line,'stroke-width':.15});
  tag(u,'text',{x:0,y:-17.5,fill:rgb.muted,'font-size':2,'text-anchor':'middle'}).text(['SAVUNMA','ORTA','HÜCUM'][z]);
  tag(u,'text',{x:0,y:.7,fill:rgb.ink,'font-size':2.3,'text-anchor':'middle'}).text(d3.sum(arr.filter(v=>v.z===z),v=>v.ev.length));
  const slices=u.selectAll('path').data(arr.filter(v=>v.z===z&&v.ev.length)).join('path')
   .attr('d',arc)
   .attr('fill',d=>d.key===sc?rgb.ink:rgb.lime)
   .attr('fill-opacity',d=>sc&&sc!==d.key?.35:.82)
   .attr('stroke',rgb.line).attr('stroke-width',.12)
   .attr('class','va-sector-arc')
   .attr('aria-pressed',d=>String(d.key===S.sector));
  interact(slices,(d,el)=>{
   S.sector=S.sector===d.key?null:d.key;S.hoverSector=null;lastFocus=el;
   if(S.sector){$('#hpa-va-zone').value=String(d.z);$('#hpa-va-angle').value=String(d.s);pickAtlas({zoneId:'Z'+d.z,eventId:d.key});}
   else clearAtlasBus();
   schedule();
  },d=>['Savunma','Orta','Hücum'][d.z]+', '+(d.s*30)+' derece, '+d.ev.length+' pas');
  slices.on('pointerenter',(ev,d)=>{if(ev.pointerType!=='touch'&&!S.sector){S.hoverSector=d.key;schedule()}})
        .on('pointerleave',(ev)=>{if(ev.pointerType!=='touch'&&S.hoverSector){S.hoverSector=null;schedule()}});
  slices.append('title').text(d=>d.ev.length+' pas · '+d.s*30+'°');
 }
 const chosen=m.get(sc)||[];
 if(sc){const [z,s]=sc.split(':').map(Number);textRead(['Savunma','Orta','Hücum'][z]+' · '+s*30+'°',chosen.length+' pas · '+chosen.filter(x=>x.complete).length+' isabetli · ortalama '+f(d3.mean(chosen,x=>x.distance),1)+' m','Alt katmandaki çizgiler gerçek pas başlangıç ve bitişlerini birleştirir; takip verisi değildir.');}
 else textRead('Üç bölge · 36 yön dilimi',list.length+' gerçek pas · alan ölçeği tüm takımlarda ortak','Bir sektör seç; aynı saha üzerinde o dilimdeki gerçek pas vektörleri açılır.');
 label.textContent='Alan ∝ pas sayısı, r = √(r₀²+k·n), 12 × 30°; sağa doğru 0°. Takım başına hücum yönü normalize.';
}

function sequenceView(g){
 const list=passes.filter(e=>e.team===S.team),i=Math.min(Math.max(0,Number(slider.value)-1),list.length-1),current=list[i];if(!current)return;
 const prev=list.slice(Math.max(0,i-5),i);
 prev.forEach((e,j)=>passLine(g,e,.12+.065*j));
 passLine(g,current,1,rm.matches?'':'va-path');
 const filled=current.complete?rgb.lime:rgb.orange;
 tag(g,'circle',{cx:current.x,cy:current.y,r:1.25,fill:'#0A0A0C',stroke:filled,'stroke-width':.4});
 tag(g,'circle',{cx:current.ex,cy:current.ey,r:1.4,fill:filled,stroke:'#0A0A0C','stroke-width':.2});
 if(!rm.matches)tag(g,'circle',{cx:current.ex,cy:current.ey,r:2.6,fill:'none',stroke:filled,'stroke-width':.25,class:'va-halo','pointer-events':'none'});
 tag(g,'text',{x:current.x,y:Math.max(3,current.y-2.7),fill:rgb.ink,'font-size':2.25,'text-anchor':current.x>80?'end':'start'}).text(current.player.split(' ').at(-1));
 textRead(time(current)+' · '+current.player,(current.recipient?'→ '+current.recipient+' · ':'')+f(current.distance,1)+' m · '+(current.complete?'İsabetli':'İsabetsiz'),(i+1)+'/'+list.length+' gözlenen pas; önceki beş pas soluk. Gerçek oyuncu rotası veya kesintisiz oyun yok.');
 label.textContent='Olay dizisi, zaman atlamaları korunur. Animasyon yalnız pasın kayda geçmiş başlangıç/bitiş hattını vurgular.';
}

function roleView(){
 rolepane.replaceChildren();const k=roles.kislyak,st=roles.stopers.comparison;
 const controls=document.createElement('div');controls.className='va-role-tabs';
 for(const [id,title] of [['kislyak','Kislyak / rol havuzu'],['stopers','Dört stoper']]){
  let b=document.createElement('button');b.type='button';b.textContent=title;b.setAttribute('aria-pressed',String(S.role===id));
  b.onclick=()=>{S.role=id;S.player=null;S.roleMetric=null;pickAtlas({playerId:id});schedule()};controls.append(b);
 }
 rolepane.append(controls);
 if(S.role==='kislyak'){
  const groups=[['BAĞLANTI',['passes','progressive','progressive_accurate']],['ÜRETİM',['box_passes','passes_for_shot','expected_assists']],['BEDEL',['ball_losses','defensive_duel_accuracy','interceptions']]];
  const grid=document.createElement('div');grid.className='va-role-grid';
  if(S.roleMetric)grid.dataset.hasSelection='true';
  for(const [head,keys] of groups){
   const block=document.createElement('section');const h=document.createElement('h3');h.textContent=head;block.append(h);
   for(const key of keys){
    const m=k.metrics.find(v=>v.metric===key);if(!m)continue;
    let b=document.createElement('button');b.type='button';b.className='va-role-metric';
    const isSel=S.roleMetric===key;
    b.setAttribute('aria-pressed',String(isSel));
    if(isSel)b.dataset.selected='true';
    const n=document.createElement('span');n.textContent=({passes:'Pas',progressive:'İlerletici pas',progressive_accurate:'İsabetli ilerletici pas',box_passes:'Ceza alanına pas',passes_for_shot:'Şut pası',expected_assists:'Beklenen asist',ball_losses:'Top kaybı',defensive_duel_accuracy:'Kazanılan savunma ikili mücadele %',interceptions:'Pas arası'})[key];
    const v=document.createElement('strong');v.textContent=f(m.kislyak);
    const adverse=key==='ball_losses'?m.kislyak>m.cohort_median:m.kislyak<m.cohort_median;
    v.style.color=adverse?rgb.orange:rgb.lime;
    const bar=document.createElement('span');bar.className='va-role-bar';
    const rankPct=Math.max(8,Math.min(100,Math.round(((m.valid_n-m.rank_descending+1)/Math.max(1,m.valid_n))*100)));
    bar.innerHTML='<i style="width:'+rankPct+'%;background:'+(adverse?rgb.orange:rgb.lime)+'"></i>';
    const small=document.createElement('small');small.textContent='Medyan '+f(m.cohort_median)+' · '+m.rank_descending+'/'+m.valid_n;
    b.append(n,v,bar,small);
    const showM=()=>textRead(n.textContent+' · '+f(m.kislyak),'Rol havuzu medyanı '+f(m.cohort_median)+' · sıra (yüksek değerden) '+m.rank_descending+'/'+m.valid_n,'SportsBase · '+m.provider_metric+' · '+m.unit+' · kaynak hücre '+m.cell+' · betimsel, rol uyumu öngörüsü değil.');
    b.onclick=()=>{S.roleMetric=S.roleMetric===key?null:key;lastFocus=b;if(S.roleMetric){pickAtlas({playerId:'kislyak',eventId:key});showM();}else clearAtlasBus();schedule()};
    b.onmouseenter=()=>{if(!S.roleMetric)showM()};
    block.append(b);
   }
   grid.append(block);
  }
  rolepane.append(grid);
  if(!S.roleMetric)textRead('Matvey Kislyak · 28 oyunculuk rol havuzu','Pas üretimi, şut hazırlığı ve top kaybı/ikili mücadele dengesi. Metrik üzerine dokunarak kanıtı aç.','Saha konumu değil; 27.12.2026 tarihli sağlayıcı kayıtları. Farklı lig ve zaman örnekleri nedensel değil.');
 }else{
  const buttons=document.createElement('div');buttons.className='va-role-tabs';const names=Object.keys(st);S.player=S.player||names[0];
  for(const name of names){const b=document.createElement('button');b.type='button';b.textContent=name;b.setAttribute('aria-pressed',String(name===S.player));b.onclick=()=>{S.player=name;pickAtlas({playerId:name});schedule()};buttons.append(b)}
  rolepane.append(buttons);
  const p=st[S.player],grid=document.createElement('div');grid.className='va-role-grid';
  for(const [head,keys] of [['OYUN KURULUMU',['Passes','Progressive passes','Progressive passes accurate']],['SAVUNMA',['Defensive challenges','Interceptions','Defensive challenges won, %']],['HAVA',['Aerial challenges','Aerial challenges won, %']]]){
   let block=document.createElement('section'),h=document.createElement('h3');h.textContent=head;block.append(h);
   for(const key of keys){let m=p.metrics[key];if(!m)continue;let b=document.createElement('div');b.className='va-role-metric';let span=document.createElement('span');span.textContent=({'Passes':'Pas','Progressive passes':'İlerletici pas','Progressive passes accurate':'İsabetli ilerletici pas','Defensive challenges':'Savunma ikili mücadelesi','Interceptions':'Pas arası','Defensive challenges won, %':'Kazanılan savunma ikili mücadele %','Aerial challenges':'Hava topu mücadelesi','Aerial challenges won, %':'Kazanılan hava mücadelesi %'})[key]||key;let v=document.createElement('strong');v.textContent=f(m.per90??m.value??m.percent??null);b.append(span,v);block.append(b)}
   grid.append(block);
  }
  rolepane.append(grid);textRead(S.player+' · '+p.role,p.minutes+' dakika · '+p.season_label,'Kaynak sezon etiketleri farklı; aynı rekabet seviyesi varsayılmaz. SportsBase kıyas tablosu, fiziksel saha konumu yok.');
 }
}

function render(){if(!availableModes.has(S.mode))return;$$('[data-va-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vaMode===S.mode)));$('#hpa-va-team').hidden=S.mode==='roles';$('#hpa-va-timeline').hidden=!['shot','sequence'].includes(S.mode);$('#hpa-va-sonar').hidden=S.mode!=='sonar';$('#hpa-va-figure').hidden=S.mode==='roles';rolepane.hidden=S.mode!=='roles';if(S.mode==='roles'){roleView();return}
 svg.selectAll('*').remove();const g=drawPitch();if(S.mode==='shot')shotView(g);else if(S.mode==='sonar')sonarView(g);else sequenceView(g);
}
function stop(){S.playing=false;if(timer)clearTimeout(timer);timer=null;$('#hpa-va-play').textContent='Oynat';$('#hpa-va-play').setAttribute('aria-pressed','false')}
function resetTime(){if(!data){S.selected=null;S.sector=null;S.hoverSector=null;S.roleMetric=null;stop();return;}let list=(S.mode==='shot'?shots:passes).filter(e=>e.team===S.team);slider.max=String(list.length);slider.min='1';slider.value=S.mode==='shot'?String(list.length):'1';S.selected=null;S.sector=null;S.hoverSector=null;S.roleMetric=null;stop()}
function clearAll(restoreFocus=false){
 S.selected=null;S.sector=null;S.hoverSector=null;S.roleMetric=null;stop();clearAtlasBus();schedule();
 if(restoreFocus){const target=lastFocus&&root.contains(lastFocus)?lastFocus:$('#hpa-va-clear');target?.focus({preventScroll:true});}
}
function tick(){if(!S.playing||!visible||document.hidden||rm.matches){stop();return}if(+slider.value>=+slider.max){stop();return}slider.value=String(+slider.value+1);S.selected=null;clearAtlasBus();schedule();timer=setTimeout(tick,S.mode==='shot'?850:430)}

$$('[data-va-mode]').forEach(b=>b.addEventListener('click',()=>{if(!availableModes.has(b.dataset.vaMode))return;S.mode=b.dataset.vaMode;resetTime();clearAtlasBus();schedule()}));
$('#hpa-va-team').addEventListener('change',e=>{S.team=e.target.value;resetTime();clearAtlasBus();schedule()});
slider.addEventListener('input',()=>{stop();S.selected=null;clearAtlasBus();schedule()});
$('#hpa-va-play').addEventListener('click',()=>{if(S.playing){stop();return}if(rm.matches)return;if(+slider.value>=+slider.max)slider.value='1';S.selected=null;clearAtlasBus();S.playing=true;$('#hpa-va-play').textContent='Duraklat';$('#hpa-va-play').setAttribute('aria-pressed','true');schedule();timer=setTimeout(tick,430)});
for(const [id,dir] of [['#hpa-va-prev',-1],['#hpa-va-next',1]])$(id).addEventListener('click',()=>{stop();slider.value=String(Math.max(+slider.min,Math.min(+slider.max,+slider.value+dir)));S.selected=null;clearAtlasBus();schedule()});
for(const id of ['#hpa-va-zone','#hpa-va-angle'])$(id).addEventListener('change',()=>{S.sector=$('#hpa-va-zone').value+':'+$('#hpa-va-angle').value;pickAtlas({zoneId:'Z'+S.sector.split(':')[0],eventId:S.sector});schedule()});
$('#hpa-va-clear').addEventListener('click',()=>clearAll(true));
$('#hpa-va-field').addEventListener('click',()=>{if(S.selected||S.sector)clearAll(false)});
root.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();clearAll(true)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});window.addEventListener('pagehide',stop,{once:true});rm.addEventListener('change',()=>{stop();$('#hpa-va-play').disabled=rm.matches});
if('IntersectionObserver' in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(!visible)stop()},{threshold:.02}).observe(root);
function availability(events,roles){
 const e=events?.schema==='hpa.atlas.research.v1'&&events.publication_authorized===false&&Array.isArray(events.events)&&Array.isArray(events.teams)&&events.teams.length>0;
 const r=roles?.schema==='hpa.atlas.role_evidence.v1'&&roles.publication_authorized===false&&Array.isArray(roles.kislyak?.metrics)&&roles.stopers?.comparison;
 return {events:!!e,roles:!!r,modes:[...(e?['shot','sonar','sequence']:[]),...(r?['roles']:[])]};
}
const boardModule=import('/assets/visual-atlas/evidence-board.mjs');
async function localReviewJson(path){
 try{const mod=await boardModule;const res=await fetch(path);if(!res.ok)return null;return await mod.parsePinned(await res.arrayBuffer(),path.endsWith('reference-events.json')?mod.SOURCE_PINS.events:mod.SOURCE_PINS.roles);}catch{return null;}
}
Promise.all([localReviewJson('/assets/visual-atlas/reference-events.json'),localReviewJson('/assets/visual-atlas/role-evidence.json')]).then(([d,k])=>{
 const a=availability(d,k);if(a.events){data=d;events=d.events;shots=events.filter(e=>e.kind==='shot');passes=events.filter(e=>e.kind==='pass');S.team=d.teams[0];for(const t of d.teams){const o=document.createElement('option');o.value=t;o.textContent=t;$('#hpa-va-team').append(o);}}
 if(a.roles)roles=k;
 a.modes.forEach(m=>availableModes.add(m));
 for(const b of $$('[data-va-mode]')){b.disabled=!availableModes.has(b.dataset.vaMode);b.hidden=b.disabled;}
 if(!availableModes.size){
   for(const id of ['#hpa-va-team','#hpa-va-timeline','#hpa-va-sonar','#hpa-va-figure','#hpa-va-rolepane','#hpa-va-clear'])$(id).hidden=true;
   textRead('Veri incelemesi bekleniyor','Yetkili veri kaynağı olmadan grafik gösterilmez.','HOLD');root.dataset.ready='false';return;
 }
 if(!availableModes.has(S.mode))S.mode=a.modes[0];
 $('#hpa-va-play').disabled=rm.matches;resetTime();schedule();
 root.dataset.ready='true';root.dataset.availableModes=a.modes.join(',');
 boardModule.then(mod=>{const board=mod.mountEvidenceBoard(boardRoot);const receive=sel=>{const payload=mod.interpretSelection(sel,data,roles,mod.SOURCE_PINS);const show=!!mod.normalize(payload).evidence;boardRoot.hidden=!show;originalRead.hidden=show;show?board.update(payload):board.reset();};const unsubscribe=bus()?.subscribe(receive);receive(bus()?.getState());window.addEventListener('pagehide',()=>{unsubscribe?.();board.destroy();},{once:true});}).catch(()=>{boardRoot.hidden=true;originalRead.hidden=false;});
}).catch(()=>textRead('Veri yüklenmedi','Doğrulanmış veri paketi bulunmadan grafik çizilmez.','HOLD'));
})();
