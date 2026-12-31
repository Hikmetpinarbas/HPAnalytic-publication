/* HPAnalytic R36: low-power, non-data light on the active gallery artwork.
 * One optional WebGL context, no independent animation loop. CSS artwork is
 * always visible. The canvas never intercepts input or covers editorial copy.
 */
(() => {
  'use strict';
  const rail = document.querySelector('#hpf-rail'), sch = window.__AG_SCHEDULER__;
  if (!rail || !sch?.register || !sch?.scheduleOnce) return;
  const rm = matchMedia('(prefers-reduced-motion: reduce)'), ac = new AbortController();
  const opts = {passive:true, signal:ac.signal};
  const id = 'r36-gallery-light';
  let canvas, gl, program, buf, pos, light, visible = false, failed = false, lost = false, art = null;
  const target = [0.78, 0.72], current = [0.78, 0.72];
  const vs = 'attribute vec2 p; varying vec2 v; void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const fs = `precision mediump float; varying vec2 v; uniform vec2 u;
  void main(){
    vec2 d=(v-u)*vec2(1.,.78);
    float key=1.-smoothstep(.03,.68,length(d));
    float rim=1.-smoothstep(.0,.55,length((v-vec2(.91,.13))*vec2(1.,.8)));
    vec3 c=mix(vec3(.96,.95,.92),vec3(.70,1.,.22),.16*key);
    vec3 color=mix(c,vec3(1.,.42,.20),rim*.32);
    gl_FragColor=vec4(color,clamp(key*key*.075+rim*rim*.025,0.,.10));
  }`;
  function shader(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s);
    if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) {gl.deleteShader(s);return null;} return s;
  }
  function free() {
    if (gl && buf) gl.deleteBuffer(buf);
    if (gl && program) gl.deleteProgram(program);
    buf = program = null;
  }
  function build() {
    if (!gl || lost) return false;
    free();
    const a=shader(gl.VERTEX_SHADER,vs), b=shader(gl.FRAGMENT_SHADER,fs);
    if (!a || !b) {if(a)gl.deleteShader(a);if(b)gl.deleteShader(b);return false;}
    program=gl.createProgram();gl.attachShader(program,a);gl.attachShader(program,b);gl.linkProgram(program);
    gl.deleteShader(a);gl.deleteShader(b);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {free();return false;}
    pos=gl.getAttribLocation(program,'p');light=gl.getUniformLocation(program,'u');
    buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    return true;
  }
  function ensure() {
    if (failed || lost) return false;
    if (canvas) return !!program;
    canvas=document.createElement('canvas');canvas.className='hpa-r36-art-light';
    canvas.setAttribute('aria-hidden','true');
    Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'1'});
    try { gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false,premultipliedAlpha:false,powerPreference:'low-power'}); } catch {}
    if (!gl) {failed=true;rail.dataset.hpaWebglLight='fallback';return false;}
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();lost=true;sch.unregister(id);canvas.hidden=true;rail.dataset.hpaWebglLight='fallback';
    },{signal:ac.signal});
    canvas.addEventListener('webglcontextrestored',()=>{
      lost=false;if(build()){canvas.hidden=false;wake();}else {failed=true;rail.dataset.hpaWebglLight='fallback';}
    },{signal:ac.signal});
    if (!build()) {failed=true;rail.dataset.hpaWebglLight='fallback';return false;} return true;
  }
  function select() {
    const next=rail.querySelector('[data-hpf-active="true"] .hpf-art')||rail.querySelector('.hpf-art');
    if(next!==art){art=next;if(canvas&&art)art.append(canvas);}
  }
  function draw() {
    if (!art || !canvas || !program || lost) return;
    const r=art.getBoundingClientRect();if (!r.width || !r.height) return;
    const scale=Math.min(1,640/Math.max(r.width,r.height)),w=Math.max(1,Math.round(r.width*scale)),h=Math.max(1,Math.round(r.height*scale));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    gl.uniform2f(light,current[0],current[1]);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  function wake() {
    if (!visible || document.hidden || rm.matches || !art || !ensure()) return;
    if(canvas.parentElement!==art)art.append(canvas);
    canvas.hidden=false;rail.dataset.hpaWebglLight='active';
    sch.register(id,(_,dt)=>{
      if(!visible||document.hidden||rm.matches||lost)return false;
      const t=Math.min(1,Math.max(.08,dt/110));
      for(let i=0;i<2;i++)current[i]+=(target[i]-current[i])*t;
      draw();
      return Math.abs(target[0]-current[0])+Math.abs(target[1]-current[1])>0.002;
    },{element:rail});
  }
  function sleep() {
    sch.unregister(id);if(canvas)canvas.hidden=true;
    rail.dataset.hpaWebglLight='fallback';
  }
  function refresh() {select();if(visible&&!rm.matches&&!document.hidden)wake();else sleep();}
  function point(e) {
    if (!art || !visible || rm.matches || e.pointerType==='touch')return;
    const r=art.getBoundingClientRect();if(!r.width||!r.height)return;
    target[0]=Math.max(.08,Math.min(.92,(e.clientX-r.left)/r.width));
    target[1]=Math.max(.08,Math.min(.92,1-(e.clientY-r.top)/r.height));wake();
  }
  rail.addEventListener('pointermove',point,opts);
  rail.addEventListener('pointerleave',()=>{target[0]=.78;target[1]=.72;wake();},opts);
  const mo=new MutationObserver(refresh);mo.observe(rail,{subtree:true,attributes:true,attributeFilter:['data-hpf-active']});
  const io='IntersectionObserver' in window?new IntersectionObserver(es=>{visible=es.some(e=>e.isIntersecting);refresh();},{threshold:.05}):null;
  if(io)io.observe(rail);else{visible=true;refresh();}
  const ro='ResizeObserver' in window?new ResizeObserver(()=>{if(visible)wake();}):null;ro?.observe(rail);
  rm.addEventListener('change',refresh,{signal:ac.signal});
  document.addEventListener('visibilitychange',refresh,{signal:ac.signal});
  window.addEventListener('pageshow',refresh,{signal:ac.signal});
  window.addEventListener('pagehide',e=>{
    sleep();if(e.persisted)return;
    ac.abort();io?.disconnect();ro?.disconnect();mo.disconnect();free();canvas?.remove();
  },{signal:ac.signal});
  select();
})();
