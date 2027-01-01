'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8'),base='assets/mercek-flow-r120/';
const d=JSON.parse(read(base+'data.json'));
assert.equal(d.schema,'hpa.mercek.flow.v1');
assert.deepEqual(d.kislyak.zones.map(x=>x.zone),[1,2,3]);
assert.equal(d.kislyak.zones.reduce((s,x)=>s+x.count,0),796);
assert.ok(d.kislyak.roles.every(x=>x.central>0&&x.left>0&&Math.abs(x.left-x.central-x.delta)<1e-8));
assert.equal(d.kislyak.peers.metrics.length,5);
assert.ok(d.kislyak.peers.players.every(p=>p.values.length===5&&p.values.every(Number.isFinite)));
for(const k of ['work','peers'])assert.ok(d.boteli[k].players.every(p=>p.values.length===d.boteli[k].metrics.length));
for(const slug of ['kislyak','boteli']){
 const h=read('premier-'+slug+'.html');
 assert.ok(!h.includes('data-v118-player=')&&!h.includes('data-mercek-carousel='));
 assert.ok(h.includes('/assets/mercek-flow-r120/flow.js')&&h.includes('/assets/mercek-flow-r120/flow.css'));
 assert.ok(h.includes('id="mercek"'));
}
assert.ok(!read('premier-kislyak.html').includes('class="kr-donor-svg"'));
new vm.Script(read(base+'flow.js'));
const css=read(base+'flow.css');
assert.ok(css.includes('prefers-reduced-motion')&&css.includes('touch-action:pan-y')&&css.includes('translate3d'));
console.log('R120: source totals, role deltas, equal flow tiles, scoped pages and motion fallback PASS');
