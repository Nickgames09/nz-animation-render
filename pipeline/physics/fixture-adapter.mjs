// Thin integration example for the already-proven public synthetic hinge-and-grip engine.
// stateAt is the existing renderer's timeline sampler: no new engine, no new pose invention.
import {FPS,plantMetrics,gripMetrics,ownershipMetrics,boneMetric,capsuleAABB,sphereAABB,kinematicMetrics} from './physics-qa.mjs';
const Q=[0,0,0,1],ORIGIN=[0,0,0],sub=(a,b)=>a.map((x,i)=>x-b[i]);
const localDoor=(p,h)=>{const a=-h.angle,v=sub(p,h.hinge);return [v[0]*Math.cos(a)+v[2]*Math.sin(a),v[1],-v[0]*Math.sin(a)+v[2]*Math.cos(a)]};
const STONES=[[[.48,0,-1.25],[1.0,.76,1.25]],[[.48,1.48,-1.25],[1,2.4,1.25]],[[.48,.76,-1.25],[1,1.48,-.35]],[[.48,.76,.35],[1,1.48,1.25]],[[.97,.76,-.35],[1,1.48,.35]]].map(([min,max])=>({min,max}));
const DOOR={min:[-.025,-.34,0],max:[.025,.34,.70]};
const FINGER=.015;
export function measureFixture(stateAt){
 const s=Array.from({length:360},(_,n)=>stateAt(n));if(!s.every((x,i)=>x.globalNativeFrame===i&&Math.abs(x.globalT-i/FPS)<1e-8))throw Error('exact native fixture timeline required');
 const feet=s[0].feet.map((anchor,i)=>plantMetrics(s.map((x,n)=>({frame:n,support:{p:ORIGIN,q:Q},supportId:'floor',point:x.feet[i],targetLocal:anchor,active:true,phase:'plant'})),{maxDrift:.005,maxContactError:.005,minPlantSamples:360}));
 let maxGripError=0,gripFrames=0,gripFailures=0,bones=0,boneFailures=0,maxLengthError=0,minAngle=180,maxAngle=0,collisionPairs=0,collisionFailures=0,maxPenetration=0,collisionDepthUnknown=0;
 const ownership=[];
 for(const x of s){const o=x.ornament,object={p:o.position,q:Q},contacts=[];
  for(let i=0;i<2;i++){const g=x.grips[i];if(g.closed)for(const [j,f] of g.fingers.entries()){const id='hand-'+i+'-finger-'+j;contacts.push({id,active:true,point:f.tip.map((v,k)=>v-f.normal[k]*FINGER),anchorLocal:sub(f.point,o.position)})}}
  if(contacts.length){gripFrames++;const q=gripMetrics(object,contacts,{maxError:.008,required:6});maxGripError=Math.max(maxGripError,q.maxError);if(!q.ok)gripFailures++}
  const shelf=o.position.every((v,i)=>Math.abs(v-s[0].ornament.position[i])<1e-7);
  const owner=o.owner==='both_hands'?{kind:'grip',ids:contacts.map(c=>c.id)}:{kind:'support',ids:['tray']};ownership.push({frame:x.globalNativeFrame,objectId:'ornament',owner,contacts:[{id:'tray',active:shelf},...contacts]});
  const collider=q=>{collisionPairs++;maxPenetration=Math.max(maxPenetration,q.penetration);if(q.penetration>.015+1e-10)collisionFailures++;else if(q.depthLowerBound)collisionDepthUnknown++};
  const seg=(a,b,r)=>{for(const B of STONES)collider(capsuleAABB(a,b,r,B));collider(capsuleAABB(localDoor(a,x.hatch),localDoor(b,x.hatch),r,DOOR))};
  const ball=(p,r)=>{for(const B of STONES)collider(sphereAABB(p,r,B));collider(sphereAABB(localDoor(p,x.hatch),r,DOOR))};
  for(let i=0;i<2;i++){const a=x.arms[i],g=x.grips[i],metric=boneMetric(a.shoulder,a.elbow,a.palm,{length:.40,maxLengthError:.005,angleMinDeg:8,angleMaxDeg:180});bones++;maxLengthError=Math.max(maxLengthError,metric.maxLengthError);minAngle=Math.min(minAngle,metric.angleDeg);maxAngle=Math.max(maxAngle,metric.angleDeg);if(!metric.ok)boneFailures++;
   seg(a.shoulder,a.elbow,.043);seg(a.elbow,a.palm,.036);ball(a.palm,.052);for(const f of g.fingers){seg(f.knuckle,f.bend,.015);seg(f.bend,f.tip,.015);ball(f.tip,.015)}
  }
 }
 const transfer=ownershipMetrics(ownership),trajectory=kinematicMetrics(s.map(x=>({frame:x.globalNativeFrame,p:x.ornament.position,airborne:false})),{maxSpeed:2,maxAcceleration:8,maxJerk:500,gravity:[0,-9.81,0],gravityTolerance:.02});
 const failureCount=feet.filter(x=>!x.ok).length+gripFailures+boneFailures+collisionFailures+(transfer.ok?0:1)+(trajectory.ok?0:1);
 return {schema:'nz-physics-qa/fixture-example/1',status:failureCount?'failed':'incomplete',frames:360,fps:60,approval:false,visualQA:'PENDING',publication:false,feet:feet.map(({samples,maxDrift,maxContactError,ok})=>({samples,maxDrift,maxContactError,ok})),grip:{frames:gripFrames,maxGripError,failures:gripFailures},bones:{samples:bones,minAngle,maxAngle,maxLengthError,failures:boneFailures},collider:{pairs:collisionPairs,maxPenetration,failureCount:collisionFailures,unknownExactDepth:collisionDepthUnknown},ownership:{transfers:transfer.transfers,failures:transfer.failures},trajectory:{maxSpeed:trajectory.maxSpeed,maxAcceleration:trajectory.maxAcceleration,maxJerk:trajectory.maxJerk,gravitySamples:trajectory.gravitySamples,failures:trajectory.failures},unsupported:['renderer mesh self/interpenetration (analytic arm proxies only)','swept rotating door between samples (static local transformed capsule per sample only)','COM/support balance (mass profile absent)','camera projected geometry/ray visibility (no browser render in this run)','airborne gravity (not airborne in this fixture)']};
}