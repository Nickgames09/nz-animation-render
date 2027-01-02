const assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{state,bounds,probes,N,FPS}=require(process.argv[2]);const key=process.argv[3],hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const states=[],paths=[],seenLayers=Array(4).fill(0);let ground_contacts=0,occlusion_checks=0,aperture_checks=0,plane_collisions=0,camera_rotations=0,max_screen=0,previous=null,minParallax=Infinity;
for(let i=0;i<N;i++){const q=state(key,i/FPS);assert.equal(q.layers.length,4);for(const p of q.layers){ground_contacts++;const b=bounds(p,q.camera);max_screen=Math.max(max_screen,...Object.values(b).map(Math.abs));assert(Math.abs(b.minX)<.98&&Math.abs(b.maxX)<.98&&b.minY>-.98&&b.maxY<.98);}
 for(let a=0;a<4;a++)for(let b=a+1;b<4;b++)if(Math.abs(q.layers[a].z-q.layers[b].z)<3.9)plane_collisions++;
 if(q.target[0]!==q.camera[0]||q.target[1]!==q.camera[1])camera_rotations++;
 if(previous){assert(q.camera[0]>previous.camera[0]);const delta=q.layers.map(p=>Math.abs(bounds(p,q.camera).minX-bounds(p,previous.camera).minX));for(let j=1;j<4;j++){assert(delta[j-1]>delta[j]);minParallax=Math.min(minParallax,delta[j-1]-delta[j]);}}
 const p=probes(q);assert(p.layers.length>=2,'Visible distinct depth layers');p.layers.forEach(v=>seenLayers[v.front]++);if(p.over)occlusion_checks+=p.over.hits.length;if(p.aperture)aperture_checks+=p.aperture.holes.length+1;
 states.push(hash(q));paths.push(q.camera);previous=q;
}
assert.equal(new Set(states).size,N);assert.equal(ground_contacts,2160);assert.equal(plane_collisions,0);assert.equal(camera_rotations,0);assert(occlusion_checks>540&&aperture_checks>540&&seenLayers.every(x=>x>30)&&minParallax>0);
for(let i=N-1;i>=0;i--)assert.equal(hash(state(key,i/FPS)),states[i]);
console.log(JSON.stringify({unique:N,reverse:N,ground_contacts,occlusion_checks,aperture_checks,plane_collisions,camera_rotations,max_screen,minParallax,seenLayers,state_sha256:hash(states),trajectory_sha256:hash(paths)}));
