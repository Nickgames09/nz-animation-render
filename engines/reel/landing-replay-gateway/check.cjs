const assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{state,path,R,N,FPS,INTERVAL}=require(process.argv[2]),key=process.argv[3],hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const states=[],paths=[];let ground_contacts=0,max_slip=0,min_ghost_gap=9,ghost_checks=0,max_step=0,previous=null;
for(let i=0;i<N;i++){const q=state(key,i/FPS);assert(Math.abs(q.y-R)<1e-10);ground_contacts++;
 assert(Math.abs(q.roll*R+(q.x-path(key,0)))<1e-7);
 if(previous){const dx=q.x-previous.x;assert(dx>0);max_step=Math.max(max_step,dx);max_slip=Math.max(max_slip,Math.abs(dx+(q.roll-previous.roll)*R));}
 for(let j=0;j<q.ghosts.length;j++){const p=q.ghosts[j],gap=q.x-p.x-2*R;assert(Math.abs(p.t/INTERVAL-Math.round(p.t/INTERVAL))<1e-8&&p.t<i/FPS&&Math.abs(path(key,p.t)-p.x)<1e-8);assert(gap>=.15-1e-8);min_ghost_gap=Math.min(min_ghost_gap,gap);ghost_checks++;
 if(j>0){const gap2=p.x-q.ghosts[j-1].x-2*R;assert(gap2>=.15-1e-8);min_ghost_gap=Math.min(min_ghost_gap,gap2);ghost_checks++;}}
 states.push(hash(q));paths.push([q.x,q.roll,q.camera]);previous=q;
}
assert.equal(new Set(states).size,N);assert.equal(ground_contacts,540);assert(max_slip<1e-7&&min_ghost_gap>=.15&&ghost_checks>1000&&0<max_step&&max_step<.08);
for(let i=N-1;i>=0;i--)assert.equal(hash(state(key,i/FPS)),states[i]);
console.log(JSON.stringify({unique:N,reverse:N,ground_contacts,max_slip,min_ghost_gap,ghost_checks,max_step,state_sha256:hash(states),trajectory_sha256:hash(paths)}));
