'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),asset=path.join(root,'assets/mercek-r114'),ctx={};
vm.runInNewContext(fs.readFileSync(path.join(asset,'carousel-data.js'),'utf8'),ctx);
const cards=ctx.HPAMercekCards;
for(const slug of ['kislyak','boteli','hadj-moussa','besiktas-stoper']){
 const html=fs.readFileSync(path.join(root,'premier-'+slug+'.html'),'utf8');
 if(['kislyak','boteli'].includes(slug))assert.ok(html.includes('data-hpa-flow='),slug+' flow');
 else if(slug==='besiktas-stoper')assert.ok(html.includes('data-hpa-cb-compact'),slug+' compact');
 else assert.equal((html.match(/data-mercek-carousel=/g)||[]).length,1,slug+' carousel');
 assert.equal((html.match(/data-hpa-scene=/g)||[]).length,1,slug+' scene');
 assert.match(html,/id="mercek"/);
 assert.ok(cards[slug].length>=2);
 for(const c of cards[slug]){
  assert.ok(['pizza','percentile','rings','parts'].includes(c.kind));
  assert.ok(c.scope&&c.title&&c.players.length&&c.metrics.length);
  for(const m of c.metrics)assert.ok(m.label&&Number.isFinite(m.max)&&m.max>0);
  for(const p of c.players){
   assert.equal(p.values.length,c.metrics.length,c.title+' '+p.name);
   p.values.forEach(v=>assert.ok(v===null||Number.isFinite(v)&&v>=0,c.title+' value'));
  }
 }
}
for(const name of ['carousel.js','scene.js','init.js','webgl.js','attack-data.js','carousel-data.js','carousel.css','mercek.css','vendor/three.min.js','vendor/three-LICENSE'])assert.ok(fs.statSync(path.join(asset,name)).size>0,name);
console.log('PASS: 4 Mercek sections, scoped cards, 4 separate tactical scenes and assets');
