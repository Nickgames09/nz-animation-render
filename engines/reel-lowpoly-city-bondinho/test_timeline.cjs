const assert=require('node:assert/strict'),{state,cable}=require('./timeline.cjs');
let prev=null;
for(let i=0;i<540;i++){const s=state(i/60);assert.ok(s.u>=.08-1e-9&&s.u<=.92+1e-9);if(prev){assert.ok(s.u>=prev.u-1e-9);if(s.u>prev.u)assert.ok(s.z<prev.z);}
 for(const w of s.wheels){const p=cable(w.u);assert.ok(Math.abs(w.x-p.x)<1e-9&&Math.abs(w.z-p.z)<1e-9&&Math.abs(w.y-p.y-.205)<1e-9);}
 assert.ok(Math.abs(s.roofY-(s.cableY-.46))<1e-9);assert.ok(Math.abs(s.sway)<=.04);prev=s;
}
assert.equal(state(0).u,.08);assert.equal(state(8.9).u,.92);assert.ok(state(8.9).arrived);
for(const t of [0,2,5,7.9,8.9])assert.deepEqual(state(t),state(t));
console.log('540 states: monotone trajectory, wheel/cable contact, hanging cabin fixed joint, smooth arrival, deterministic camera');
