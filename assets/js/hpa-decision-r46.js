/* Private decision-card renderer. Role diagrams are schematic, never tracking. */
(() => {
 'use strict';
 const ns='http://www.w3.org/2000/svg',rm=matchMedia('(prefers-reduced-motion: reduce)');
 const names={CDM:'Merkez defansif orta saha',LCDM:'Sol defansif orta saha',RCDM:'Sağ defansif orta saha',LCM:'Sol merkez orta saha',RCM:'Sağ merkez orta saha',CM:'Merkez orta saha',CB:'Stoper',LCB:'Sol stoper',RCB:'Sağ stoper',RCF:'Sağ iç forvet',LCF:'Sol iç forvet',CF:'Santrfor',RAM:'Sağ ofansif orta saha',CAM:'Ofansif orta saha',RW:'Sağ kanat',LW:'Sol kanat'};
 const E=(tag,cl,txt)=>{const e=document.createElement(tag);if(cl)e.className=cl;if(txt!==undefined)e.textContent=txt;return e};
 const S=(tag,a={},txt)=>{const e=document.createElementNS(ns,tag);for(const[k,v]of Object.entries(a))e.setAttribute(k,v);if(txt!==undefined)e.textContent=txt;return e};
 const fmt=n=>Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2});
 // Selected data is labelled directly on the plot; the live readout remains the accessible equivalent.
 function directLabel(svg,p,cx,cy,width){
  let label=svg.querySelector('.dp-direct-label');
  if(!label){label=S('text',{class:'dp-direct-label','aria-hidden':'true','pointer-events':'none'});svg.append(label)}
  const value=p.name+' · '+fmt(p.x);label.textContent=value;
  let len=0;try{len=label.getComputedTextLength()}catch{};if(!len)len=value.length*6.5;
  const x=Math.max(4,Math.min(width-len-4,cx>width*.55?cx-len-10:cx+10));
  label.setAttribute('x',x);label.setAttribute('y',Math.max(28,Math.min(240,cy-15)));
 }
 function boot(){
  for(const root of document.querySelectorAll('[data-decision-r46]')){
   if(root.dataset.ready)continue;
   const data=JSON.parse(root.querySelector('.decision-data').textContent);if(!data.candidates?.length)continue;
   root.dataset.ready='true';let ci=0,ti=0,ri=0,rj=0,view=0,pinned=null,hover=null;
   const track=root.querySelector('.decision-track'),slides=[...track.querySelectorAll(':scope > .decision-slide')],prev=root.querySelector('[data-prev]'),next=root.querySelector('[data-next]'),count=root.querySelector('.decision-count');
   const rolePanel=slides[0].querySelector('.decision-body'),compare=slides[1].querySelector('.decision-body');
   const options=(parent,label,items,selected,fn)=>{
    const wrap=E('label','decision-select');wrap.append(E('span','',label));const sel=E('select');
    items.forEach((item,i)=>{const o=E('option','',item);o.value=i;sel.append(o)});sel.value=selected;
    sel.addEventListener('change',()=>fn(+sel.value));wrap.append(sel);parent.append(wrap);return sel;
   };
   let pitchSerial=0;
   const plotWidth=el=>Math.max(220,Math.min(440,Math.round(el.clientWidth||440)));
   const viewAttrs=w=>({viewBox:'0 0 '+w+' 310',style:'max-width:'+w+'px'});
   const reveal=(ticker,b)=>{if(!ticker||!b)return;const a=ticker.getBoundingClientRect(),r=b.getBoundingClientRect();if(r.left<a.left||r.right>a.right)ticker.scrollTo({left:ticker.scrollLeft+(r.left<a.left?r.left-a.left:r.right-a.right),behavior:rm.matches?'instant':'smooth'})};

   function pitch(role,formation){
    const frame=E('div','dp-role-pitch'), uid='dp-r51-'+(++pitchSerial)+'-'+Math.random().toString(36).slice(2,8);
    const bands=E('div','dp-r51-bands');
    ['1. Bölge','2. Bölge','3. Bölge'].forEach((name,i)=>{
     const b=E('div','dp-r51-band'+(i===depthFor(role)?' is-active':''));
     b.append(E('strong','',name),E('small','',i*35+'–'+(i+1)*35+' m'));bands.append(b);
    });
    const svg=S('svg',{viewBox:'-3 -3 111 74',class:'dp-pitch-svg',role:'img',
      'aria-label':(names[role]||role)+' · şematik rol alanı; takip konumu değil'});
    const rect=(x,y,w,h,cl)=>S('rect',{x,y,width:w,height:h,class:cl});
    const line=(x1,y1,x2,y2,cl='dp-r51-line')=>S('line',{x1,y1,x2,y2,class:cl});
    const defs=S('defs'),grad=S('linearGradient',{id:uid,x1:'0%',x2:'100%',y1:'0%',y2:'100%'});
    grad.append(S('stop',{offset:'0%','stop-color':'#17251A'}),S('stop',{offset:'100%','stop-color':'#0E1511'}));
    defs.append(grad);svg.append(defs);
    svg.append(S('rect',{x:0,y:0,width:105,height:68,rx:1,fill:'url(#'+uid+')'}));
    for(let x=0;x<105;x+=7)if((x/7)%2===0)svg.append(rect(x,0,7,68,'dp-r51-stripe'));
    const depth=depthFor(role),side=role==='LW'?0:role==='RW'?4:/^L/.test(role)?1:/^R/.test(role)?3:2;
    const ys=[0,13.84,24.84,43.16,54.16,68];
    svg.append(rect(depth*35,0,35,68,'dp-r51-region'));
    svg.append(rect(depth*35,ys[side],35,ys[side+1]-ys[side],'dp-r51-corridor'));
    svg.append(rect(0,0,105,68,'dp-r51-line'),line(52.5,0,52.5,68),
      S('circle',{cx:52.5,cy:34,r:9.15,class:'dp-r51-line'}),S('circle',{cx:52.5,cy:34,r:.55,class:'dp-r51-spot'}));
    for(const x of [0,88.5])svg.append(rect(x,13.84,16.5,40.32,'dp-r51-line'));
    for(const x of [0,99.5])svg.append(rect(x,24.84,5.5,18.32,'dp-r51-line'));
    for(const x of [11,94])svg.append(S('circle',{cx:x,cy:34,r:.48,class:'dp-r51-spot'}));
    for(const x of [35,70])svg.append(line(x,0,x,68,'dp-r51-divider'));
    for(const y of [13.84,24.84,43.16,54.16])svg.append(line(0,y,105,y,'dp-r51-divider'));
    // Formation markers are schematic, never measured player coordinates.
    const fx=depth*35+17.5,fy=(ys[side]+ys[side+1])/2;
    if(formation){
     const counts=formation.replace(/[^0-9-]/g,'').split('-').map(Number).filter(Boolean);
     if(counts.reduce((a,b)=>a+b,0)===10){
      svg.append(S('circle',{cx:6,cy:34,r:1.1,class:'dp-r51-other'}));
      const def=['CB','LCB','RCB'].includes(role),att=['CF','ST','LCF','RCF','LW','RW'].includes(role);
      const chosenLine=def?0:att?counts.length-1:Math.min(1,counts.length-1);
      const chosenSlot=/^L/.test(role)?Math.max(0,Math.floor((counts[chosenLine]-1)/2)):
        /^R/.test(role)?Math.floor(counts[chosenLine]/2):Math.floor((counts[chosenLine]-1)/2);
      counts.forEach((n,j)=>{
       const px=27+j*57/Math.max(1,counts.length-1);
       for(let k=0;k<n;k++){
        if(j===chosenLine&&k===chosenSlot)continue;
        const py=68*(k+1)/(n+1);
        if(Math.hypot(px-fx,py-fy)>3.2)svg.append(S('circle',{cx:px,cy:py,r:1.05,class:'dp-r51-other'}));
       }
      });
     }
    }
    svg.append(S('circle',{cx:fx,cy:fy,r:3,class:'dp-r51-focus-ring'}),
      S('circle',{cx:fx,cy:fy,r:1.5,class:'dp-r51-focus'}));
    const foot=E('div','dp-r51-foot');
    foot.append(E('span','', 'Şematik rol alanı'),E('span','', 'Hücum yönü →'));
    frame.append(bands,svg,foot);return frame;
   }
   function depthFor(role){
    if(['CB','LCB','RCB','GK'].includes(role))return 0;
    if(['CF','ST','LCF','RCF','LW','RW','CAM','RAM','LAM'].includes(role))return 2;
    return 1;
   }
   function roleRender(){
    rolePanel.replaceChildren();
    const candidate=data.candidates[ci];
    if(data.candidates.length>1)options(rolePanel,'Aday',data.candidates.map(p=>p.name),ci,i=>{ci=i;ri=0;rj=0;pinned=null;roleRender();compareRender()});
    const formations=data.playerFormations?.[candidate.name]||data.formations;
    const roles=formations||data.roles||[{code:candidate.role,minutes:candidate.minutes}];const r=roles[ri]||roles[0];
    const display=n=>n==='Unconventional'?'Standart dışı':n;
    if(roles.length>1)options(rolePanel,formations?'Başlangıç düzeni':'Saha görevi',roles.map(x=>display(x.name)||names[x.code]||x.code),ri,i=>{ri=i;rj=0;roleRender()});
    const breakdown=r.breakdown||[{code:r.code,minutes:r.minutes}],br=breakdown[rj]||breakdown[0];
    if(breakdown.length>1)options(rolePanel,'Maç rol etiketi',breakdown.map(x=>names[x.code]||x.code),rj,i=>{rj=i;roleRender()});
    const head=E('div','decision-role-head');head.append(E('strong','',(r.name?display(r.name)+' · ':'')+(names[br.code]||br.code)),E('span','',fmt(br.minutes)+' dk'+(r.matches?' · '+r.matches+' maç':'')));rolePanel.append(head,pitch(br.code,r.name==='Unconventional'?null:r.name));
    rolePanel.append(E('p','decision-note',formations?'Başlangıç düzeni şeması · nokta temsili, takip konumu değil.':'Rol şeması · ölçülmüş oyuncu konumu değil.'),E('p','decision-note',data.roleScope||''));
    if(data.formationNote){
     const p=E('p','decision-context',data.formationNote);
     if(data.formationSource){const a=E('a','',' Kaynak');a.href=data.formationSource;a.target='_blank';a.rel='noopener';p.append(a)}rolePanel.append(p);
    }
   }
   function compareRender(keep=false){
    compare.replaceChildren();const base=data.candidates[ci],c=view?{...base,x:base.aerialX,y:base.aerialY,minutes:base.minutes}:base,ts=data.targets.map(p=>view?{...p,x:p.aerialX,y:p.aerialY}:p).filter(p=>Number.isFinite(p.x)&&(data.oneDimensional||Number.isFinite(p.y)));
    if(!Number.isFinite(c.x)||(!data.oneDimensional&&!Number.isFinite(c.y))||!ts.length){compare.append(E('p','decision-note','Karşılaştırma için yeterli ortak ölçüm yok.'));return}
    ti=Math.min(ti,ts.length-1);if(!keep)pinned=null;hover=null;
    if(data.candidates.length>1)options(compare,'Aday',data.candidates.map(p=>p.name),ci,i=>{ci=i;ri=0;rj=0;compareRender();roleRender()});
    if(ts.length>1)options(compare,'Hedef takım oyuncusu',ts.map(p=>p.name),ti,i=>{ti=i;compareRender()});
    if(data.alt){
     options(compare,'Karşılaştırma',['Pas ve savunma','Hava mücadelesi · ayrı kesit'],view,i=>{view=i;compareRender()});
    }
    const xl=view?data.alt.xLabel:data.xLabel,yl=view?data.alt.yLabel:data.yLabel;
    const t=ts[ti],all=[c,...ts],pw=plotWidth(compare),right=pw-22,left=49,svg=S('svg',{...viewAttrs(pw),class:'decision-plot',role:'group','aria-label':data.title});
    const out=E('p','decision-readout');out.setAttribute('aria-live','polite');
    const buttons=E('div','decision-ticker');buttons.setAttribute('role','group');buttons.setAttribute('aria-label','Oyuncu ölçümleri');
    const marks=[],btns=[];
    const scaleRows=[...data.candidates.map(p=>view?{...p,x:p.aerialX,y:p.aerialY}:p),...ts].filter(p=>Number.isFinite(p.x));
    const xMax=Math.max(1,...scaleRows.map(p=>p.x))*1.16;
    const scale=(max,a,b)=>window.d3?d3.scaleLinear().domain([0,max]).range([a,b]):v=>a+(b-a)*v/max;
    const x=scale(xMax,left,right),y=scale(data.yMax||Math.max(1,...scaleRows.map(p=>p.y||0))*1.25,246,32);
    const line=(x1,y1,x2,y2)=>svg.append(S('line',{x1,y1,x2,y2,class:'dp-divider'}));
    const label=(x,y,txt,anchor='start')=>svg.append(S('text',{x,y,'text-anchor':anchor,class:'dp-label'},txt));
    const xSteps=pw<300?3:4;for(let i=0;i<=xSteps;i++){const v=xMax*i/xSteps;line(x(v),32,x(v),246);label(x(v),264,fmt(v),'middle')}
    if(!data.oneDimensional)for(let i=0;i<=4;i++){const v=(data.yMax||Math.max(1,...scaleRows.map(p=>p.y||0))*1.25)*i/4;line(left,y(v),right,y(v));label(left-7,y(v)+4,fmt(v),'end')}
    label(left,17,yl||'');label(right,296,xl,'end');
    function read(p){return p.name+' · '+xl+': '+fmt(p.x)+(data.oneDimensional?'':' · '+yl+': '+fmt(p.y))+' · '+fmt(p.minutes)+' dk'}
    function paint(){
     const active=hover??pinned??(ti+1);
     marks.forEach((g,i)=>{g.setAttribute('aria-pressed',String(pinned===i));g.classList.toggle('is-active',i===active);if(window.gsap&&!rm.matches)window.gsap.to(g,{opacity:i===0||i===active?1:.45,duration:.16,overwrite:true});else g.style.opacity=i===0||i===active?1:.45});
     btns.forEach((b,i)=>{b.dataset.active=String(i===active);b.setAttribute('aria-pressed',String(pinned===i))});
     const selected=all[active];if(selected)directLabel(svg,selected,x(selected.x),data.oneDimensional?75+active*55:y(selected.y),pw);
     out.textContent=read(selected);
    }
    all.forEach((p,i)=>{
     const cx=x(p.x),cy=data.oneDimensional?75+i*55:y(p.y),g=S('g',{class:'decision-mark',tabindex:0,role:'button','aria-label':read(p)});
     if(data.oneDimensional)label(left,cy-13,p.name);
     g.append(S('circle',{cx,cy,r:22,fill:'transparent'}),S('circle',{cx,cy,r:11,class:'dp-halo'}),S('circle',{cx,cy,r:5.5,class:i===0?'dp-candidate':'dp-target'}));
     const bind=el=>{el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=i;paint()}});el.addEventListener('pointerleave',()=>{hover=null;paint()});el.addEventListener('focus',()=>{hover=i;paint()});el.addEventListener('blur',()=>{hover=null;paint()});const toggle=()=>{pinned=pinned===i?null:i;hover=null;paint();reveal(buttons,btns[i])};el.addEventListener('click',toggle);if(el===g)el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}else if(e.key==='Escape'){pinned=hover=null;paint()}})};
     bind(g);marks.push(g);svg.append(g);const b=E('button','',p.name);b.type='button';bind(b);btns.push(b);buttons.append(b);
    });
    compare.append(svg,buttons,out,E('p','decision-note',data.scope));paint();
   }
   const context=slides[2]?.querySelector('.decision-body:not([data-r59-chart-body])');
   function contextRender(){if(context)context.replaceChildren();const pw=context?plotWidth(context):440,left=49,right=pw-22,xSteps=pw<300?3:4;
   if(context&&data.peerComparison){
    const pc=data.peerComparison,points=[pc.target,...pc.peers].filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y));
    context.append(E('p','decision-note',pc.scope));
    const svg=S('svg',{...viewAttrs(pw),class:'decision-plot',role:'group','aria-label':'Benzer profiller karşılaştırması'}),out=E('p','decision-readout'),ticker=E('div','decision-ticker');out.setAttribute('aria-live','polite');
    const maxX=Math.max(1,...points.map(p=>p.x))*1.15,maxY=Math.max(1,...points.map(p=>p.y))*1.15;
    const x=v=>left+(right-left)*v/maxX,y=v=>246-214*v/maxY;
    const txt=(a,b,t,anchor='start')=>svg.append(S('text',{x:a,y:b,'text-anchor':anchor,class:'dp-label'},t));
    for(let i=0;i<=xSteps;i++){const a=maxX*i/xSteps;svg.append(S('line',{x1:x(a),x2:x(a),y1:32,y2:246,class:'dp-divider'}));txt(x(a),264,fmt(a),'middle')}for(let i=0;i<=4;i++){const b=maxY*i/4;svg.append(S('line',{x1:left,x2:right,y1:y(b),y2:y(b),class:'dp-divider'}));txt(left-7,y(b)+4,fmt(b),'end')}
    txt(left,17,pc.yLabel);txt(right,296,pc.xLabel,'end');
    let active=0;const marks=[],buttons=[];
    function paint(){marks.forEach((g,i)=>g.classList.toggle('is-active',i===active));buttons.forEach((b,i)=>b.dataset.active=String(i===active));const p=points[active];if(p){directLabel(svg,p,x(p.x),y(p.y),pw);out.textContent=p.name+' · '+pc.xLabel+': '+fmt(p.x)+' · '+pc.yLabel+': '+fmt(p.y)+' · '+fmt(p.minutes)+' dk'}}
    points.forEach((p,i)=>{const g=S('g',{class:'decision-mark',tabindex:0,role:'button','aria-label':p.name}),cx=x(p.x),cy=y(p.y);
     g.append(S('circle',{cx,cy,r:22,fill:'transparent'}),S('circle',{cx,cy,r:11,class:'dp-halo'}),S('circle',{cx,cy,r:5,class:i===0?'dp-candidate':'dp-target'}));
     const b=E('button','',p.name);b.type='button';
     for(const el of [g,b]){el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){active=i;paint()}});el.addEventListener('focus',()=>{active=i;paint()});el.addEventListener('click',()=>{active=i;paint()})}
     g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();active=i;paint()}});
     marks.push(g);buttons.push(b);svg.append(g);ticker.append(b);
    });context.append(svg,ticker,out);paint();
   }
   if(context&&data.peers){
    context.append(E('p','decision-note',data.peerNote));const list=E('div','decision-peers');
    data.peers.forEach(p=>list.append(E('span','',p.name+' · '+(names[p.role]||p.role)+' · '+fmt(p.minutes)+' dk')));context.append(list);
   }
   if(context&&data.fitness){
    context.append(E('p','decision-note',data.fitnessScope));
    const svg=S('svg',{...viewAttrs(pw),class:'decision-plot',role:'group','aria-label':'Beşiktaş fiziksel referansı'}),out=E('p','decision-readout'),ticker=E('div','decision-ticker');out.setAttribute('aria-live','polite');
    const x=v=>left+(right-left)*v/250,y=v=>246-214*v/10;
    const txt=(a,b,t,anchor='start')=>svg.append(S('text',{x:a,y:b,'text-anchor':anchor,class:'dp-label'},t));
    for(let n=0;n<=250;n+=pw<300?100:50){svg.append(S('line',{x1:x(n),x2:x(n),y1:32,y2:246,class:'dp-divider'}));txt(x(n),264,String(n),'middle')}
    for(let n=0;n<=10;n+=2){svg.append(S('line',{x1:left,x2:right,y1:y(n),y2:y(n),class:'dp-divider'}));txt(left-7,y(n)+4,String(n),'end')}
    txt(left,17,'En yüksek hız · m/sn');txt(right,296,'Sprint mesafesi · m/90','end');
    let active=0;const marks=[],buttons=[];
    const paint=()=>{marks.forEach((g,i)=>g.classList.toggle('is-active',i===active));buttons.forEach((b,i)=>b.dataset.active=String(i===active));const p=data.fitness[active];out.textContent=p.name+' · '+fmt(p.x)+' m/90 · '+fmt(p.y)+' m/sn · '+fmt(p.minutes)+' dk'+(p.minutes<900?' · kısa kesit':'')};
    data.fitness.forEach((p,i)=>{
     const g=S('g',{class:'decision-mark',tabindex:0,role:'button','aria-label':p.name}),cx=x(p.x),cy=y(p.y);
     g.append(S('circle',{cx,cy,r:22,fill:'transparent'}),S('circle',{cx,cy,r:11,class:'dp-halo'}),S('circle',{cx,cy,r:5,class:p.minutes>=900?'dp-candidate':'dp-target'}));
     const b=E('button','',p.name);b.type='button';
     for(const el of [g,b]){el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){active=i;paint()}});el.addEventListener('focus',()=>{active=i;paint()});el.addEventListener('click',()=>{active=i;paint()})}
     g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();active=i;paint()}});
     marks.push(g);buttons.push(b);svg.append(g);ticker.append(b);
    });
    context.append(svg,ticker,out);paint();
   }
   }
   let requested=0,timer,programmatic=false;
   const offset=i=>slides[i].getBoundingClientRect().left-track.getBoundingClientRect().left+track.scrollLeft;
   const current=()=>slides.reduce((b,_,i)=>Math.abs(offset(i)-track.scrollLeft)<Math.abs(offset(b)-track.scrollLeft)?i:b,0);
   let last=0;function sync(){const i=current();if(i!==last){last=i;slides[i].dispatchEvent(new CustomEvent('hpa:chart-slide',{bubbles:true}))}count.textContent=(i+1)+' / '+slides.length+' · '+(slides[i].querySelector?.('h3')?.textContent?.trim()||'Grafik');prev.disabled=i===0;next.disabled=i===slides.length-1;}
   function go(i){clearTimeout(timer);programmatic=true;requested=Math.max(0,Math.min(slides.length-1,i));track.scrollTo({left:offset(requested),behavior:rm.matches?'instant':'smooth'});sync()}
   prev.onclick=()=>go(requested-1);next.onclick=()=>go(requested+1);
   for(const type of ['pointerdown','touchstart','wheel','focusin'])track.addEventListener(type,()=>{programmatic=false;requested=current()},{passive:true});
   const onScroll=()=>{if(!programmatic)requested=current();sync();clearTimeout(timer);timer=setTimeout(()=>{requested=current();programmatic=false;sync()},150)};
   track.addEventListener('scroll',()=>{const scheduler=globalThis.__AG_SCHEDULER__;if(scheduler?.scheduleOnce)scheduler.scheduleOnce(track,onScroll,{allowReducedMotion:true});else onScroll()},{passive:true});
   track.addEventListener('keydown',e=>{if(e.target!==track)return;if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();go(e.key==='Home'?0:e.key==='End'?slides.length-1:requested+(e.key==='ArrowLeft'?-1:1))}});
   roleRender();compareRender();contextRender();sync();
   let lastWidth=plotWidth(compare);
   if('ResizeObserver' in window){const observer=new ResizeObserver(()=>{const width=plotWidth(compare);if(width===lastWidth)return;lastWidth=width;compareRender(true);contextRender();go(requested)});observer.observe(track)}

  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
