'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
class E{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.clientWidth=320;this.scrollLeft=0}
 setAttribute(k,v){this.attrs[k]=v}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=[...nodes]}
 addEventListener(){}
 scrollBy(){}
}
const host=new E('div'),document={readyState:'complete',querySelector:()=>host,createElement:t=>new E(t),createElementNS:(_,t)=>new E(t),createTextNode:t=>({textContent:t})};
const ctx={document,window:{},addEventListener(){},requestAnimationFrame:f=>f(),matchMedia:()=>({matches:true})};ctx.globalThis=ctx;
vm.createContext(ctx);
for(const p of ['assets/mercek-r114/carousel-data.js','assets/mercek-cb-r126/compact.js'])vm.runInContext(fs.readFileSync(p,'utf8'),ctx);
const rail=host.children[0],slides=rail.children;
assert.equal(slides.length,16);
assert.ok(slides.every(s=>s.children[1].children.length===2));
assert.equal(slides.filter(s=>s.children[2].children.some(n=>(n.textContent||'').includes('Kısa örneklem'))).length,4);
assert.ok(fs.readFileSync('premier-besiktas-stoper.html','utf8').includes('data-hpa-polar="cb-roles"'));
assert.ok(!fs.readFileSync('premier-besiktas-stoper.html','utf8').includes('data-mercek-carousel="besiktas-stoper"'));
console.log('PASS: 16 comparisons, 2 metrics each, 4 short-sample notices, no legacy mount');
