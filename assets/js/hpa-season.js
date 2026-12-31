(function(){'use strict';
const ns='http://www.w3.org/2000/svg', C={fg:'#F4F2EC',muted:'#8A8A93',grid:'#2A2A33',panel:'#14151A',lime:'#B4FF39',orange:'#FF6B35',dark:'#0A0A0C'};
const nfmt=(v,d=1)=>v.toLocaleString('tr-TR',{minimumFractionDigits:d,maximumFractionDigits:d});
const E=(t,props={},children=[])=>{const n=document.createElement(t);for(const [k,v] of Object.entries(props))k==='text'?n.textContent=v:n.setAttribute(k,v);for(const c of children)n.append(c);return n;};
const S=(t,props={},label)=>{const n=document.createElementNS(ns,t);for(const [k,v] of Object.entries(props))n.setAttribute(k,String(v));if(label!=null)n.textContent=label;return n;};
function selectUI(rows,onChange){let s=E('select',{'aria-label':'Takım seç'});for(const r of [...rows].sort((a,b)=>a.name.localeCompare(b.name,'tr')))s.append(E('option',{value:r.code,text:r.name}));s.addEventListener('change',()=>onChange(s.value));return s;}
function detail(t,items,meta){const out=E('div',{class:'hs-detail','aria-live':'polite'});function update(title,v,extra){out.replaceChildren(E('h3',{text:title}),E('div',{class:'hs-values'},v.map(([a,b,c])=>E('div',{},[E('strong',{text:a,style:c?'color:'+c:''}),E('span',{text:b})]))),E('p',{class:'hs-sub',text:extra}));}update(t,items,meta);return {out,update};}
function legend(a,b){return E('div',{class:'hs-legend'},[E('span',{},[E('i',{style:'background:'+C.lime}),document.createTextNode(a)]),E('span',{},[E('i',{style:'background:'+C.orange}),document.createTextNode(b)])]);}
function league(root,data){
 const rows=data.rows,W=600,H=400,m={l:64,r:16,t:34,b:56};
 let chosen=null;
 const xlo=Math.floor((Math.min(...rows.map(r=>r.volume))-4)/5)*5,xhi=Math.ceil((Math.max(...rows.map(r=>r.volume))+4)/5)*5;
 const ylo=Math.floor((Math.min(...rows.map(r=>r.accuracy))-2)/2)*2,yhi=Math.ceil((Math.max(...rows.map(r=>r.accuracy))+2)/2)*2;
 const x=v=>m.l+(v-xlo)/(xhi-xlo)*(W-m.l-m.r),y=v=>H-m.b-(v-ylo)/(yhi-ylo)*(H-m.t-m.b);
 const svg=S('svg',{viewBox:'0 0 '+W+' '+H,role:'group','aria-label':'Progresif pas dağılımı, takımlar noktalarla gösterilir'});
 svg.append(S('rect',{x:m.l,y:m.t,width:W-m.l-m.r,height:H-m.t-m.b,rx:8,fill:C.panel}));
 for(let v=xlo;v<=xhi;v+=5){svg.append(S('line',{x1:x(v),y1:m.t,x2:x(v),y2:H-m.b,stroke:C.grid}),S('text',{x:x(v),y:H-m.b+21,fill:C.muted,'font-size':12,'text-anchor':'middle',class:'hs-tick-x'+((v-xlo)%10?' hs-tick-alt':'')},v));}
 for(let v=ylo;v<=yhi;v+=4){svg.append(S('line',{x1:m.l,y1:y(v),x2:W-m.r,y2:y(v),stroke:C.grid}),S('text',{x:m.l-9,y:y(v)+4,fill:C.muted,'font-size':12,'text-anchor':'end'},v+'%'));}
 svg.append(S('line',{x1:x(data.medianVolume),x2:x(data.medianVolume),y1:m.t,y2:H-m.b,stroke:C.muted,'stroke-dasharray':'4 6'}),S('line',{x1:m.l,x2:W-m.r,y1:y(data.medianAccuracy),y2:y(data.medianAccuracy),stroke:C.muted,'stroke-dasharray':'4 6'}));
 svg.append(S('text',{x:W/2,y:H-10,fill:C.fg,'font-size':13,'text-anchor':'middle'},'Progresif pas denemesi / maç'),S('text',{x:m.l,y:18,fill:C.fg,'font-size':13},'Progresif pas isabeti (%)'));
 const dots=[];
 const det=detail('Takım seçin',[[nfmt(data.medianVolume),'Medyan deneme / maç'],['%'+nfmt(data.medianAccuracy),'Medyan isabet']], '18 takımın 143 maçlık özeti. Bir noktaya dokunarak ilgili takımın ölçümlerini görün.');
 const select=selectUI(rows,set);select.prepend(E('option',{value:'',text:'Takım seçin',selected:'selected'}));const reset=E('button',{type:'button',text:'Tümü'});reset.addEventListener('click',()=>set(null));
 function set(code){chosen=code||null;select.value=chosen||'';for(const [r,g]of dots){g.classList.toggle('hs-dim',!!chosen&&chosen!==r.code);g.classList.toggle('hs-selected',chosen===r.code);g.setAttribute('aria-pressed',String(chosen===r.code));}
 const r=rows.find(r=>r.code===chosen);if(r)det.update(r.name,[[nfmt(r.volume),'Deneme / maç'],['%'+nfmt(r.accuracy),'İsabet'],[r.n,'Maç']], 'Renk, takımın isabet medyanına göre konumunu gösterir.');else det.update('Takımları karşılaştırın',[[nfmt(data.medianVolume),'Medyan deneme / maç'],['%'+nfmt(data.medianAccuracy),'Medyan isabet']], '18 takımın 143 maçlık özeti.');}
 for(const r of rows){const gx=x(r.volume),gy=y(r.accuracy);const g=S('g',{class:'hs-dot',tabindex:0,role:'button','aria-pressed':'false','aria-label':r.name+', '+nfmt(r.volume)+' deneme/maç, yüzde '+nfmt(r.accuracy)});
 g.append(S('circle',{cx:gx,cy:gy,r:17,fill:'transparent'}),S('circle',{cx:gx,cy:gy,r:5.8,fill:r.accuracy>=data.medianAccuracy?C.lime:C.orange,stroke:C.dark,'stroke-width':1.5}),S('text',{x:gx,y:gy-12,'font-size':13,'font-weight':'bold','text-anchor':'middle',fill:C.fg,stroke:C.dark,'stroke-width':2,'paint-order':'stroke'},r.code));
 g.addEventListener('click',()=>set(chosen===r.code?null:r.code));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();set(chosen===r.code?null:r.code);}});svg.append(g);dots.push([r,g]);}
 const live=root.querySelector('.hs-live');live.append(E('div',{class:'hs-selectrow'},[select,reset]),svg,legend('İsabet medyanı üstü','İsabet medyanı altı'),det.out);
 svg.addEventListener('click',e=>{if(!e.target.closest('.hs-dot'))set(null);});set(null);
}
function ring(v){const svg=S('svg',{viewBox:'0 0 80 80','aria-hidden':'true'});svg.append(S('circle',{cx:40,cy:40,r:28,stroke:C.orange,'stroke-width':7,fill:'none'}),S('circle',{cx:40,cy:40,r:28,stroke:C.lime,'stroke-width':7,fill:'none','stroke-dasharray':(v/100*2*Math.PI*28)+' '+(2*Math.PI*28),transform:'rotate(-90 40 40)'}),S('text',{x:40,y:46,'text-anchor':'middle',fill:C.fg,'font-size':18,'font-weight':'bold'},v+'%'));return svg;}
function ucl(root,data){
 const rows=data.rows;let current=rows[0],active=-1;
 const det=detail('',[],'');const rings=E('div',{class:'hs-ringgrid',role:'group','aria-label':'Takımın kronolojik maçları'});const rank=E('ol',{class:'hs-ranking','aria-label':'Turnuva takım karşılaştırması'});
 const select=selectUI(rows,set);const buttons=[];
 function render(){select.value=current.code;rings.replaceChildren();current.rates.forEach((v,i)=>{const b=E('button',{type:'button',class:'hs-ringbtn','aria-label':(i+1)+'. maç, yüzde '+v+' başarılı','aria-pressed':String(active===i)},[ring(v),E('span',{class:'hs-round',text:(i+1)+'. maç'})]);b.addEventListener('click',()=>{active=active===i?-1:i;for(let j=0;j<rings.children.length;j++)rings.children[j].setAttribute('aria-pressed',String(active===j));updateDetail();});rings.append(b);});for(const [r,b]of buttons)b.setAttribute('aria-pressed',String(r.code===current.code));updateDetail();}
 function updateDetail(){if(active>=0){const r=current.rates[active];det.update(current.name+' · '+(active+1)+'. maç',[['%'+r,'Başarılı'],['%'+(100-r),'Başarısız',C.orange]], 'Oranlar tam sayıya yuvarlanmıştır.');}else det.update(current.name,[['%'+nfmt(current.overall),'Turnuva genel başarı'],[current.n,'Maç']], 'Genel oran toplam başarılı eylem / toplam eylem üzerinden hesaplandı; yuvarlanmış maç yüzdelerinin ortalaması değildir.');}
 function set(code){current=rows.find(r=>r.code===code)||rows[0];active=-1;render();}
 for(const r of rows){const b=E('button',{type:'button','aria-pressed':'false'},[E('span',{text:r.name}),E('span',{text:'%'+nfmt(r.overall)})]);b.addEventListener('click',()=>set(r.code));buttons.push([r,b]);rank.append(E('li',{},[b]));}
 const live=root.querySelector('.hs-live');live.append(E('div',{class:'hs-selectrow'},[select]),rings,legend('Başarılı eylem','Başarısız eylem'),det.out,E('details',{},[E('summary',{text:'36 takımın turnuva sıralaması'}),rank]));render();
}
function mount(root,data){if(!root||root.dataset.mounted)return;const mode=root.dataset.hpaSeason;try{if(mode==='league')league(root,data.league);else if(mode==='ucl')ucl(root,data.ucl);else return;root.querySelector('.hs-live').hidden=false;root.querySelector('.hs-static').hidden=true;root.dataset.mounted='true';}catch(e){console.error('Season chart mount failed',e);}}
window.HPASeason={mount};
function boot(){const s=document.getElementById('hpa-season-data');if(!s)return;try{const d=JSON.parse(s.textContent);document.querySelectorAll('[data-hpa-season]').forEach(r=>mount(r,d));}catch(e){console.error('Season data unavailable',e);}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
