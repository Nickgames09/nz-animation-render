import test from 'node:test';import assert from 'node:assert/strict';
import {FRAME_COUNT,FPS,STOPS,SUPPORT,referenceAt} from './timeline.mjs';
test('route has three parabolic jumps, all grounded foot centers are supported and checkpoint settles',()=>{
 let jumps=0,air=false,last;
 for(let i=0;i<FRAME_COUNT;i++){
  let p=referenceAt(i/FPS);
  assert(Object.values(p).every(v=>typeof v==='boolean'||Number.isFinite(v)));
  if(!p.air)assert(SUPPORT(p.x,p.z,p.i),JSON.stringify(p));
  if(p.air&&!air)jumps++;
  if(last)assert(Math.hypot(p.x-last.x,p.y-last.y,p.z-last.z)<.48);
  air=p.air;last=p;
 }
 assert.equal(jumps,3);assert.equal(last.z,STOPS[3].b[1]);assert(!last.air);
});
