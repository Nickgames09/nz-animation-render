const assert=require('node:assert/strict');const {state}=require('./timeline.cjs');
assert.equal(state(0).mark,false);assert.equal(state(3.95).mark,true);
let prev=-Infinity,contacts=0;
for(let i=0;i<480;i++){const s=state(i/60);assert.ok(s.height>=s.contact-1e-9);assert.ok(s.angle>prev);prev=s.angle;if(Math.abs(s.height-s.contact)<1e-8)contacts++;if(s.slide>0){assert.ok(s.height>.95);assert.ok(s.mark)}assert.ok(s.slide<=1.15);}
assert.ok(contacts>8);assert.equal(state(8-1/60).slide,1.15);
for(const t of [0,2,3.95,5,7.9])assert.deepEqual(state(t),state(t));
console.log("480 states: contact/min gap, mark after press, tray remains fixed until clearance, deterministic orbit and seeks");
