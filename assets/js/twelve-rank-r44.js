(()=>{'use strict';
for(const fig of document.querySelectorAll('.hpa-twelve-rank')){
 const data=JSON.parse(fig.querySelector('.hpa-twelve-data').textContent);
 const marks=[...fig.querySelectorAll('path[data-rank-index]')],buttons=[...fig.querySelectorAll('button[data-rank-index]')],read=fig.querySelector('.hpa-twelve-read');
 if(data.rows.length!==marks.length||marks.length!==buttons.length)continue;
 let pinned=null,hover=null;
 function paint(){
  const i=hover??pinned;
  marks.forEach((m,j)=>{m.classList.toggle('dim',i!==null&&i!==j);m.setAttribute('aria-pressed',String(pinned===j))});
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(pinned===j)));
  read.textContent=i===null?'Dilim seç: düşük sıra numarası üst sıradır. Mesafe performans farkının büyüklüğü değildir.':
   data.rows[i].label+' · '+data.rows[i].rank+'/37 · '+data.rows[i].original;
 }
 [...marks,...buttons].forEach(el=>{
  const i=Number(el.dataset.rankIndex),toggle=()=>{pinned=pinned===i?null:i;hover=null;paint()};
  el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=i;paint()}});
  el.addEventListener('pointerleave',()=>{hover=null;paint()});
  el.addEventListener('focus',()=>{hover=i;paint()});el.addEventListener('blur',()=>{hover=null;paint()});
  el.addEventListener('click',toggle);
  if(el.tagName.toLowerCase()==='path')el.addEventListener('keydown',e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}
   if(e.key==='Escape'){pinned=hover=null;paint()}
  });
 });paint();
}
})();
