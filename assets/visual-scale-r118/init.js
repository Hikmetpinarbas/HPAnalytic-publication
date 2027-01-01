(function(){
'use strict';
const V=globalThis.HPAVisualScale;if(!V)return;
V.load.then(([players,topo,metrica])=>{
 document.querySelectorAll('[data-v118-player]').forEach(h=>V.player(h,players,h.dataset.v118Player,h.dataset.v118Shots==='true'));
 document.querySelectorAll('[data-v118-set]').forEach(h=>{
  h.replaceChildren();h.classList.add('hv');
  const names=['Amir Rrahmani','Nikola Milenković','Leo Pereira','Oumar Solet'];
  const k=document.createElement('div');k.className='hv-k';k.textContent='Mercek · stoper karşılaştırması';h.append(k);
  const nav=document.createElement('div');nav.className='hv-controls';h.append(nav);
  const panel=document.createElement('div');h.append(panel);let i=0;
  function draw(){nav.replaceChildren();names.forEach((n,j)=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.setAttribute('aria-pressed',String(i===j));b.onclick=()=>{i=j;draw()};nav.append(b)});V.player(panel,players,names[i],false)}
  let x=null;panel.addEventListener('pointerdown',e=>x=[e.clientX,e.clientY]);panel.addEventListener('pointerup',e=>{if(!x)return;const dx=e.clientX-x[0],dy=e.clientY-x[1];x=null;if(Math.abs(dx)>50&&Math.abs(dx)>1.4*Math.abs(dy)){i=(i+(dx<0?1:3))%4;draw()}});panel.addEventListener('pointercancel',()=>x=null);draw()
 });
 document.querySelectorAll('[data-v118-topo]').forEach(h=>V.topo(h,topo));
 document.querySelectorAll('[data-v118-metrica]').forEach(h=>V.metrica(h,metrica));
}).catch(e=>{console.warn('Grafik skalası yüklenemedi',e);document.querySelectorAll('[data-v118-player],[data-v118-set],[data-v118-topo],[data-v118-metrica]').forEach(h=>{h.textContent='Grafik verisi yüklenemedi. Metindeki kaynak kesiti geçerlidir.'})});
})();
