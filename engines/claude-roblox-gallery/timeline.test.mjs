import assert from 'node:assert/strict';
import {stateAt,gaitAt,solveLeg,soleFK,START,END,FPS,DURATION,FRAME_COUNT,WALK_START,WALK_END,STEPS,YAW} from './timeline.mjs';
assert.equal(FRAME_COUNT,DURATION*FPS);
const samples=[], anchor=new Map();
for(let i=0;i<FRAME_COUNT;i++){
 const s=stateAt(i/FPS);samples.push(s);
 assert.ok(s.t>=0&&s.t<15);
 for(const v of [s.gait.pelvis,s.gait.hip,s.gait.L.s,s.gait.R.s,s.gait.L.clearance,s.gait.R.clearance,s.pictureAngle,s.grip,...s.camera])assert.ok(Number.isFinite(v));
 for(const side of ['L','R']){
  const a=s.gait[side], l=solveLeg(a.s-s.gait.pelvis,s.gait.hip,a.clearance),f=soleFK(l.alpha,l.beta);
  assert.ok(Math.abs(f.z-(a.s-s.gait.pelvis))<.0001);
  assert.ok(Math.abs(s.gait.hip+f.y-f.extent-a.clearance)<.002);
  assert.ok(l.beta>=0&&l.beta<Math.PI);
 }
 if(s.gait.step>=0&&s.gait.step<STEPS){
  const side=s.gait.support,a=s.gait[side],key=s.gait.step+side;
  assert.equal(a.clearance,0);
  if(anchor.has(key))assert.equal(a.s,anchor.get(key));else anchor.set(key,a.s);
 }
 if(i){const p=samples[i-1];assert.ok(Math.abs(s.gait.pelvis-p.gait.pelvis)<.04);assert.ok(Math.abs(s.pictureAngle-p.pictureAngle)<.16)}
}
assert.equal(samples[0].gait.pelvis,0);assert.ok(samples.at(-1).gait.pelvis>2.4);
assert.equal(anchor.size,STEPS);
assert.ok(samples.some(s=>s.gait.L.clearance>.14));assert.ok(samples.some(s=>s.gait.R.clearance>.14));
assert.equal(samples[0].pictureAngle,Math.PI);assert.equal(samples.at(-1).pictureAngle,0);
assert.ok(samples.slice(0,Math.floor(7.5*FPS)).every(s=>s.pictureAngle===Math.PI));
for(const s of samples)if(s.pictureAngle>0&&s.pictureAngle<Math.PI)assert.ok(s.grip>.995);
for(const i of [FRAME_COUNT-1,0,98,155,620,452,FRAME_COUNT-3])assert.deepEqual(stateAt(i/FPS),samples[i]);
assert.ok(samples.slice(Math.ceil(12.5*FPS)).every(s=>s.gait.L.clearance===0&&s.gait.R.clearance===0));
const norm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
let worst={x:0,y:0};
for(let f=0;f<FRAME_COUNT;f++){let s=stateAt(f/FPS),c=s.camera.slice(0,3),target=s.camera.slice(3),F=norm(sub(target,c)),R=norm(cross(F,[0,1,0])),U=cross(R,F),tan=Math.tan(29*Math.PI/180);
 for(let [cx,cz,rx,rz,ymax] of [[s.gait.x,s.gait.z,2.4,1.9,5.7],[2.35,.30,2.4,1.9,5.7],[.15,.35,1.05,.5,4.85]]){
  for(let x of [cx-rx,cx+rx])for(let z of [cz-rz,cz+rz])for(let y of [0,ymax]){let p=sub([x,y,z],c),d=dot(p,F),nx=Math.abs(dot(p,R)/(d*tan*.5625)),ny=Math.abs(dot(p,U)/(d*tan));if(nx>worst.x)worst={...worst,x:nx,fx:f,cx};if(ny>worst.y)worst={...worst,y:ny,fy:f};}
 }
}assert.ok(worst.x<.90&&worst.y<.85);console.log('Conservative camera enclosure NDC:',worst);
console.log('OK',FRAME_COUNT,'analytic poses; six anchored stance intervals, both-foot lift and 2-bone FK; reach before rotation; continuous camera and deterministic seeks; no render performed.');
