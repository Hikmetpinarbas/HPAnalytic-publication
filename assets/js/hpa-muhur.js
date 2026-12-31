/* Mührü interactive chart: aggregate-only D3 selection. No RAF, no D3 timer. */
(()=>{'use strict';
const D=window.d3;
const SHA='12133deb92d14dce5a73c289270d95d1e7b4f2fcfc4d7333b52ada88b6deea5f';
const fmt=(c)=>c.n? (c.rate*100).toFixed(0)+'%':'—';
const pct=(v)=>Math.round(v*100)+'%';
function validate(d){
 if(d.schema!=='hpa.graphics.mucadele-muhru.v1'||d.source_sha256!==SHA||'publication_authorized' in d||d.n!==278||d.nx!==6||d.ny!==3||!Array.isArray(d.panels)||d.panels.length!==2||d.min_n_display!==5)throw Error('aggregate contract');
 let num=0;for(const p of d.panels){if(typeof p.team!=='string'||p.cells.length!==18)throw Error('panel');let w=0,f=0;const keys=new Set;for(const c of p.cells){let k=c.i+':'+c.j;if(keys.has(k)||!Number.isInteger(c.i)||!Number.isInteger(c.j)||c.i<0||c.i>=6||c.j<0||c.j>=3||!Number.isInteger(c.w)||!Number.isInteger(c.f)||c.w<0||c.f<0||c.n!==c.w+c.f||c.rate!==(c.n?c.w/c.n:null))throw Error('cell');keys.add(k);w+=c.w;f+=c.f}if(w!==p.win||f!==p.fail)throw Error('panel sum');num+=w+f}if(num!==d.n)throw Error('total');return d
}
function lines(svg){
 const g=svg.append('g').attr('fill','none').attr('stroke','#55555D').attr('stroke-width',.4);
 g.append('rect').attr('width',105).attr('height',68);g.append('path').attr('d','M52.5 0V68 M0 13.84H16.5V54.16H0 M105 13.84H88.5V54.16H105 M0 24.84H5.5V43.16H0 M105 24.84H99.5V43.16H105 M16.5 26.7 A9.15 9.15 0 0 1 16.5 41.3 M88.5 26.7 A9.15 9.15 0 0 0 88.5 41.3');
 g.append('circle').attr('cx',52.5).attr('cy',34).attr('r',9.15);
 const grid=svg.append('g').attr('stroke','#2A2A33').attr('stroke-width',.24);
 grid.selectAll('path').data([...D.range(1,6).map(i=>'M'+i*17.5+' 0V68'),...D.range(1,3).map(j=>'M0 '+j*68/3+'H105')]).join('path').attr('d',x=>x);
}
async function mount(root){
 const fb=root.querySelector('[data-fallback]'),inter=root.querySelector('[data-interactive]'),pit=D.select(root.querySelector('[data-pitches]')),ev=root.querySelector('[data-evidence]');if(!fb||!inter||!ev)throw Error('mount');
 const res=await fetch(root.dataset.aggregate,{cache:'no-store',credentials:'same-origin'});if(!res.ok)throw Error('fetch');const d=validate(await res.json());
 let active=null;const max=D.max(d.panels.flatMap(p=>p.cells),c=>c.n);let all=[],readouts=[];
 function set(key){active=key;root.dataset.focused=String(key!==null);for(const z of all){z.classList.toggle('selected',z.dataset.key===key);z.setAttribute('aria-pressed',String(z.dataset.key===key))}
 root.dispatchEvent(new CustomEvent('hpa:spatial-select',{detail:{key}}));
 if(key===null){for(const {p,label} of readouts)label.text(p.win+'/'+(p.win+p.fail)+' kazanıldı');ev.textContent='Bölge seçin.';return}
 const [i,j]=key.split(':').map(Number);
 const result=(c)=>c.n?c.w+'/'+c.n+' kazanıldı · %'+Math.round(c.rate*100)+(c.n<5?' · az kayıt':''):'Kayıt yok';
 for(const {p,label} of readouts)label.text(result(p.cells.find(x=>x.i===i&&x.j===j)));
 ev.textContent=d.panels.map(p=>p.team+': '+result(p.cells.find(x=>x.i===i&&x.j===j))).join(' · ');
 }
 for(const p of d.panels){
 const card=pit.append('section').attr('class','pitch-card');const h=card.append('h2').text(p.team);const label=h.append('small').attr('class','zone-readout').text(p.win+'/'+(p.win+p.fail)+' kazanıldı');readouts.push({p,label});
 const svg=card.append('svg').attr('viewBox','-1 -1 107 70').attr('role','group').attr('aria-label',p.team+' mücadele bölgeleri');lines(svg);
 const zones=svg.append('g').selectAll('g.zone').data(p.cells,c=>c.i+':'+c.j).join('g').attr('class','zone').attr('data-key',c=>c.i+':'+c.j).attr('role','button').attr('tabindex',(c,i)=>i===0?0:-1).attr('aria-pressed','false').attr('aria-label',c=>p.team+' bölge '+(c.i+1)+'/'+(c.j+1)+', '+c.w+' kazanılan '+c.n+' kayıt').on('click',function(e,c){e.stopPropagation();set(active===this.dataset.key?null:this.dataset.key)}).on('keydown',function(e,c){if(e.key==='Enter'||e.key===' '){e.preventDefault();this.click?this.click():set(active===this.dataset.key?null:this.dataset.key);return}let i=c.i,j=c.j;if(e.key==='ArrowLeft')i--;else if(e.key==='ArrowRight')i++;else if(e.key==='ArrowUp')j++;else if(e.key==='ArrowDown')j--;else return;e.preventDefault();let k=Math.max(0,Math.min(5,i))+':'+Math.max(0,Math.min(2,j));const next=zones.nodes().find(z=>z.dataset.key===k);zones.attr('tabindex',-1);next.setAttribute('tabindex','0');next.focus()});
 zones.append('rect').attr('class','hit').attr('x',c=>c.i*17.5+.25).attr('y',c=>(2-c.j)*68/3+.25).attr('width',17).attr('height',68/3-.5);
 const mark=zones.append('g').attr('class','mark').attr('pointer-events','none');const col=c=>c.n<5?'#8A8A93':c.rate>.5?'#B4FF39':c.rate<.5?'#FF6B35':'#F4F2EC';
 mark.filter(c=>c.n>0).append('circle').attr('cx',c=>(c.i+.5)*17.5).attr('cy',c=>(2.5-c.j)*68/3).attr('r',c=>6.8*Math.sqrt(c.n/max)).attr('fill',col).attr('fill-opacity',c=>c.n<5?.26:.78).attr('stroke',col).attr('stroke-width',.35);
 mark.filter(c=>c.n>=5).append('text').attr('x',c=>(c.i+.5)*17.5).attr('y',c=>(2.5-c.j)*68/3).attr('text-anchor','middle').attr('dominant-baseline','central').attr('font-size',2.9).attr('font-weight','700').attr('fill','#0A0A0C').text(fmt);
 all.push(...zones.nodes());
 }
 const table=D.select(root.querySelector('[data-table]')).append('table');table.append('thead').append('tr').selectAll('th').data(['Takım','Bölge','Kazanılan','Toplam']).join('th').attr('scope','col').text(x=>x);
 table.append('tbody').selectAll('tr').data(d.panels.flatMap(p=>p.cells.map(c=>[p.team,(c.i+1)+'/'+(c.j+1),c.w,c.n]))).join('tr').selectAll('td').data(x=>x).join('td').text(x=>x);
 root.querySelector('[data-source]').textContent='SportsBase · '+d.title+' · 278 takım etiketli sonuç kaydı';
 root.querySelector('[data-reset]').addEventListener('click',()=>set(null));
 root.addEventListener('click',e=>{if(active!==null&&!e.target.closest('.zone')&&!e.target.closest('button,summary,details,.sp-context-panel'))set(null)});
 root.addEventListener('keydown',e=>{if(e.key==='Escape')set(null)});
 window.HPASpatialFocus?.bind(root,{family:'duels',nx:6,ny:3});
 root.addEventListener('hpa:spatial-reset',()=>set(null));
 set(null);inter.hidden=false;fb.hidden=true;
}
if(D)for(const root of document.querySelectorAll('[data-muhur]'))mount(root).catch(()=>{/* exact original image remains visible; no partial UI */});
})();
