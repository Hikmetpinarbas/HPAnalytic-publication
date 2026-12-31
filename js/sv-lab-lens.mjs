/* DeepSeek interaction contract, additive physical binding for Claude's unchanged
   sonar1 and Günebakan SVG marks. No renderer, no new global bus, no new data. */
import {a as bus,n as yukle} from './p-VG7RWH6I.js';
const root=document.getElementById('levha');
if(root){
const tip=document.createElement('div');tip.className='sv-graph-tip';tip.id='sv-graph-tip';tip.setAttribute('role','tooltip');tip.hidden=true;document.body.append(tip);
const summary=document.getElementById('oku');if(summary)summary.setAttribute('aria-live','polite');
let D=null,marks=[],groups=new Map(),family=null,pending=null,alive=true;
const clearHover=()=>{marks.forEach(n=>n.removeAttribute('data-sv-hover'));root.querySelectorAll('[data-sv-zone-hover]').forEach(n=>n.removeAttribute('data-sv-zone-hover'));tip.hidden=true;tip.textContent=''};
const active=()=>document.querySelector('.aile button[aria-pressed="true"]')?.dataset.f;
const zoneOk=z=>/^Z[1-6][1-3]$/.test(z);
function bind(){
 clearHover();marks=[];groups=new Map();family=active();root.removeAttribute('data-sv-lens');
 if(!D||root.dataset.state!=='CANLI'||!['sonar1','gunebakan'].includes(family))return;
 const state=bus.getState(),team=state.team;if(!['01','02'].includes(team)||state.scope!=='SYNTH_'+team)return;
 const svg=root.querySelector('svg>g');if(!svg)return;
 for(const o of D.olay)if(o[1]===team&&o[4]==='p'&&zoneOk(o[11])){if(!groups.has(o[11]))groups.set(o[11],[]);groups.get(o[11]).push(o)}
 const bindings=[];
 if(family==='gunebakan'){
  const nodes=[...svg.querySelectorAll('circle.o')];let i=0;
  for(const [z,rows] of groups){const ordered=[...rows].sort((a,b)=>b[10]-a[10]);const cx=(+z[1]-.5)*17.5,cy=(+z[2]-.5)*68/3;
   for(let j=0;j<ordered.length;j++){const n=nodes[i++],r=1.42*Math.sqrt(j+.5),a=j*2.399963;if(!n||Math.abs(Number(n.getAttribute('cx'))-(cx+r*Math.cos(a)))>1e-6||Math.abs(Number(n.getAttribute('cy'))-(cy+r*Math.sin(a)))>1e-6||Number(n.getAttribute('r'))!==.92)return;bindings.push([n,z,ordered[j][0]])}
  }if(i!==nodes.length)return;
 }else{
  const buckets=new Map();for(const [z,rows] of groups){const counts=Array(12).fill(0);for(const o of rows){const a=(Math.atan2(o[9]-o[7],o[8]-o[6])*180/Math.PI+375)%360/30|0;counts[a]++}buckets.set(z,counts)}
  const max=Math.max(...[...buckets.values()].flat()),nodes=[...svg.querySelectorAll('path')];let i=0;
  for(const [z,counts] of buckets){const cx=(+z[1]-.5)*17.5,cy=(+z[2]-.5)*68/3;counts.forEach((v,j)=>{if(!v)return;const r=10.4*Math.sqrt(v/max),a=j*Math.PI/6,k=Math.PI/12-.03,P=q=>`${cx+r*Math.cos(q)} ${cy+r*Math.sin(q)}`;const n=nodes[i++];const expected=`M${cx} ${cy}L${P(a-k)}A${r} ${r} 0 0 1 ${P(a+k)}Z`;if(n&&n.getAttribute('d')===expected)bindings.push([n,z,null]);})}
  if(i!==nodes.length||bindings.length!==nodes.length)return;
 }
 if(!bindings.length)return;
 bindings.forEach(([n,z,e])=>{n.dataset.svZone=z;if(e)n.dataset.svEvent=e;marks.push(n)});
 root.dataset.svLens='READY_TEST_ONLY';
 root.querySelectorAll('.bolgeler [data-z]').forEach(n=>n.setAttribute('aria-pressed',String(state.zoneId===n.dataset.z)));
 if(pending){const n=[...root.querySelectorAll('.bolgeler [data-z]')].find(b=>b.dataset.z===pending);pending=null;if(n&&document.activeElement===document.body)n.focus({preventScroll:true})}
}
function preview(target,e){
 if(root.dataset.svLens!=='READY_TEST_ONLY'||!target||!zoneOk(target.dataset.z))return;
 const z=target.dataset.z,rows=groups.get(z)||[],known=rows.filter(o=>o[10]===0||o[10]===1),complete=known.filter(o=>o[10]===1).length;
 clearHover();target.dataset.svZoneHover='true';marks.forEach(n=>{if(n.dataset.svZone===z)n.dataset.svHover='true'});
 tip.textContent=`${z} · ${rows.length} pas · ${complete}/${known.length} bilinen tamamlanma · SENTETİK`;tip.hidden=false;
 const rect=target.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight,x=e?.clientX??rect.left+rect.width/2,y=e?.clientY??rect.top;
 tip.style.left=Math.max(8,Math.min(innerWidth-w-8,x+12))+'px';tip.style.top=Math.max(8,Math.min(innerHeight-h-8,y+12))+'px';
}
const getHit=e=>e.target.closest?.('.bolgeler [data-z]');
function over(e){const hit=getHit(e);if(hit&&root.contains(hit)&&e.pointerType!=='touch')preview(hit,e)}
function out(e){const hit=getHit(e);if(hit&&!hit.contains(e.relatedTarget))clearHover()}
function focus(e){const hit=getHit(e);if(hit){preview(hit);hit.setAttribute('aria-describedby',tip.id)}}
function blur(e){const hit=getHit(e);if(hit){hit.removeAttribute('aria-describedby');clearHover()}}
function click(e){const hit=getHit(e);if(hit&&document.activeElement===hit)pending=hit.dataset.z}
function key(e){if(e.key==='Escape'&&root.contains(document.activeElement)){const z=bus.getState().zoneId;if(zoneOk(z))pending=z;clearHover()}}
root.addEventListener('pointerover',over);root.addEventListener('pointerout',out);root.addEventListener('focusin',focus);root.addEventListener('focusout',blur);root.addEventListener('click',click,true);root.addEventListener('keydown',key,true);
const mo=new MutationObserver(bind);mo.observe(root,{childList:true,attributes:true,attributeFilter:['data-state']});
try{D=await yukle('mac');if(D.olay.length!==562||new Set(D.olay.map(o=>o[0])).size!==562)throw Error('SOURCE_ID_MISMATCH');if(alive)bind()}catch{root.dataset.svLens='HOLD';clearHover()}
addEventListener('pagehide',()=>{alive=false;mo.disconnect();clearHover();tip.remove();root.removeEventListener('pointerover',over);root.removeEventListener('pointerout',out);root.removeEventListener('focusin',focus);root.removeEventListener('focusout',blur);root.removeEventListener('click',click,true);root.removeEventListener('keydown',key,true)},{once:true});
}

