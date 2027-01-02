const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),crypto=require('crypto');const [scene,brief]=process.argv.slice(2),B=JSON.parse(fs.readFileSync(brief,'utf8'));
globalThis.NZ_BOIL_TEST=true;globalThis.RS={story:B,clamp:x=>Math.max(0,Math.min(1,x)),define:d=>{assert.equal(d.scenes.length,6)}};
vm.runInThisContext(fs.readFileSync(scene,'utf8'));const {pose,impacts,dt,G,R,Y,end}=NZ_BOIL_TEST,states=[],hash=b=>crypto.createHash('sha256').update(b).digest('hex');
let prev=pose(0),n=0,min=1e9,maxStep=0,apex=[],maxGroundError=0;
for(let i=0;i<576;i++){let t=i/60,p=pose(t),q=nzBoilLineState(t);assert(p.h>=0);maxGroundError=Math.max(maxGroundError,Math.abs(p.y+p.ry+p.h-Y));assert(maxGroundError<1e-8);assert(p.x-p.rx>0&&p.x+p.rx<720);assert(p.y-p.ry>320);assert(p.x>=prev.x&&Math.hypot(p.x-prev.x,p.y-prev.y)<8);
 if(i>0){let step=Math.hypot(p.x-prev.x,p.y-prev.y);min=Math.min(min,step);maxStep=Math.max(maxStep,step)}
 if(t>=end){assert(p.h===0&&Math.abs(p.y+p.ry-Y)<1e-8);n++}
 assert(Math.abs(p.rot-(p.x-105)/R)<1e-8);prev=p;states.push(JSON.stringify(q));
 // Texture disabled must give exactly the same physical state; its counter alone changes.
 globalThis.NZ_BOIL_OFF=true;const off=nzBoilLineState(t);globalThis.NZ_BOIL_OFF=false;assert.equal(off.texture,0);assert.deepEqual({...off,texture:q.texture},q);
}
for(let i=0;i<impacts.length;i++){let t=impacts[i];assert(Math.abs(pose(t).y+pose(t).ry-Y)<1e-7);if(i<dt.length){let h=pose(t+dt[i]/2).h;assert(Math.abs(h-G*dt[i]**2/8)<1e-7);if(i>0)assert(h<apex.at(-1));apex.push(h)}}
for(let i=575;i>=0;i--)assert.equal(JSON.stringify(nzBoilLineState(i/60)),states[i]);assert.equal(new Set(states).size,576);
assert(min>0&&n>60&&impacts.length===6);
console.log(JSON.stringify({samples:576,state_unique:576,reverse_seeks:576,contacts:impacts.length,rollSamples:n,minCenterStep:min,maxStep,maxGroundError,apex,end,G,R,groundPenetration:0,textureIndependent:576,state_sha256:hash(states.join('\n')),source_sha256:hash(fs.readFileSync(scene)),brief_sha256:hash(fs.readFileSync(brief)),preset:B.boilLine.preset,pixel_qa:false}));
