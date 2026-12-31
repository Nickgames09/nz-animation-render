const assert=require('node:assert/strict');const {state,R,H,CUP}=require('./timeline.cjs');
assert.equal(state(411/60).done,false);
assert.equal(state(412/60).done,true);
let prev=Infinity,first=null,fall=0;for(let i=0;i<540;i++){const q=state(i/60);assert(q.z<=prev+1e-8);prev=q.z;assert(q.y>=-H+R-1e-8);if(q.y<R-1e-8){assert(Math.abs(q.z-CUP)<.30);fall++;if(first===null)first=i;}else assert(Math.abs(q.y-R)<1e-8);assert(q.ghosts.every(g=>g.t<=q.t&&Math.abs(g.z-q.z)>.8));}
assert(state(0).z===6);assert(state(539/60).z===CUP);assert.equal(state(539/60).y,-H+R);assert(first>=360&&first<=430);assert(fall>80);assert(state(539/60).ghosts.length>=5);assert(Math.abs(state(3).roll-(6-state(3).z)/R)<1e-8);
console.log('540 states: monotonic, roll/contact, cup clearance, ghost spacing');