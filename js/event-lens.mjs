// The exact same bundled V3 bus used by mac.js; no new bus or geometry calculations.
import {a as bus,n as yukle,h as takimSec,i as sec} from './p-VG7RWH6I.js';
const root=document.querySelector('[data-synthesis-lens]');
if(root){const sel=root.querySelector('select'), headline=root.querySelector('strong'), note=root.querySelector('.lens-note');
const kind={p:'pas',s:'şut',k:'kazanım',y:'kayıp'};
const result={0:'tamamlanmadı',1:'tamamlandı',2:'kurtarıldı',3:'gol',4:'isabetsiz',9:'sonuç belirtilmemiş'};
try{
 const D=await yukle('mac'),events=D.olay,byId=new Map(events.map(e=>[e[0],e]));
 if(events.length!==562||byId.size!==562)throw Error('OLAY_KIMLIGI_UYUSMUYOR');
 let optionKey='';
 function selectEvent(id){
  const e=byId.get(id);if(!e)return;
  const s=bus.getState();if(s.team!==e[1]||s.scope!=='SYNTH_'+e[1])takimSec(e[1]);
  const now=bus.getState();const zoneMatches=!now.zoneId||now.zoneId===e[11],minuteMatches=now.minute===null||Math.min(5,e[3]/15|0)*15===now.minute;sec({eventId:e[0],zoneId:zoneMatches?now.zoneId:null,minute:minuteMatches?now.minute:null});
 }
 function paint(s){
  const team=s.team||'01', id=s.eventId;
  const filtered=events.filter(e=>e[1]===team&&(!s.zoneId||e[11]===s.zoneId)&&(s.minute===null||Math.min(5,e[3]/15|0)*15===s.minute));
  const key=team+'|'+s.zoneId+'|'+s.minute;
  if(key!==optionKey){
   optionKey=key;const first=new Option('Olay seç ('+filtered.length+')','');sel.replaceChildren(first,...filtered.map(e=>new Option(e[3]+'. dk · '+(kind[e[4]]||e[4])+' · '+e[0],e[0])));
  }
  const e=byId.get(id);root.dataset.team=e?.[1]||team;
  root.querySelectorAll('[data-lens-team]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lensTeam===team)));
  if(e){headline.textContent=e[3]+'. dakika · '+(kind[e[4]]||e[4]);note.textContent='Takım '+e[1]+' · '+(result[e[10]]||'sonuç belirtilmemiş')+' · '+e[0]+' · başlangıç '+Number(e[6]).toFixed(1)+' × '+Number(e[7]).toFixed(1)+' m';sel.value=e[0];}
  else{headline.textContent=filtered.length+' gözlem';note.textContent='Takım '+team+' · '+(s.zoneId||'tüm bölgeler')+' · '+(s.minute===null?'tüm zaman':s.minute+'–'+(s.minute+15)+"'")+' · sentetik deneme';sel.value='';}
  root.dataset.revision=String(s.revision);
 }
 root.querySelectorAll('[data-lens-team]').forEach(b=>b.addEventListener('click',()=>takimSec(b.dataset.lensTeam)));
 sel.addEventListener('change',()=>{if(sel.value)selectEvent(sel.value);else sec({eventId:null})});
 // Pointer selection on existing timeline; 44px controls and select supply the accessible alternative.
 document.getElementById('dakika')?.addEventListener('click',e=>{const id=e.target.closest('[data-id]')?.dataset.id;if(id)selectEvent(id)});
 const unsub=bus.subscribe(paint);paint(bus.getState());root.dataset.state='READY_TEST_ONLY';addEventListener('pagehide',unsub,{once:true});
}catch(e){root.dataset.state='HOLD';headline.textContent='HOLD · Kaynak doğrulanamadı';note.textContent=e.message;sel.disabled=true;root.querySelectorAll('button').forEach(b=>b.disabled=true)}
}
