import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {state,plan,N,FPS,PRESETS,instancePose} from './timeline.mjs';
const sha=s=>createHash('sha256').update(s).digest('hex');
function bounds(b){const q=instancePose(b);return[q.x-q.sxz/2,q.y-q.sy/2,q.z-q.sxz/2,q.x+q.sxz/2,q.y+q.sy/2,q.z+q.sxz/2];}
const results=[];const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((q,x,i)=>q+x*b[i],0),norm=a=>a.map(x=>x/Math.hypot(...a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],tan=Math.tan(Math.PI/8);
for(const p of PRESETS){const list=plan(p);assert.equal(list.length,24);const states=[],settled=new Set(),appear=new Set();let comparisons=0,contacts=0,minSeparation=Infinity,maxOverlap=0,minX=Infinity,maxX=0,minY=Infinity,maxY=0;
 for(let i=0;i<N;i++){const t=i/FPS,q=state(t,p);states.push(sha(JSON.stringify(q)));const live=q.blocks.filter(Boolean),dir=norm(sub(q.target,q.camera)),right=norm(cross(dir,[0,1,0])),up=cross(right,dir);
  for(const b of live){appear.add(b.i);const a=bounds(b);assert.ok(a[1]>=b.base);for(const x of [a[0],a[3]])for(const y of [a[1],a[4]])for(const z of [a[2],a[5]]){const v=sub([x,y,z],q.camera),d=dot(v,dir),X=360+360*dot(v,right)/(d*tan*720/1280),Y=640-640*dot(v,up)/(d*tan);assert.ok(X>=20&&X<=700&&Y>=100&&Y<=1100);minX=Math.min(minX,X);maxX=Math.max(maxX,X);minY=Math.min(minY,Y);maxY=Math.max(maxY,Y)}if(b.settled){settled.add(b.i);assert.equal(b.base,b.L);assert.equal(b.sy,1);contacts++}
   assert.ok(b.base>=b.L&&b.sxz>0&&b.sxz<=1&&b.sy>0&&b.sy<1.3);
   if(b.L>0){const support=live.find(s=>s.x===b.x&&s.z===b.z&&s.L===b.L-1);assert.ok(support&&support.settled);assert.equal(support.base+support.sy,b.L);}}
  for(let j=0;j<live.length;j++)for(let k=j+1;k<live.length;k++){comparisons++;const a=bounds(live[j]),b=bounds(live[k]),d=[0,1,2].map(x=>Math.min(a[x+3],b[x+3])-Math.max(a[x],b[x]));const overlap=Math.max(0,d[0])*Math.max(0,d[1])*Math.max(0,d[2]);maxOverlap=Math.max(maxOverlap,overlap);assert.ok(overlap<1e-9);minSeparation=Math.min(minSeparation,Math.max(...d.map(v=>-v)));}
 }
 for(let i=N-1;i>=0;i--)assert.equal(sha(JSON.stringify(state(i/FPS,p))),states[i]);
 assert.equal(new Set(states).size,N);assert.equal(appear.size,24);assert.equal(settled.size,24);
 results.push({profile:p,frames:N,unique:N,reverse:N,blocks:24,settled:24,contacts,comparisons,maxOverlap,minSeparation,minX,maxX,minY,maxY,state_sha256:sha(JSON.stringify(states))});
}
console.log(JSON.stringify(results));
