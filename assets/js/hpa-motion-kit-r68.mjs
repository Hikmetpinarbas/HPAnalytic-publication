/* Shared motion primitives for all HPA graphic tiers. No independent RAF loop. */
export const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const counts=new WeakMap();
export function countTo(el,n,{enabled=true,duration=.48}={}){
 counts.get(el)?.kill();if(!enabled||reduced()||!window.gsap){el.textContent=Number(n).toLocaleString('tr-TR');return}
 const v={n:0};counts.set(el,gsap.to(v,{n,duration,ease:'power2.out',onUpdate:()=>{el.textContent=Math.round(v.n).toLocaleString('tr-TR')},onComplete:()=>counts.delete(el)}));
}
export function ripple(parent,e,enabled=true){
 if(!enabled||reduced()||!window.gsap||!e.clientX)return;
 const r=parent.getBoundingClientRect(),n=document.createElement('i');n.className='hpa-sp-ripple';n.style.left=e.clientX-r.left+'px';n.style.top=e.clientY-r.top+'px';parent.append(n);
 gsap.to(n,{scale:10,opacity:0,duration:.38,ease:'power2.out',onComplete:()=>n.remove()});
}
export function shakeLocal(el,enabled=true){
 if(!enabled||reduced()||!window.gsap)return;
 gsap.fromTo(el,{x:-1.4,y:.6},{x:0,y:0,duration:.35,ease:'elastic.out(1,0.4)',clearProps:'transform',overwrite:'auto'});
}
export function moveCamera(cam,to,update,{enabled=true,duration=.65}={}){
 if(!enabled||reduced()||!window.gsap){Object.assign(cam,to);update();return null}
 return gsap.to(cam,{...to,duration,ease:'power2.inOut',overwrite:true,onUpdate:update});
}
export function reveal(nodes,{enabled=true,stagger=.012}={}){
 if(!enabled||reduced()||!window.gsap)return null;
 return gsap.fromTo(nodes,{opacity:0},{opacity:1,duration:.3,stagger,clearProps:'opacity',overwrite:true,ease:'power2.out'});
}
export function bootHud(head,telemetry,enabled=true){
 if(!enabled||reduced()||!window.gsap)return;
 return gsap.timeline({defaults:{duration:.24,ease:'power2.out'}})
  .fromTo(head,{opacity:.8,y:4},{opacity:1,y:0,clearProps:'opacity,transform'})
  .fromTo(telemetry,{opacity:.5},{opacity:1,clearProps:'opacity'},'-=.1');
}
export function bindTilt(el,{enabled=()=>true,onPointer=()=>{},signal}={}){
 if(reduced()||!window.gsap)return {reset(){},destroy(){}};
 const x=gsap.quickTo(el,'rotationX',{duration:.5,ease:'power2.out'}),y=gsap.quickTo(el,'rotationY',{duration:.5,ease:'power2.out'});
 const move=e=>{if(!enabled())return;const r=el.getBoundingClientRect(),nx=Math.max(-1,Math.min(1,(e.clientX-r.left)/r.width*2-1)),ny=Math.max(-1,Math.min(1,(e.clientY-r.top)/r.height*2-1));x(-ny*1.5);y(nx*1.5);onPointer(nx,ny)};
 const reset=()=>{x(0);y(0);onPointer(0,0)};
 el.addEventListener('pointermove',move,{passive:true,signal});el.addEventListener('pointerleave',reset,{signal});
 return {reset,destroy(){x.tween?.kill();y.tween?.kill()}};
}
export function bindMagnet(parent,selector='button',signal){
 if(reduced()||!window.gsap||!matchMedia('(pointer:fine)').matches)return;
 parent.addEventListener('pointermove',e=>{const b=e.target.closest(selector);if(!b||!parent.contains(b))return;const r=b.getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)/r.width;gsap.to(b,{x:Math.max(-3,Math.min(3,dx*7)),duration:.18,overwrite:true})},{passive:true,signal});
 parent.addEventListener('pointerout',e=>{const b=e.target.closest(selector);if(b)gsap.to(b,{x:0,duration:.25,overwrite:true})},{signal});
}
export function ambient(scheduler,id,element,frame){
 if(!scheduler||reduced())return ()=>{};
 return scheduler.register(id,frame,{element});
}
export function lockLabel(el,locked){if(el)el.textContent=locked?'SEÇİLİ':'HAZIR'}

// Three-depth parallax and orbital furniture. Data marks never move with the backdrop.
const starsData=Array.from({length:150},(_,i)=>{const rand=n=>{const x=Math.sin((i+1)*n)*43758.5453;return x-Math.floor(x)};return {x:rand(12.3),y:rand(78.1),z:i<75?.35:i<120?.7:1,p:rand(43.2)*6.28}});
export function drawAtmosphere(ctx,size,mouse,t,still=false){
 if(!ctx)return;const {w,h}=size;ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(w*.72,h*.35);
 for(let i=0;i<3;i++){ctx.save();ctx.rotate((still?0:t*.015)+i*.45);ctx.strokeStyle='rgba(180,255,57,'+(.025+i*.012)+')';ctx.lineWidth=1;ctx.setLineDash([16,9,2,9]);ctx.beginPath();ctx.arc(0,0,Math.min(w,h)*(.22+i*.12),0,Math.PI*2);ctx.stroke();ctx.restore()}ctx.restore();
 for(const s of starsData){const a=(.07+.14*s.z)*(still?1:.72+.28*Math.sin(t*.55+s.p));ctx.fillStyle='rgba(216,228,204,'+a+')';ctx.beginPath();ctx.arc(s.x*w-mouse.x*13*s.z,s.y*h-mouse.y*13*s.z,.35+s.z*.6,0,Math.PI*2);ctx.fill()}
}
