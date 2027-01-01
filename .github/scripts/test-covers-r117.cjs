'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
for(const slug of ['kislyak','boteli','hadj-moussa','besiktas-stoper']){
 const s=fs.readFileSync(path.join(root,'premier-'+slug+'.html'),'utf8');
 assert.ok(s.includes('/og/r117/'+slug+'/hero.webp'));
 assert.ok(s.includes('/cover-credits-r117.html'));
 for(const f of ['hero.webp','hero-mobile.webp','link.jpg','x.jpg','instagram.jpg','whatsapp.jpg','tiktok.jpg']){
  assert.ok(fs.statSync(path.join(root,'og/r117',slug,f)).size>1000);
 }
 if(slug==='besiktas-stoper')assert.equal((s.match(/data-cb-r117/g)||[]).length,4);
}
const c=JSON.parse(fs.readFileSync(path.join(root,'assets/cover-r117/credits.json'),'utf8'));
assert.match(c.rrahmani.source,/sscnapoli\.it/);assert.ok(c.rrahmani.local_sha256&&c.rrahmani.modified);assert.ok(fs.statSync(path.join(root,'assets/cover-r117',c.rrahmani.local_file)).size>1000);
for(const k of ['kislyak','boteli','hadj','milenkovic','pereira','solet'])assert.ok(c[k].source&&c[k].license_url);
console.log('PASS: 4 covers × 7 sizes, 4 CB figures, attribution and sourced Rrahmani portrait');
