const NS='http://www.w3.org/2000/svg';
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const mk=(tag,attrs)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
let activeCleanup=null;

export function init(doc=document){
  if(activeCleanup)activeCleanup();
  const root=doc.documentElement;
  const ac=new AbortController();
  const sig=ac.signal;
  const obs=[];
  const added=[];
  const tabRest=[];
  const mq=globalThis.matchMedia?globalThis.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
  const fine=globalThis.matchMedia?globalThis.matchMedia('(pointer: fine)').matches:false;
  const hasView=globalThis.CSS&&CSS.supports&&CSS.supports('animation-timeline: view()');
  let reduced=!!mq.matches;
  let raf=0,scrollEpoch=0,scrollP=0,heroP=0,lx=0,curSec=null,gCtx=null;

  root.classList.add('hpa-js');
  const wb=globalThis.__HPA_WEBGL__||globalThis.HPA_ATMOS;
  const pingWb=(s)=>{if(!wb)return;if(typeof wb.setState==='function')wb.setState(s);else if(typeof wb.setUniforms==='function')wb.setUniforms(s);};

  const kapak=doc.getElementById('kapak');
  const sonarWrap=doc.querySelector('.sonar-sira');
  const sonars=[...doc.querySelectorAll('.sonar')];
  const cerceveler=[...doc.querySelectorAll('.cerceve')];
  const yerles=[...doc.querySelectorAll('.yerles')];
  const modulBars=[...doc.querySelectorAll('.modul .hat span')];
  const modulRows=[...doc.querySelectorAll('.modul li')];
  const lab=doc.querySelector('.masa-levha');
  const labSvg=lab?lab.querySelector('svg'):null;
  const navLinks=[...doc.querySelectorAll('.rehber a[href^="#"], .sema a[href^="#"]')];
  const sections=[...doc.querySelectorAll('#kapak, .salon, #kolofon')];
  const visFrames=new Set();

  yerles.forEach((el,i)=>el.style.setProperty('--hpa-d',`${(i%4)*50}ms`));
  modulBars.forEach((el,i)=>el.style.setProperty('--hpa-d',`${i*45}ms`));
  modulRows.forEach((el)=>{if(!el.hasAttribute('tabindex')){el.setAttribute('tabindex','0');tabRest.push(el);}});

  const g=globalThis.gsap,st=globalThis.ScrollTrigger;
  const useST=!reduced&&g&&st;
  if(useST){
    try{g.registerPlugin(st);}catch{}
    gCtx=g.context(()=>{
      if(kapak){
        st.create({trigger:kapak,start:'top top',end:'bottom top',scrub:true,onUpdate:(s)=>{
          heroP=+s.progress.toFixed(4);
          kapak.style.setProperty('--hpa-p',String(heroP));
          pingWb({scroll:scrollP,hero:heroP,lightX:lx,active:!doc.hidden});
        }});
      }
      if(!hasView){
        yerles.forEach((el)=>{
          if(el.getBoundingClientRect().top<globalThis.innerHeight*.95){el.classList.add('hpa-in');return;}
          st.create({trigger:el,start:'top 92%',once:true,onEnter:()=>el.classList.add('hpa-in')});
        });
      }
    },doc.body);
  }

  if(typeof IntersectionObserver==='function'){
    if(!hasView&&!useST){
      const ioRev=new IntersectionObserver((es)=>{
        for(const e of es){if(e.isIntersecting){e.target.classList.add('hpa-in');ioRev.unobserve(e.target);}}
      },{rootMargin:'0px 0px -6% 0px',threshold:.01});
      yerles.forEach((el)=>{if(el.getBoundingClientRect().top<globalThis.innerHeight*.95)el.classList.add('hpa-in');else ioRev.observe(el);});
      obs.push(ioRev);
    }
    const pauseTargets=[kapak,sonarWrap,lab].filter(Boolean);
    const ioVis=new IntersectionObserver((es)=>{
      for(const e of es)e.target.classList.toggle('hpa-off',!e.isIntersecting);
    },{threshold:0});
    pauseTargets.forEach((el)=>ioVis.observe(el));
    obs.push(ioVis);

    const ioFr=new IntersectionObserver((es)=>{
      for(const e of es){if(e.isIntersecting)visFrames.add(e.target);else visFrames.delete(e.target);}
    },{threshold:0});
    cerceveler.forEach((el)=>ioFr.observe(el));
    obs.push(ioFr);

    const ioSec=new IntersectionObserver((es)=>{
      for(const e of es){
        if(!e.isIntersecting)continue;
        const h=`#${e.target.id}`;
        navLinks.forEach((a)=>{if(a.getAttribute('href')===h)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});
      }
    },{rootMargin:'-32% 0px -58% 0px',threshold:0});
    sections.forEach((s)=>ioSec.observe(s));
    obs.push(ioSec);
  }else{
    yerles.forEach((el)=>el.classList.add('hpa-in'));
  }

  const tick=()=>{
    raf=0;
    if(doc.hidden)return;
    const sy=globalThis.scrollY||0;
    const max=Math.max(1,root.scrollHeight-globalThis.innerHeight);
    scrollP=clamp(sy/max,0,1);
    root.classList.toggle('hpa-scrolled',sy>24);
    root.style.setProperty('--hpa-scroll',scrollP.toFixed(4));
    root.style.setProperty('--hpa-so',sy>8?'1':'0');
    if(!reduced){
      if(kapak&&!useST&&!kapak.classList.contains('hpa-off')){
        const r=kapak.getBoundingClientRect();
        heroP=clamp(-r.top/Math.max(r.height,1),0,1);
        kapak.style.setProperty('--hpa-p',heroP.toFixed(4));
      }
      const vh=globalThis.innerHeight||1;
      for(const fr of visFrames){
        const r=fr.getBoundingClientRect();
        fr.style.setProperty('--hpa-py',clamp((r.top+r.height/2-vh/2)/vh,-1,1).toFixed(3));
      }
    }
    pingWb({scroll:scrollP,hero:heroP,lightX:lx,active:true});
  };
  // Prefer the shared event-driven clock. Standalone previews keep their one-shot fallback.
  // Neither scheduler registers a perpetual task here. Epoch invalidates queued work on exit.
  const cancelScroll=()=>{
    scrollEpoch++;
    if(raf){cancelAnimationFrame(raf);raf=0;}
  };
  const sched=()=>{
    if(sig.aborted||doc.hidden)return;
    const shared=globalThis.__AG_SCHEDULER__;
    if(shared&&typeof shared.scheduleOnce==='function'){
      if(raf)cancelScroll();
      const epoch=scrollEpoch;
      shared.scheduleOnce('ag-review-scroll',()=>{
        if(!sig.aborted&&epoch===scrollEpoch)tick();
      },{allowReducedMotion:true});
    }else if(!raf){
      const epoch=scrollEpoch;
      raf=requestAnimationFrame(()=>{
        if(!sig.aborted&&epoch===scrollEpoch)tick();
      });
    }
  };
  globalThis.addEventListener('scroll',sched,{passive:true,signal:sig});
  globalThis.addEventListener('resize',sched,{passive:true,signal:sig});
  sched();

  const syncVis=()=>{
    const h=!!doc.hidden;
    root.classList.toggle('hpa-idle',h);
    if(h)cancelScroll();
    if(wb){if(h&&typeof wb.pause==='function')wb.pause();else if(!h&&typeof wb.resume==='function')wb.resume();}
    if(!h)queueMicrotask(sched);
  };
  doc.addEventListener('visibilitychange',syncVis,{signal:sig});
  globalThis.addEventListener('pagehide',()=>{root.classList.add('hpa-idle');cancelScroll();},{signal:sig});
  globalThis.addEventListener('pageshow',syncVis,{signal:sig});

  if(mq.addEventListener){
    mq.addEventListener('change',(e)=>{
      reduced=!!e.matches;
      if(reduced){if(gCtx){gCtx.revert();gCtx=null;}yerles.forEach((el)=>el.classList.add('hpa-in'));}
      else sched();
    },{signal:sig});
  }

  const setSec=(i)=>{
    if(!sonarWrap)return;
    if(i==null){
      sonarWrap.removeAttribute('data-hpa-sec');
      sonarWrap.style.removeProperty('--hpa-sec');
      sonars.forEach((s)=>s.removeAttribute('data-hpa-sector'));
      curSec=null;
      return;
    }
    curSec=((i%12)+12)%12;
    const lbl=`S${String(curSec+1).padStart(2,'0')} · ${curSec*30}°–${(curSec+1)*30}° · HOLD`;
    sonarWrap.setAttribute('data-hpa-sec',String(curSec));
    sonarWrap.style.setProperty('--hpa-sec',String(curSec));
    sonars.forEach((s)=>s.setAttribute('data-hpa-sector',lbl));
  };
  sonars.forEach((fig)=>{
    if(!fig.hasAttribute('tabindex')){fig.setAttribute('tabindex','0');tabRest.push(fig);}
    const svg=fig.querySelector('svg');
    if(!svg)return;
    const gEl=mk('g',{class:'hpa-sonar-g','aria-hidden':'true'});
    gEl.append(
      mk('line',{class:'hpa-sonar-r',x1:'0',y1:'-4.6',x2:'0',y2:'-46'}),
      mk('path',{class:'hpa-sonar-w',d:'M0 -4.6L0 -46A46 46 0 0 1 23 -39.84L2.3 -3.98A4.6 4.6 0 0 0 0 -4.6Z'})
    );
    const txt=svg.querySelector('text');
    svg.insertBefore(gEl,txt||null);
    added.push(gEl);
    fig.addEventListener('pointermove',(e)=>{
      const r=svg.getBoundingClientRect();
      if(!r.width||!r.height)return;
      const dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
      if(dx*dx+dy*dy<9)return;
      setSec(Math.floor(((Math.atan2(dy,dx)*180/Math.PI+90+360)%360)/30));
    },{passive:true,signal:sig});
    fig.addEventListener('focus',()=>{if(curSec==null)setSec(0);},{signal:sig});
    fig.addEventListener('keydown',(e)=>{
      if(e.key==='ArrowRight'||e.key==='ArrowDown'){e.preventDefault();setSec((curSec??-1)+1);}
      else if(e.key==='ArrowLeft'||e.key==='ArrowUp'){e.preventDefault();setSec((curSec??1)-1);}
      else if(e.key==='Escape')setSec(null);
    },{signal:sig});
  });
  if(sonarWrap){
    sonarWrap.addEventListener('pointerleave',()=>setSec(null),{passive:true,signal:sig});
    sonarWrap.addEventListener('focusout',(e)=>{if(!sonarWrap.contains(e.relatedTarget))setSec(null);},{signal:sig});
  }

  let lx1=null,lx2=null;
  if(labSvg){
    const gEl=mk('g',{class:'hpa-lab-x','aria-hidden':'true'});
    lx1=mk('line',{x1:'52.5',y1:'0',x2:'52.5',y2:'68'});
    lx2=mk('line',{x1:'0',y1:'34',x2:'105',y2:'34'});
    gEl.append(lx1,lx2);
    labSvg.append(gEl);
    added.push(gEl);
  }
  const main=doc.getElementById('icerik');
  if(main&&fine){
    main.addEventListener('pointermove',(e)=>{
      if(doc.hidden)return;
      const card=e.target.closest('.cerceve, .masa-levha');
      if(card){
        const r=card.getBoundingClientRect();
        if(r.width&&r.height){
          card.style.setProperty('--mx',`${clamp((e.clientX-r.left)/r.width*100,0,100).toFixed(1)}%`);
          card.style.setProperty('--my',`${clamp((e.clientY-r.top)/r.height*100,0,100).toFixed(1)}%`);
        }
        if(card===lab&&labSvg&&lx1&&lx2){
          const s=labSvg.getBoundingClientRect();
          if(s.width&&s.height){
            const vx=clamp((e.clientX-s.left)/s.width*113-4,0,105).toFixed(1);
            const vy=clamp((e.clientY-s.top)/s.height*76-4,0,68).toFixed(1);
            lx1.setAttribute('x1',vx);lx1.setAttribute('x2',vx);
            lx2.setAttribute('y1',vy);lx2.setAttribute('y2',vy);
            lab.classList.add('hpa-aim');
          }
        }
      }
      if(!reduced&&kapak&&!kapak.classList.contains('hpa-off')&&kapak.contains(e.target)){
        const r=kapak.getBoundingClientRect();
        if(r.width){lx=clamp((e.clientX-r.left)/r.width*2-1,-1,1);kapak.style.setProperty('--hpa-lx',lx.toFixed(3));}
      }
    },{passive:true,signal:sig});
    if(lab)lab.addEventListener('pointerleave',()=>lab.classList.remove('hpa-aim'),{passive:true,signal:sig});
    if(kapak)kapak.addEventListener('pointerleave',()=>{lx=0;kapak.style.setProperty('--hpa-lx','0');},{passive:true,signal:sig});
  }

  const kp=doc.getElementById('katplani');
  const tetik=doc.querySelector('.tetik');
  const kpNav=doc.querySelector('.rehber a[href="#katplani"]');
  globalThis.addEventListener('hashchange',()=>{if(kp&&location.hash==='#katplani'){const f=kp.querySelector('a[href]');if(f)f.focus();}},{signal:sig});
  doc.addEventListener('keydown',(e)=>{
    if(!kp||location.hash!=='#katplani')return;
    if(e.key==='Escape'){
      e.preventDefault();location.hash='#kapat';
      const ret=tetik&&getComputedStyle(tetik).display!=='none'?tetik:kpNav;
      if(ret)ret.focus();
    }else if(e.key==='Tab'){
      const ls=[...kp.querySelectorAll('a[href]')];
      if(!ls.length)return;
      if(e.shiftKey&&doc.activeElement===ls[0]){e.preventDefault();ls[ls.length-1].focus();}
      else if(!e.shiftKey&&doc.activeElement===ls[ls.length-1]){e.preventDefault();ls[0].focus();}
    }
  },{signal:sig});

  activeCleanup=()=>{
    ac.abort();
    cancelScroll();
    obs.forEach((o)=>o.disconnect());
    if(gCtx){gCtx.revert();gCtx=null;}
    added.forEach((n)=>n.remove());
    tabRest.forEach((el)=>el.removeAttribute('tabindex'));
    navLinks.forEach((a)=>a.removeAttribute('aria-current'));
    setSec(null);
    if(lab)lab.classList.remove('hpa-aim');
    if(kapak){kapak.classList.remove('hpa-off');kapak.style.removeProperty('--hpa-p');kapak.style.removeProperty('--hpa-lx');}
    if(sonarWrap)sonarWrap.classList.remove('hpa-off');
    if(lab)lab.classList.remove('hpa-off');
    cerceveler.forEach((f)=>{f.style.removeProperty('--hpa-py');f.style.removeProperty('--mx');f.style.removeProperty('--my');});
    yerles.forEach((el)=>{el.classList.remove('hpa-in');el.style.removeProperty('--hpa-d');});
    modulBars.forEach((el)=>el.style.removeProperty('--hpa-d'));
    root.classList.remove('hpa-js','hpa-idle','hpa-scrolled');
    root.style.removeProperty('--hpa-scroll');
    root.style.removeProperty('--hpa-so');
    activeCleanup=null;
  };
  return activeCleanup;
}

export function destroy(){if(activeCleanup)activeCleanup();}

if(typeof document!=='undefined'){
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>init(document),{once:true});
  else init(document);
}