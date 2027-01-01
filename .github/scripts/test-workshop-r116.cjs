'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
(async()=>{
const {validateKislyakScenes}=await import(path.join(root,'assets/atelier-r116/hpa-kislyak-signatures-r79.mjs'));
const d=validateKislyakScenes(JSON.parse(read('assets/atelier-r116/kislyak-scenes.json')));
assert.deepEqual(d['hpa.reception.v1'].zones.map(z=>z.name),['1. Bölge','2. Bölge','3. Bölge']);
const page=read('atolye.html');
for(const c of ['players','scenes','archive'])assert.ok(page.includes('data-collection="'+c+'"'));
for(const c of ['kislyak','boteli','hadj-moussa','besiktas-stoper'])assert.ok(page.includes('data-player="'+c+'"'));
for(const p of ['workshop.js','workshop.css','kislyak-scenes.json','hpa-kislyak-signatures-r79.mjs'])assert.ok(fs.statSync(path.join(root,'assets/atelier-r116',p)).size);
assert.ok(read('atolye-arsiv-r115.html').includes('noindex,follow'));
console.log('PASS: workshop collections, four players, source validation, archive and assets');
})().catch(e=>{console.error(e);process.exit(1)});
