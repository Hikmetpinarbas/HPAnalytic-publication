(()=>{'use strict';
const narrow=matchMedia('(max-width:700px)');
for(const v of document.querySelectorAll('video[data-wide]')){
 const screen=v.closest('.screen'),button=screen.querySelector('.film-play');
 if(narrow.matches){screen.classList.add('is-vertical');v.poster=v.dataset.poster}
 button.addEventListener('click',()=>{v.src=narrow.matches?v.dataset.vertical:v.dataset.wide;v.controls=true;button.hidden=true;v.play().catch(()=>{v.controls=true});v.focus({preventScroll:true})},{once:true});
}
})();
