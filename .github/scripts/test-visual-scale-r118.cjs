const assert=require('node:assert/strict'),fs=require('node:fs');
const read=n=>JSON.parse(fs.readFileSync('assets/visual-scale-r118/'+n+'.json','utf8'));
const p=read('players'),m=read('metrica'),t=read('topography');
assert.equal(p.players.length,7);
for(const q of p.players){
 for(const x of [q.receptions,q.shots]){assert.equal(x.counts.length,3);assert.ok(x.counts.every(v=>Number.isFinite(v)&&v>=0));assert.ok(x.matches<=q.scope.matches);assert.ok(x.minutes<=q.scope.minutes)}
 for(const a of Object.values(q.actions))if(a.minutes)assert.ok(Math.abs(a.per90-a.count*90/a.minutes)<.001);
 assert.match(q.source_sha256,/^[a-f0-9]{64}$/)
}
assert.equal(m.groups.length,4);assert.equal(m.groups.reduce((a,g)=>a+g.vectors,0),775);
for(const g of m.groups)assert.equal(g.sonar.flat().reduce((a,v)=>a+v,0),g.vectors);
for(const st of m.stints){assert.equal(st.active.length,11);assert.equal(st.nodes.length,11);assert.ok(st.end_frame_exclusive>st.start_frame);for(const e of st.edges){assert.ok(st.active.includes(e.from));assert.ok(st.active.includes(e.to))}for(const n of st.nodes){assert.ok(n.x>=0&&n.x<=105&&n.y>=0&&n.y<=68)}}
for(const h of m.heat)assert.equal(h.cells.reduce((a,v)=>a+v,0),h.frames);
assert.equal(t.teams.length,2);for(const a of t.teams){assert.equal(a.positive.length,360);assert.equal(a.negative.length,360);assert.equal([...a.positive,...a.negative].reduce((s,v)=>s+v,0),a.records)}
for(const f of ['premier-kislyak.html','premier-boteli.html','premier-hadj-moussa.html','premier-besiktas-stoper.html','grafik-skalasi.html']){
 const h=fs.readFileSync(f,'utf8');assert.ok(h.includes('/assets/visual-scale-r118/init.js'),f)
}
console.log('R118: player, coverage, spatial, 11-player stints, direction sectors, page mounts PASS');
