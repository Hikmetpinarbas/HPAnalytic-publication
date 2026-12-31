/* Adjacent evidence figures share a native, in-place rail. Never clone chart nodes:
   their data bindings, focus and accessible descriptions stay intact. */
(() => {
 'use strict';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function boot(){
  const figures='figure.hpa-radial-figure,figure.hpa-axis-figure,figure.hpa-count-figure';
  for(const parent of document.querySelectorAll('.prose')){
   const children=[...parent.children];
   for(let i=0;i<children.length;i++){
    if(!children[i].matches(figures))continue;
    const group=[children[i]];
    while(i+1<children.length && children[i+1].matches(figures))group.push(children[++i]);
    if(group.length<2)continue;
    const shell=document.createElement('section');shell.className='hpa-article-rail';
    shell.setAttribute('aria-label','İlgili grafikler');
    const track=document.createElement('div');track.className='hpa-article-rail-track';
    track.tabIndex=0;track.setAttribute('role','group');
    track.setAttribute('aria-label','Grafikleri yatay kaydırın');
    const nav=document.createElement('div');nav.className='hpa-article-rail-nav';
    const prev=document.createElement('button'),next=document.createElement('button'),count=document.createElement('span');
    prev.type=next.type='button';prev.textContent='‹';next.textContent='›';
    prev.setAttribute('aria-label','Önceki grafik');next.setAttribute('aria-label','Sonraki grafik');
    count.setAttribute('aria-live','polite');
    parent.insertBefore(shell,group[0]);shell.append(track,nav);
    group.forEach(f=>track.append(f));nav.append(prev,count,next);
    let current=0, requested=null, settleTimer=0;
    function sync(){
     if(!track.clientWidth)return;
     current=Math.max(0,Math.min(group.length-1,Math.round(track.scrollLeft/track.clientWidth)));
     const navigation=requested ?? current;
     prev.disabled=navigation===0;next.disabled=navigation===group.length-1;
     const heading=group[current].querySelector('h2,h3,figcaption');
     const label=heading?.textContent.trim().slice(0,80);
     count.textContent=(current+1)+' / '+group.length+(label?' · '+label:'');
    }
    function go(n){
     const index=Math.max(0,Math.min(group.length-1,n));
     requested=index;
     prev.disabled=index===0;next.disabled=index===group.length-1;
     // Use the track's scroll coordinate, never the document's.
     const left=group[index].getBoundingClientRect().left-track.getBoundingClientRect().left+track.scrollLeft;
     track.scrollTo({left,behavior:reduce.matches?'instant':'smooth'});
    }
    track.addEventListener('keydown',e=>{
     if(e.target!==track||e.altKey||e.ctrlKey||e.metaKey)return;
     const target={ArrowLeft:(requested ?? current)-1,ArrowRight:(requested ?? current)+1,Home:0,End:group.length-1}[e.key];
     if(target===undefined)return;
     e.preventDefault();go(target);
    });
    prev.addEventListener('click',()=>go((requested ?? current)-1));next.addEventListener('click',()=>go((requested ?? current)+1));
    // Keep rapid button/key presses relative to the requested slide, not the
    // transient position midway through a smooth scroll. Native swipes remain native.
    function settle(){requested=null;sync();}
    function onScroll(){
     sync();clearTimeout(settleTimer);settleTimer=setTimeout(settle,160);
    }
    track.addEventListener('scroll',onScroll,{passive:true});
    track.addEventListener('pointerdown',()=>{requested=null;clearTimeout(settleTimer);sync()},{passive:true});
    window.addEventListener('pagehide',()=>clearTimeout(settleTimer));
    if('ResizeObserver' in window){
     const ro=new ResizeObserver(sync);ro.observe(track);
     window.addEventListener('pagehide',e=>{if(!e.persisted)ro.disconnect()});
     window.addEventListener('pageshow',e=>{if(e.persisted)sync()});
    }
    sync();
   }
  }
  document.documentElement.dataset.hpaArticleRail='ready';
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
