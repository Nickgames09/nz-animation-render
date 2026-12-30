import assert from 'node:assert/strict';
import {overlap,bounce,idle,follow} from './nz-motion.mjs';
const near=(a,b)=>assert(Math.abs(a-b)<1e-8);
near(overlap(-1,0,3,.5,.5),0);
near(overlap(.5,0,3,.5,.5),1);
near(overlap(3,0,3,.5,.5),0);
for(let i=0;i<=30;i++){
  const t=2.5+i/60;
  assert(overlap(t,0,3,.5,.5)+overlap(t,2.5,5,.5,.5)>.99);
}
near(bounce(-1,0,8),0); near(bounce(0,0,8),0);
assert(bounce(.1,0,8)>0); assert(Math.abs(bounce(2.1,0,8))<.001);
near(idle(0,3,1),0); near(idle(.25,3,1),3);
near(follow(.1,0,1,0,10,.2),0); near(follow(1.2,0,1,0,10,.2),10);
assert(follow(.5,0,1,0,10,.2)<follow(.5,0,1,0,10));
for(const f of [()=>overlap(0,0,1,.8,.8),()=>bounce(NaN,0,1),()=>idle(0,1,-1),()=>follow(0,0,0,1,2)])assert.throws(f);
console.log('OK | overlap sem lacuna, amplitude amortecida, idle e atraso de movimento');
