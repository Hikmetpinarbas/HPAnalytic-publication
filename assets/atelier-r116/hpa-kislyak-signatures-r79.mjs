/* Source-faithful visual families. No fabricated event locations or external engines. */
const NS='http://www.w3.org/2000/svg',A='#B4FF39',B='#FF6B35',I='#F4F2EC',M='#8A8A93',L='#2A2A33';
const E=(t,a={},v)=>{const n=document.createElementNS(NS,t);Object.entries(a).forEach(([k,x])=>n.setAttribute(k,String(x)));if(v!=null)n.textContent=v;return n};
const pt=(x,y,r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a)];
const arc=(x,y,r,a,b)=>{let p=pt(x,y,r,a),q=pt(x,y,r,b);return 'M '+p.join(' ')+' A '+r+' '+r+' 0 '+(b-a>Math.PI?1:0)+' 1 '+q.join(' ')};
function bind(g,j,label,selected,pick){
 g.setAttribute('data-axis',j);g.setAttribute('role','button');g.setAttribute('tabindex','0');
 g.setAttribute('aria-label',label);g.setAttribute('aria-pressed',String(selected));
 g.addEventListener('click',()=>pick(j));
 g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(j,true,g)}});
}
export function reception(svg,d,mode,selected,pick){
 svg.setAttribute('viewBox','0 0 1050 680');svg.replaceChildren();
 const defs=E('defs'),clip=E('clipPath',{id:'r79-pitch-clip'});clip.append(E('rect',{x:6,y:6,width:1038,height:668,rx:5}));defs.append(clip);
 const max=Math.max(1,...d.zones.map(z=>mode==='dagilim'?z.share:Math.abs(z.diff)));
 d.zones.forEach((z,i)=>{
  const col=mode==='fark'&&z.diff<0?B:A,gr=E('radialGradient',{id:'r79-zone-'+i,cx:'50%',cy:'50%',r:'65%'});
  const a=mode==='dagilim'?z.share/max:Math.abs(z.diff)/max;
  gr.append(E('stop',{offset:'0%','stop-color':col,'stop-opacity':.13+.38*a}),E('stop',{offset:'65%','stop-color':col,'stop-opacity':.05+.12*a}),E('stop',{offset:'100%','stop-color':col,'stop-opacity':'.015'}));defs.append(gr);
 });
 svg.append(defs,E('rect',{x:6,y:6,width:1038,height:668,rx:5,fill:'#14151A'}));
 const glow=E('g',{'clip-path':'url(#r79-pitch-clip)'});
 d.zones.forEach((z,i)=>glow.append(E('rect',{x:6+i*346,y:6,width:346,height:668,fill:'url(#r79-zone-'+i+')'})));
 svg.append(glow);
 const lines=E('g',{fill:'none',stroke:M,'stroke-width':2,'stroke-opacity':.7,'pointer-events':'none'});
 lines.append(E('rect',{x:6,y:6,width:1038,height:668,rx:4}),E('path',{d:'M525 6V674'}),E('circle',{cx:525,cy:340,r:91.5}));
 for(const x of [6,879])lines.append(E('rect',{x,y:138,width:165,height:404}));
 for(const x of [6,989])lines.append(E('rect',{x,y:248,width:55,height:184}));
 for(const x of [116,525,934])lines.append(E('circle',{cx:x,cy:340,r:3,fill:M}));
 lines.append(E('path',{d:'M171 266 A91.5 91.5 0 0 1 171 414 M879 266 A91.5 91.5 0 0 0 879 414'}));svg.append(lines);
 d.zones.forEach((z,i)=>{
  const g=E('g'),x=6+i*346,col=mode==='fark'&&z.diff<0?B:A;
  bind(g,i,z.name+(mode==='dagilim'?' · %'+z.share:' · '+z.diff+'/90'),i===selected,pick);
  g.append(E('rect',{x:x+1,y:7,width:344,height:666,fill:'transparent',stroke:i===selected?col:L,'stroke-width':i===selected?3:1,'stroke-dasharray':i===selected?'none':'5 7'}));
  const value=mode==='dagilim'?'%'+z.share:(z.diff>0?'+':'')+z.diff.toFixed(1);
  g.append(E('text',{x:x+173,y:62,fill:col,'text-anchor':'middle','font-size':35,'font-family':'monospace'},value));
  g.append(E('text',{x:x+173,y:641,fill:I,'text-anchor':'middle','font-size':22,'font-family':'system-ui'},z.name.replace(' üçte biri','')));
  svg.append(g);
 });
 svg.append(E('text',{x:1020,y:32,fill:M,'text-anchor':'end','font-size':17,'font-family':'monospace','pointer-events':'none'},'HÜCUM →'));
}
export function silhouette(svg,w,h,d,peer,selected,pick){
 svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.replaceChildren();
 const x=w/2,y=h/2,r=Math.min(w*.37,h*.39,170),base=r*.17,gap=Math.PI/30,ms=d.metrics,cat=d.cats;
 const step=(2*Math.PI-cat.length*gap)/ms.length,colors=[A,A,I,B];
 for(const rr of [base,(base+r)/2,r])svg.append(E('circle',{cx:x,cy:y,r:rr,fill:'none',stroke:L,'stroke-width':1}));
 let angle=-Math.PI/2+gap/2,prev=null;const groups=[];
 const focus=d.players[d.focus],other=d.players[peer];
 function leaf(a,R){
  const tip=pt(x,y,R,a),l=pt(x,y,R*.52,a-step*.44),q=pt(x,y,R*.52,a+step*.44);
  return 'M '+x+' '+y+' Q '+l.join(' ')+' '+tip.join(' ')+' Q '+q.join(' ')+' '+x+' '+y+' Z';
 }
 ms.forEach((m,j)=>{
  if(prev!==null&&prev!==m.cat)angle+=gap;
  const a=angle,b=a+step,mid=(a+b)/2,f=focus.vals[m.k],p=other.vals[m.k],col=colors[cat.indexOf(m.cat)]||A;
  const g=E('g');bind(g,j,m.long+' · '+f.disp+' / '+p.disp,j===selected,pick);
  g.append(E('path',{d:leaf(mid,base+(r-base)*f.p/100),fill:col,'fill-opacity':j===selected?1:.76}));
  g.append(E('path',{d:leaf(mid,base+(r-base)*p.p/100),fill:'none',stroke:B,'stroke-width':j===selected?2.4:1.4,'stroke-opacity':.92}));
  const label=pt(x,y,r*1.12,mid);g.append(E('text',{x:label[0],y:label[1]+3,fill:j===selected?I:M,'font-size':Math.max(9,r*.065),'font-family':'monospace','text-anchor':'middle'},String(j+1).padStart(2,'0')));
  svg.append(g);
  let group=groups.at(-1);if(!group||group.cat!==m.cat){group={cat:m.cat,a,b};groups.push(group)}else group.b=b;
  angle=b;prev=m.cat;
 });
 groups.forEach(g=>svg.append(E('path',{d:arc(x,y,r*1.045,g.a,g.b),fill:'none',stroke:colors[cat.indexOf(g.cat)],'stroke-width':1.6,'pointer-events':'none'})));
 svg.append(E('circle',{cx:x,cy:y,r:base*.22,fill:A,'pointer-events':'none'}));
}
export function validateKislyakScenes(d){
 const r=d?.['hpa.reception.v1'],s=d?.['hpa.signature.v1'];
 if(!r||!Array.isArray(r.zones)||r.zones.length!==3||!r.roles||!Number.isFinite(r.total)||
    r.zones.some(z=>![z.count,z.p90,z.share,z.diff].every(Number.isFinite))||
    r.zones.reduce((a,z)=>a+z.count,0)!==r.total||
    !s||!s.players?.[s.focus]||!Array.isArray(s.metrics)||!s.metrics.length||!Array.isArray(s.order)||
    s.order.some(n=>!s.players[n]||s.metrics.some(m=>!Number.isFinite(s.players[n].vals?.[m.k]?.p))))
  throw Error('İmza kaynağı doğrulanamadı');
 return d;
}
