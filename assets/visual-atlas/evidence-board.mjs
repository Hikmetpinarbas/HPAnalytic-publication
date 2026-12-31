/** HPAnalytic evidence reader. DeepSeek structure adapted. No selection store or rAF. */
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const txt=x=>typeof x==='string'&&x.trim()?x.trim():null;
const num=x=>typeof x==='number'&&Number.isFinite(x)?x:null;
const fmt=x=>typeof x==='number'?x.toLocaleString('tr-TR',{maximumFractionDigits:3}):String(x);
const fields=['value','unit','sample','denominator','period'];
const familyNames={shot:'Şut kanıtı',sonar:'Pas Sonar kanıtı',roles:'Rol kanıtı',sequence:'Olay dizisi'};
export function normalizeRecord(d){
  if(!isObj(d)||d.available!==true||!txt(d.entity)||num(d.value)===null||!txt(d.unit)||!txt(d.sample)||!txt(d.denominator)||!txt(d.period))return null;
  return Object.freeze({entity:d.entity,value:d.value,unit:d.unit,sample:d.sample,denominator:d.denominator,period:d.period,note:txt(d.note)});
}
export function normalize(payload){
  const p=isObj(payload)?payload:{};
  const test=p.test_only===true;
  // Strict flags, source cannot be inferred. Never carry previous record values.
  const valid=test|| (p.publication_authorized===false&&typeof p.source_sha256==='string'&&/^[a-f0-9]{64}$/.test(p.source_sha256)&&txt(p.source));
  return {test,title:txt(p.title)||'Grafiği okuyun',question:txt(p.question)||'Grafikte bir öğe seçin.',source:valid?txt(p.source):null,source_sha256:valid?p.source_sha256:null,method:valid?txt(p.method):null,steps:valid&&Array.isArray(p.steps)?p.steps.map(txt).filter(Boolean).slice(0,3):[],evidence:valid?normalizeRecord(p.evidence):null,counter:valid?normalizeRecord(p.counter):null};
}
const base=(family,source,hash)=>({title:familyNames[family]||'Kanıt levhası',source,source_sha256:hash,publication_authorized:false});
export function interpretSelection(sel,events,roles,hashes){
  if(!isObj(sel)||!sel.family||!sel.eventId||!sel.scope||!sel.team)return null;
  if(sel.family==='sonar'&&events?.schema==='hpa.atlas.research.v1'&&events.publication_authorized===false&&events.teams.includes(sel.team)){
    if(!/^[0-2]:([0-9]|1[01])$/.test(sel.eventId))return null;
    const [z,s]=sel.eventId.split(':').map(Number);
    if(sel.zoneId&&sel.zoneId!=='Z'+z)return null;
    const all=events.events.filter(e=>e.kind==='pass'&&e.team===sel.team&&[e.x,e.y,e.ex,e.ey].every(x=>num(x)!==null)&&typeof e.complete==='boolean');
    const subset=all.filter(e=>e.zone===z&&e.sector===s);
    if(!subset.length)return null;
    const completed=subset.filter(e=>e.complete).length;
    const entity=['Savunma','Orta','Hücum'][z]+' · '+s*30+'°';
    const common={entity,unit:'pas',sample:subset.length+' geçerli pas',denominator:subset.length+' dilim pası',period:events.match,available:true};
    return {...base('sonar',events.source,hashes.events),question:'Seçili dilimdeki pasların sonucu ne?',method:'Sağlayıcının 105×68 m normalize başlangıç/bitiş kaydı. Sektör 30°. Tracking veya saha kontrolü değildir.',steps:['Sektör alanı pas adedini temsil eder.','Seçili dilimde isabetli ve isabetsiz pasları ayır.','Yüzde yorumunda aynı dilimin paydasını esas al.'],evidence:{...common,value:completed,note:'İsabetli pas sayısı.'},counter:{...common,value:subset.length-completed,note:'İsabetsiz pas sayısı; neden veya risk bağlamı çıkarılamaz.'}};
  }
  if(sel.family==='shot'&&events?.schema==='hpa.atlas.research.v1'&&events.publication_authorized===false){
    const d=events.events.find(e=>e.kind==='shot'&&e.team===sel.team&&e.id===sel.eventId);
    if(!d||num(d.xg)===null||d.xg<0||d.xg>1)return null;
    return {...base('shot',events.source,hashes.events),question:'Seçilen şutun sağlayıcı xG değeri nedir?',method:'Model sağlayıcısının olay bazındaki gol olasılığı. Şut sonucu, olasılık ve nedensellik farklıdır.',steps:['Şut işaretini seç.','xG ve gerçekleşen sonucu ayrı oku.','Tek şutun oyuncu kalitesi hakkında hüküm vermediğini hatırla.'],evidence:{entity:d.player,available:true,value:d.xg,unit:'xG',sample:'1 şut',denominator:'1 olay',period:events.match,note:'Gerçekleşen sonuç: '+String(d.outcome||'Belirtilmemiş')},counter:null};
  }
  if(sel.family==='roles'&&sel.playerId==='kislyak'&&roles?.schema==='hpa.atlas.role_evidence.v1'&&roles.publication_authorized===false){
    const m=roles.kislyak.metrics.find(v=>v.metric===sel.eventId);
    if(!m||num(m.kislyak)===null||num(m.cohort_median)===null||num(m.valid_n)===null||m.valid_n<1||!['per90','percent'].includes(m.unit))return null;
    const unit=m.unit==='per90'?'90 kaynak dakikası başına':'%';
    return {...base('roles','SportsBase · rol havuzu',hashes.roles),question:m.provider_metric+' rol havuzunda nasıl konumlanıyor?',method:'Aynı sağlayıcı kesiti; rakip, skor durumu ve topa sahip olma düzeltmesi yok. Ortanca karşılaştırma bağlamıdır, bağımsız karşı kanıt değildir.',steps:['Ölçü birimini kontrol et.','Oyuncu ile rol havuzu ortancasını aynı ölçekte oku.','Karşılaştırmayı transfer tahmini olarak yorumlama.'],evidence:{entity:'Matvey Kislyak',value:m.kislyak,unit,sample:m.valid_n+' geçerli rol oyuncusu',denominator:m.unit==='per90'?'90 kaynak dakikası':'Sağlayıcı metrik paydası; ham adet bu kayıtta yok',period:'27.12.2026',note:'Rol havuzu ortancası: '+fmt(m.cohort_median)+' · sıra: '+m.rank_descending+'/'+m.valid_n,available:true},counter:null};
  }
  return null;
}
function el(doc,tag,cls,text){const n=doc.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
export function mountEvidenceBoard(root,{bus,resolve}={}){
  if(!root||root.dataset.hpEvbMounted==='true')throw Error('one mounted board per root');
  root.dataset.hpEvbMounted='true';root.classList.add('hp-evb');
  const doc=root.ownerDocument,make=(tag,cls,s)=>el(doc,tag,cls,s);
  const kicker=make('p','hp-evb-kicker','KANIT LEVHASI');const title=make('h2','hp-evb-title');const question=make('p','hp-evb-question');
  const toggle=make('div','hp-evb-toggle');toggle.setAttribute('role','group');toggle.setAttribute('aria-label','Kanıt türü');
  const a=make('button','','Kanıt'),b=make('button','','Karşı Kanıt');a.type=b.type='button';toggle.append(a,b);
  const status=make('p','hp-evb-status');status.setAttribute('role','status');
  const panel=make('div','hp-evb-panel');const entity=make('h3','hp-evb-entity');const dl=make('dl','hp-evb-metrics');const note=make('p','hp-evb-note');panel.append(entity,dl,note);
  const steps=make('ol','hp-evb-steps');const detail=make('details','hp-evb-detail');const summary=make('summary','', 'Yöntem ve kaynak');const method=make('p'),source=make('p'),sha=make('p','hp-evb-sha');detail.append(summary,method,source,sha);
  root.replaceChildren(kicker,title,question,toggle,status,panel,steps,detail);
  let view=normalize(null),mode='evidence',unsubscribe=null; // Render projection only; no graph selection ID/store.
  function paint(){
    root.dataset.mode=mode;root.dataset.testOnly=String(view.test);kicker.textContent=view.test?'TEST_ONLY · KANIT LEVHASI':'KANIT LEVHASI · İNCELEME';
    title.textContent=view.title;question.textContent=view.question;
    a.setAttribute('aria-pressed',String(mode==='evidence'));b.setAttribute('aria-pressed',String(mode==='counter'));b.disabled=!view.counter;
    const d=view[mode];panel.hidden=!d;status.hidden=!!d;status.textContent=d?'':'HOLD · Doğrulanmış kanıt seçilmedi.';
    dl.replaceChildren();entity.textContent=d?.entity||'';note.textContent=d?.note||'';note.hidden=!d?.note;
    if(d){for(const [i,key] of fields.entries()){const dt=make('dt','',['Değer','Birim','Örneklem','Payda','Dönem'][i]),dd=make('dd','',fmt(d[key]));dl.append(dt,dd)}}
    steps.replaceChildren(...view.steps.map(t=>make('li','',t)));steps.hidden=!view.steps.length;
    detail.hidden=!(view.method||view.source);method.textContent=view.method||'';source.textContent=view.source||'';sha.textContent=view.source_sha256?'SHA-256 '+view.source_sha256:'';
  }
  function update(p){view=normalize(p);mode='evidence';detail.open=false;paint();}
  function reset(){update(null);}
  function switchTo(v){if(v==='counter'&&!view.counter)return;mode=v;paint();}
  a.addEventListener('click',()=>switchTo('evidence'));b.addEventListener('click',()=>switchTo('counter'));
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&detail.open){detail.open=false;e.preventDefault();e.stopPropagation();summary.focus();}}); // Existing graph host handles Escape selection.
  if(bus&&typeof bus.subscribe==='function'&&typeof resolve==='function'){const receive=s=>{try{update(resolve(s))}catch{reset()}};unsubscribe=bus.subscribe(receive);receive(bus.getState());}else reset();
  return {update,reset,destroy(){unsubscribe?.();root.replaceChildren();delete root.dataset.hpEvbMounted;}};
}

export const SOURCE_PINS=Object.freeze({events:'1d5a7102288fa565268e88948c00683df1caeaacf3c344da13746b7ea7258692',roles:'d7c200d11b2a6b58e4b5fe4345aa38e2c19894ce9bf095cd2393df6afc40d8b8'});
export async function parsePinned(bytes,expected){
  const actual=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
  if(actual!==expected)throw Error('SOURCE_SHA_MISMATCH');
  return JSON.parse(new TextDecoder().decode(bytes));
}
export async function loadPinnedAtlas(base='/assets/visual-atlas/'){
  const url=new URL(base,location.href);if(url.origin!==location.origin)throw Error('LOCAL_ONLY');
  const read=async(name,pin)=>{const response=await fetch(new URL(name,url));if(!response.ok)throw Error('SOURCE_MISSING');return parsePinned(await response.arrayBuffer(),pin)};
  const [events,roles]=await Promise.all([read('reference-events.json',SOURCE_PINS.events),read('role-evidence.json',SOURCE_PINS.roles)]);
  return {events,roles,hashes:SOURCE_PINS};
}
