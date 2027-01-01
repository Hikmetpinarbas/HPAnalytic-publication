/* A single shared Three.js renderer. The glow is decorative; SVG carries the data. */
(function(root){
'use strict';
let renderer,scene,camera,material,texture,failed=false;
function setup(){
 if(renderer)return true;if(failed||!root.THREE)return false;
 try{
  renderer=new THREE.WebGLRenderer({alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'low-power'});
  renderer.setSize(256,256,false);renderer.setPixelRatio(1);
  scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-1,1,1,-1,0,2);camera.position.z=1;
  material=new THREE.ShaderMaterial({
   uniforms:{uMap:{value:null},uStrength:{value:.26}},
   vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
   fragmentShader:'uniform sampler2D uMap; uniform float uStrength; varying vec2 vUv; void main(){vec3 c=texture2D(uMap,vUv).rgb;float vignette=1.0-smoothstep(0.25,0.72,length(vUv-0.5));vec3 base=vec3(0.039,0.039,0.047);gl_FragColor=vec4(mix(base,c,uStrength*vignette),1.0);}'
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),material));return true;
 }catch(e){failed=true;renderer=null;return false}
}
function paint(canvas,colors,w=64,h=64,strength=.26){
 if(!canvas||!setup())return false;
 try{
  const bytes=new Uint8Array(w*h*4);
  for(let i=0;i<w*h;i++){const c=colors[i]||[10,10,12];bytes.set([c[0],c[1],c[2],255],i*4)}
  if(texture)texture.dispose();texture=new THREE.DataTexture(bytes,w,h,THREE.RGBAFormat);
  texture.needsUpdate=true;texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearFilter;
  material.uniforms.uMap.value=texture;material.uniforms.uStrength.value=strength;
  renderer.render(scene,camera);canvas.width=256;canvas.height=256;
  canvas.getContext('2d').drawImage(renderer.domElement,0,0,256,256);return true;
 }catch(e){return false}
}
function dispose(){if(texture)texture.dispose();if(material)material.dispose();scene?.children.forEach(o=>o.geometry?.dispose());renderer?.dispose();renderer=null;scene=null;material=null;texture=null}
root.HPAWebGL={paint,dispose};addEventListener('pagehide',dispose);
})(globalThis);
