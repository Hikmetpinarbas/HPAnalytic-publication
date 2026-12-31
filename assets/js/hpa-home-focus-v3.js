/* Home-only art adapter. Existing V3 and single scheduler remain sole authorities. */
(() => {
 const ns='http://www.w3.org/2000/svg';
 const make=(name,attrs)=>{const el=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el};
 const mount=document.querySelector('[data-hpa-art="cloud-editorial-draft"] #hpa-saha-mount');
 if(!mount)return;
 const boot=()=>{
  const svg=mount.querySelector('.hpai-svg'), root=svg?.querySelector('.hpai-cells'), defs=svg?.querySelector('defs');
  const info=mount.querySelector('.hpai-info'), ticker=mount.querySelector('.hpai-tk-view');
  if(!svg||!root||!defs||!info||!ticker)return false;
  if(svg.dataset.hpaArtV3)return true;
  svg.dataset.hpaArtV3='true';
  const light=make('radialGradient',{id:'hpa-art-v3-focus',cx:'38%',cy:'31%',r:'82%'});
  for(const [offset,c,o] of [['0%','#F4F2EC',.28],['36%','#F4F2EC',.14],['70%','#B4FF39',.055],['100%','#0A0A0C',.07]])light.append(make('stop',{offset,'stop-color':c,'stop-opacity':o}));
  defs.append(light);
  const mask=make('mask',{id:'hpa-art-v3-mask',maskUnits:'userSpaceOnUse',x:0,y:0,width:105,height:68});
  mask.append(make('rect',{x:0,y:0,width:105,height:68,fill:'white'}));
  const hole=make('rect',{x:0,y:0,width:0,height:0,fill:'black'});
  mask.append(hole);defs.append(mask);
  const veil=make('rect',{x:0,y:0,width:105,height:68,fill:'#0A0A0C',mask:'url(#hpa-art-v3-mask)','data-hpa-art-veil':'','aria-hidden':'true','pointer-events':'none'});
  svg.insertBefore(veil,root);
  const stage=svg.closest('.hpai-stage');
  stage.addEventListener('click',e=>{
   if(e.target===stage||e.target.closest('.hpai-direction,.hpai-legend')){
    if(root.querySelector('.hpai-cell.is-pinned'))svg.dispatchEvent(new MouseEvent('click',{bubbles:true}));
   }
  });
  function update(){
   const active=root.querySelector('.hpai-cell[data-ag-hover="true"].is-active')||root.querySelector('.hpai-cell.is-pinned.is-active')||root.querySelector('.hpai-cell.is-active');
   const uniform=root.querySelectorAll('.hpai-cell.is-active').length===1 || !!root.querySelector('.hpai-cell[data-ag-hover="true"].is-active');
   const focused=!!active&&uniform;
   if(svg.dataset.artFocus!==String(focused))svg.dataset.artFocus=String(focused);
   if(!focused){return}
   const rect=active.querySelector('rect');
   for(const k of ['x','y','width','height'])hole.setAttribute(k,rect.getAttribute(k));

  }
  const observer=new MutationObserver(update);
  observer.observe(root,{attributes:true,subtree:true,attributeFilter:['class','data-ag-hover','data-ag-selected']});
  observer.observe(info,{childList:true});
  observer.observe(ticker,{childList:true,subtree:true});
  addEventListener('pagehide',e=>{if(!e.persisted)observer.disconnect()});update();
  return true;
 };
 if(!boot()){const mo=new MutationObserver(()=>{if(boot())mo.disconnect()});mo.observe(mount,{childList:true,subtree:true});addEventListener('pagehide',e=>{if(!e.persisted)mo.disconnect()})}
})();