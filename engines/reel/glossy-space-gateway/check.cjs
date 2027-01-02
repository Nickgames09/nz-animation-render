const assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{state,clearance,N,FPS}=require(process.argv[2]),key=process.argv[3],hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const states=[],paths=[];let min_clearance=Infinity,collision_checks=0,max_step=0,max_ring_step=0,previous=null;
for(let i=0;i<N;i++){const q=state(key,i/FPS),c=clearance(q);assert.equal(c.length,6);for(const v of c){assert(v>.1,'physical clearance');min_clearance=Math.min(min_clearance,v);collision_checks++;}
 if(previous){for(let j=0;j<3;j++)max_step=Math.max(max_step,Math.hypot(...q.beads[j].c.map((v,k)=>v-previous.beads[j].c[k])));max_step=Math.max(max_step,Math.hypot(...q.camera.map((v,k)=>v-previous.camera[k])));max_ring_step=Math.max(max_ring_step,Math.hypot(...q.ring.rot.map((v,k)=>v-previous.ring.rot[k])));}
 states.push(hash(q));paths.push([q.beads.map(p=>p.c),q.ring.rot,q.camera]);previous=q;}
assert.equal(new Set(states).size,N);assert(max_step>0&&max_step<.08&&max_ring_step>0&&max_ring_step<.03);
for(let i=N-1;i>=0;i--)assert.equal(hash(state(key,i/FPS)),states[i]);
console.log(JSON.stringify({unique:N,reverse:N,collision_checks,min_clearance,max_step,max_ring_step,state_sha256:hash(states),trajectory_sha256:hash(paths)}));
