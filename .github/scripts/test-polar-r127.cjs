'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx={};vm.runInNewContext(fs.readFileSync('assets/mercek-polar-r127/models.js','utf8'),ctx);
const models=ctx.HPAPolarModels;assert.equal(Object.keys(models).length,15);
for(const [key,m] of Object.entries(models)){
 assert.ok(m.scope&&m.axes.length>=2&&m.frames.length,key);
 for(const a of m.axes)assert.ok(a.label&&a.max>0,key);
 for(const f of m.frames)for(const s of f.series){
  assert.equal(s.values.length,m.axes.length,key);
  s.values.forEach((v,i)=>assert.ok(v===null||Number.isFinite(v)&&v>=0&&v<=m.axes[i].max+1e-7,key+' '+i));
 }
}
for(const k of ['kislyak','boteli','hadj-moussa','besiktas-stoper']){
 const h=fs.readFileSync('premier-'+k+'.html','utf8');assert.ok(h.includes('data-hpa-polar='));assert.ok(!h.includes('data-sd-adapt=')&&!h.includes('data-hpa-flow=')&&!h.includes('data-mercek-carousel='));
}
assert.equal(models['cb-roles'].frames.length,16);

class E{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.dataset={};this.clientWidth=320;this.scrollLeft=0;this.style={setProperty(){}};this.classList={add(){}}}
 setAttribute(k,v){this.attrs[k]=v} append(...n){this.children.push(...n)}
 replaceChildren(...n){this.children=n} addEventListener(){} scrollBy(){}
}
const hosts=Object.keys(models).map(k=>{const n=new E('div');n.dataset.hpaPolar=k;return n});
const doc={readyState:'complete',querySelectorAll:s=>s==='[data-hpa-polar]'?hosts:[],createElement:t=>new E(t),createElementNS:(_,t)=>new E(t)};
const sandbox={document:doc,window:{},HPAPolarModels:models,requestAnimationFrame:f=>f(),matchMedia:()=>({matches:true})};
sandbox.globalThis=sandbox;vm.runInNewContext(fs.readFileSync('assets/mercek-polar-r127/polar.js','utf8'),sandbox);
assert.ok(hosts.every(n=>n.children.length>=3),'every model mounted');

console.log('PASS: 15 polar models, dimensions, scales and four article mounts');
