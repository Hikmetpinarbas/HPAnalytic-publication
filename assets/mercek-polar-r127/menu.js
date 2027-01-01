/* Shared, keyboard-accessible navigation. Native dialog; no external runtime. */
(function(){
'use strict';
const groups=[
 ['Yayın',[['/','Ana sayfa'],['/yazi/','Yazılar'],['/premier-kislyak.html','Kislyak'],['/premier-boteli.html','Boteli'],['/premier-hadj-moussa.html','Hadj Moussa'],['/premier-besiktas-stoper.html','Dört stoper']]],
 ['Keşfet',[['/grafik-skalasi.html','Grafik Skalası'],['/lab.html','Alan laboratuvarı'],['/kultur.html','Kültür'],['/arama.html','Arama'],['/harita.html','Site haritası']]],
 ['HPAnalytic',[['/kimlik.html','Hakkımızda'],['/manifesto.html','Manifesto'],['/kaynaklar.html','Kaynaklar'],['/isbirligi.html','İşbirliği']]]
];
function boot(){
 if(document.getElementById('hpa-menu-r127'))return;
 const d=document.createElement('dialog');d.id='hpa-menu-r127';d.className='hp-menu';d.setAttribute('aria-labelledby','hp-menu-title');
 const head=document.createElement('header'),h=document.createElement('h2');h.id='hp-menu-title';h.textContent='HPAnalytic · Keşfet';
 const close=document.createElement('button');close.type='button';close.className='hp-menu-close';close.textContent='Kapat';close.addEventListener('click',()=>d.close());head.append(h,close);
 const nav=document.createElement('nav');nav.setAttribute('aria-label','Ana menü');
 groups.forEach(([label,links])=>{const s=document.createElement('section'),t=document.createElement('h3');t.textContent=label;s.append(t);
  links.forEach(([href,name])=>{const a=document.createElement('a');a.href=href;a.textContent=name;if(location.pathname===href)a.setAttribute('aria-current','page');s.append(a)});nav.append(s)});
 const foot=document.createElement('p');foot.className='hp-menu-credit';foot.textContent='Powered by SportsBase';d.append(head,nav,foot);document.body.append(d);
 let opener=null;
 const open=(e,t)=>{e.preventDefault();e.stopImmediatePropagation();opener=t;t.setAttribute('aria-expanded','true');t.setAttribute('aria-controls',d.id);if(!d.open)d.showModal();close.focus()};
 document.addEventListener('click',e=>{const t=e.target.closest('#nav-gate, .tetik[href="#katplani"], .bas-not[href="#katplani"], [data-plan], .hp-menu-trigger');if(t)open(e,t)},true);
 d.addEventListener('close',()=>{if(opener instanceof HTMLElement){opener.setAttribute('aria-expanded','false');opener.focus()}opener=null});
 d.addEventListener('click',e=>{if(e.target===d)d.close()});
 document.querySelectorAll('hpa-shell-header .bas-not').forEach(n=>{n.classList.add('hp-menu-trigger');n.textContent='Menü';n.setAttribute('aria-haspopup','dialog')});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
