/* Atölye heading atmospheric light — decorative only, no data or independent clock. */
(()=>{
 'use strict';
 const stage=document.querySelector('main#ana>section.at>.bs');
 const sch=window.__AG_SCHEDULER__;
 if(!stage||!sch||typeof sch.scheduleOnce!=='function')return;
 const rm=matchMedia('(prefers-reduced-motion: reduce)');
 let canvas,gl,res=null,visible=false,pointer=[.76,.83],lost=false,disposed=false;
 const id='atolye-editorial-light';
 const vs='attribute vec2 p; varying vec2 v; void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
 const fs=`precision mediump float;varying vec2 v;uniform vec2 u_light;
 void main(){ vec2 d=(v-u_light)*vec2(1.,.75);
 float beam=1.-smoothstep(.02,.82,length(d));
 float feather=beam*beam;
 vec3 white=vec3(.957,.949,.925);
 vec3 lime=vec3(.706,1.,.224);
 // White key light; minute lime edge is brand atmosphere, not a data encoding.
 vec3 col=mix(white,lime,.09*(1.-beam));
 gl_FragColor=vec4(col,clamp(feather*.16,0.,.16)); }`;
 function compile(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);return null;}return s;}
 function free(){if(!res||!gl)return;gl.deleteBuffer(res.buf);gl.deleteProgram(res.prog);gl.deleteShader(res.a);gl.deleteShader(res.b);res=null;}
 function build(){if(!gl||lost)return false;free();const a=compile(gl.VERTEX_SHADER,vs),b=compile(gl.FRAGMENT_SHADER,fs);
 if(!a||!b){if(a)gl.deleteShader(a);if(b)gl.deleteShader(b);return false;}
 const prog=gl.createProgram();gl.attachShader(prog,a);gl.attachShader(prog,b);gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){gl.deleteProgram(prog);gl.deleteShader(a);gl.deleteShader(b);return false;}
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 res={a,b,buf,prog,p:gl.getAttribLocation(prog,'p'),u:gl.getUniformLocation(prog,'u_light')};return true;}
 function fallback(){stage.dataset.hpaLight='fallback';if(canvas){canvas.hidden=true;canvas.style.display='none';}}
 function ensure(){if(canvas)return !!res&&!lost;canvas=document.createElement('canvas');canvas.className='hpa-editorial-light';canvas.setAttribute('aria-hidden','true');stage.prepend(canvas);
 try{gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,premultipliedAlpha:false,powerPreference:'low-power'});}catch{}
 if(!gl){canvas.remove();fallback();return false;}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;res=null;fallback();});
 canvas.addEventListener('webglcontextrestored',()=>{lost=false;if(build())schedule();else fallback();});
 if(!build()){fallback();return false;}return true;}
 function draw(){if(disposed||rm.matches||document.hidden||!visible||!ensure())return;
 const r=stage.getBoundingClientRect(),dpr=Math.min(1.5,devicePixelRatio||1);const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 gl.viewport(0,0,w,h);gl.useProgram(res.prog);gl.bindBuffer(gl.ARRAY_BUFFER,res.buf);gl.enableVertexAttribArray(res.p);gl.vertexAttribPointer(res.p,2,gl.FLOAT,false,0,0);
 gl.uniform2f(res.u,pointer[0],pointer[1]);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 canvas.hidden=false;canvas.style.removeProperty('display');stage.dataset.hpaLight='active';}
 function schedule(){if(!disposed&&visible&&!document.hidden&&!rm.matches)sch.scheduleOnce(id,draw);}
 function setPointer(e){if(!visible||rm.matches)return;const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;const x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y=Math.max(0,Math.min(1,1-(e.clientY-r.top)/r.height));pointer=[.55+x*.35,.57+y*.35];schedule();}
 const ac=new AbortController(),o={passive:true,signal:ac.signal};
 stage.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')setPointer(e);},o);
 stage.addEventListener('pointerdown',setPointer,o);
 stage.addEventListener('pointerleave',()=>{pointer=[.76,.83];schedule();},o);
 const io=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);if(visible)schedule();else fallback();},{threshold:.01}):null;
 if(io)io.observe(stage);else {visible=true;schedule();}
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;ro?.observe(stage);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)fallback();else queueMicrotask(schedule);},o);
 rm.addEventListener('change',()=>{if(rm.matches)fallback();else schedule();},o);
 window.addEventListener('pageshow',e=>{if(e.persisted)schedule();},o);
 window.addEventListener('pagehide',e=>{fallback();if(e.persisted)return;disposed=true;ac.abort();io?.disconnect();ro?.disconnect();free();canvas?.remove();},{signal:ac.signal});
})();
