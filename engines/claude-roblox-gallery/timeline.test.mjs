import assert from 'node:assert/strict';
import {stateAt,gaitAt,solveLeg,soleFK,START,END,FPS,DURATION,FRAME_COUNT,WALK_START,WALK_END,STEPS,YAW} from './timeline.mjs';
assert.equal(FRAME_COUNT,900);assert.equal(FPS,60);assert.equal(DURATION,15);
let maxSupport=0,maxSwing=0,rest=0,maxFK=0,maxPelvisJump=0,maxHipJump=0,prior=null,anchors=new Map(),states=[];
for(let i=0;i<FRAME_COUNT;i++){const s=stateAt(i/FPS);states.push(s);const g=s.gait;
 for(const side of ['L','R']){const a=g[side],k=solveLeg(a.s-g.pelvis+.05,g.hip,a.clearance),f=soleFK(k.alpha,k.beta);
  maxFK=Math.max(maxFK,Math.abs(f.z-(a.s-g.pelvis+.05)),Math.abs(g.hip+f.y-.065-a.clearance));
  const deg=k.beta*180/Math.PI;if(a.clearance<1e-6)maxSupport=Math.max(maxSupport,deg);else maxSwing=Math.max(maxSwing,deg);if(g.step<0)rest=Math.max(rest,deg);
  assert.ok(Number.isFinite(k.alpha)&&Number.isFinite(k.beta));
 }
 if(g.step>=0){const side=g.support,key=g.step+side,a=g[side];assert.equal(a.clearance,0);if(anchors.has(key))assert.equal(anchors.get(key),a.s);else anchors.set(key,a.s);}
 if(prior){maxPelvisJump=Math.max(maxPelvisJump,Math.abs(g.pelvis-prior.gait.pelvis));maxHipJump=Math.max(maxHipJump,Math.abs(g.hip-prior.gait.hip));assert.ok(s.pictureAngle<=prior.pictureAngle+1e-9)}prior=s;
 if(s.pictureAngle>1e-8&&s.pictureAngle<Math.PI-1e-8)assert.ok(s.grip>=.995);
 assert.deepEqual(s.camera,states[0].camera,'fixed camera');
}
for(const i of [0,899,35,124,433,556,742])assert.deepEqual(stateAt(i/FPS),states[i]);
assert.equal(anchors.size,6);assert.ok(maxFK<1e-7&&maxSupport<30&&maxSwing<65&&rest<.01&&maxPelvisJump<.025&&maxHipJump<.01);
assert.equal(states.at(-1).pictureAngle,0);assert.ok(states.at(-1).solved);
console.log({frames:states.length,maxSupport,maxSwing,rest,maxFK,maxPelvisJump,maxHipJump,anchors:anchors.size});
const norm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
let worst={x:0,y:0};
for(let f=0;f<FRAME_COUNT;f++){let s=stateAt(f/FPS),c=s.camera.slice(0,3),target=s.camera.slice(3),F=norm(sub(target,c)),R=norm(cross(F,[0,1,0])),U=cross(R,F),tan=Math.tan(29*Math.PI/180);
 for(let [cx,cz,rx,rz,ymax] of [[s.gait.x,s.gait.z,2.3,1.9,6.0],[1.95,-.25,2.3,1.9,5.9],[.15,.35,1.05,.5,4.85]]){
  for(let x of [cx-rx,cx+rx])for(let z of [cz-rz,cz+rz])for(let y of [0,ymax]){let p=sub([x,y,z],c),d=dot(p,F),nx=Math.abs(dot(p,R)/(d*tan*.5625)),ny=Math.abs(dot(p,U)/(d*tan));if(nx>worst.x)worst={...worst,x:nx,fx:f,cx};if(ny>worst.y)worst={...worst,y:ny,fy:f};}
 }
}assert.ok(worst.x<.92&&worst.y<.90);console.log('Conservative projected AABB',worst);