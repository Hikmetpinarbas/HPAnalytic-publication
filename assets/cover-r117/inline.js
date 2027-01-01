(function(){
'use strict';
document.querySelectorAll('[data-cb-r117]').forEach(fig=>{
 const groups=[...fig.querySelectorAll('[data-ring]')],center=fig.querySelector('[data-center]');
 function select(i,focus=false){
  groups.forEach((g,j)=>{g.setAttribute('aria-pressed',String(i===j));g.querySelector('.cb-track').setAttribute('stroke',i===j?'#555a50':'#2a2a33')});
  center.textContent=groups[i].dataset.value;
  if(focus)groups[i].focus();
 }
 groups.forEach((g,i)=>{g.addEventListener('click',()=>select(i));g.addEventListener('keydown',e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();select(i)}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();select(1-i,true)}
 })});
 select(0);
});
})();
