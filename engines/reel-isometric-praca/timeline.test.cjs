const {test}=require('node:test'), assert=require('node:assert/strict');const {FRAME_COUNT,FPS,stateAt}=require('./timeline.js');
test('true 60Hz, unique deterministic states, all progress monotonic, bus moves on the road only',()=>{
 let prev=stateAt(0),moves=0,truckMoves=0;
 for(let i=0;i<FRAME_COUNT;i++){let s=stateAt(i/FPS);assert.deepEqual(s,stateAt(i/FPS));for(const k of ['path','lawn','fountain','trees','benches','bus','walk'])assert.ok(s[k]>=prev[k]-1e-9,k);
 assert.ok(s.truck<=prev.truck+1e-9&&s.truck>=-4.20-1e-9&&s.truck+1.45<=4.48);if(s.truck<prev.truck-1e-7)truckMoves++;
 assert.ok(s.bus>=-4.42&&s.bus+1.80<=4.42);if(s.bus>prev.bus+1e-7)moves++;
 assert.ok(s.ripple>=prev.ripple);prev=s;
 }
 assert.equal(FRAME_COUNT,540);assert.ok(moves===Math.round((require("./timeline.js").BUS_STOP-require("./timeline.js").BUS_START)*FPS)&&truckMoves>200);assert.equal(prev.t,539/60);assert.ok(prev.walk>.99&&prev.trees===1&&prev.fountain===1);
});
