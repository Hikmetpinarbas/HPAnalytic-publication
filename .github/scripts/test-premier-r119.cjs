'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
const cb=read('premier-besiktas-stoper.html');
assert.ok(cb.includes('/portraits/rrahmani.webp')&&!cb.includes('fotoğraf bekleniyor'));
assert.ok(fs.statSync('assets/cover-r117/portraits/rrahmani.webp').size>1000);
const credits=JSON.parse(read('assets/cover-r117/credits.json'));
assert.match(credits.rrahmani.source,/sscnapoli\.it/);
assert.match(credits.rrahmani.local_sha256,/^[a-f0-9]{64}$/);
const ctx={};vm.runInNewContext(read('assets/mercek-r114/carousel-data.js'),ctx);
for(const k of ['kislyak','boteli','hadj-moussa','besiktas-stoper']){
 const h=read('premier-'+k+'.html');
 if(['kislyak','boteli'].includes(k))assert.ok(h.includes('data-hpa-flow='));
 else if(k==='besiktas-stoper')assert.ok(h.includes('data-hpa-cb-compact'));
 else assert.equal((h.match(/data-mercek-carousel=/g)||[]).length,1);
 assert.ok(ctx.HPAMercekCards[k].length>=2);
 for(const c of ctx.HPAMercekCards[k])for(const p of c.players)assert.equal(p.values.length,c.metrics.length);
}
assert.equal(ctx.HPAMercekCards['besiktas-stoper'].length,5);
assert.equal(ctx.HPAMercekCards.boteli.length,2);
assert.ok(!read('premier-kislyak.html').includes('son üçte birin alt kümesi'));
console.log('R119: cover, attribution, four curated article carousels and terminology PASS');
