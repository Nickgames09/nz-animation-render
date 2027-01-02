const assert=require('node:assert/strict'),{createHash}=require('node:crypto');const {setup,state,N,FPS,P}=require(process.argv[2]);
const key=process.argv[3],parts=setup(key),digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const states=[],path=[],landings=new Set();let support_checks=0,body_overlap=0,max_step=0,min_support=Infinity,previous=null;
const intervals=(a,b,axis,dim)=>Math.max(0,Math.min(a[axis]+a[dim]*P/2,b[axis]+b[dim]*P/2)-Math.max(a[axis]-a[dim]*P/2,b[axis]-b[dim]*P/2));
for(let i=0;i<N;i++){
 const q=state(key,i/FPS),active=q.parts.filter(p=>p.visible);assert(active.length>0);
 for(const p of active){assert(p.cy>=p.y-1e-7);if(p.settled){landings.add(p.i);assert(Math.abs(p.cy-p.y)<1e-6);
 if(!p.supports.length){assert(Math.abs(p.cy-p.h/2)<1e-7);support_checks++}
 for(const j of p.supports){const b=q.parts[j];assert(b.visible&&b.settled);assert(Math.abs(p.cy-p.h/2-b.cy-b.h/2)<1e-7);
 const area=intervals(p,b,'x','a')*intervals(p,b,'z','b');assert(area>=.99);min_support=Math.min(min_support,area);support_checks++;}}
 }
 for(let a=0;a<active.length;a++)for(let b=a+1;b<active.length;b++){const p=active[a],r=active[b],vertical=Math.min(p.cy+p.h/2,r.cy+r.h/2)-Math.max(p.cy-p.h/2,r.cy-r.h/2);if(vertical>1e-6&&intervals(p,r,'x','a')>1e-6&&intervals(p,r,'z','b')>1e-6)body_overlap++}
 if(previous){for(const p of active)if(previous.parts[p.i].visible)max_step=Math.max(max_step,Math.abs(p.cy-previous.parts[p.i].cy));assert(Math.hypot(...q.camera.map((x,j)=>x-previous.camera[j]))<.05);}
 states.push(digest(q));path.push(q.parts.map(p=>[p.x,p.cy,p.z,p.visible]));previous=q;
}
assert.equal(new Set(states).size,N);assert.equal(body_overlap,0);assert.equal(landings.size,9);assert(max_step<.45&&support_checks>1000);
for(let i=N-1;i>=0;i--)assert.equal(digest(state(key,i/FPS)),states[i]);
console.log(JSON.stringify({unique:N,reverse:N,landings:landings.size,body_overlap,support_checks,min_support,max_step,state_sha256:digest(states),trajectory_sha256:digest(path)}));
