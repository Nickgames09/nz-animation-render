// Generic source-level correction for panel-local arm volume; no animation story / user content.
// Applies native two-bone solver with global continuous elbow swivel. Gate unchanged.
const T=require('./three-runtime.cjs'),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),down=V(0,-1,0),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const a=.68,b=1.11,limit=.015;
function getBounds(mesh,panel){mesh.geometry.computeBoundingBox();const bb=mesh.geometry.boundingBox,box=new T.Box3();for(const x of [bb.min.x,bb.max.x])for(const y of [bb.min.y,bb.max.y])for(const z of [bb.min.z,bb.max.z])box.expandByPoint(panel.worldToLocal(mesh.localToWorld(V(x,y,z))));return box}
function housingPenetration(arm,panel,housing={min:[-.36,2.65,-.12],max:[.36,5.45,.12]}){let penetration=0,parts={},n=0;arm.traverse(m=>{if(!m.isMesh||!m.geometry)return;const p=getBounds(m,panel),[x,y,z]=housing.min,[X,Y,Z]=housing.max,dx=Math.min(X,p.max.x)-Math.max(x,p.min.x),dy=Math.min(Y,p.max.y)-Math.max(y,p.min.y),dz=Math.min(Z,p.max.z)-Math.max(z,p.min.z),depth=dx>0&&dy>0&&dz>0?dz:0;const key=m.name||('mesh-'+n);n++;if(Object.hasOwn(parts,key)||!Number.isFinite(depth))throw Error('invalid mesh bounds');parts[key]=depth;penetration=Math.max(penetration,depth)});if(n<3)throw Error('missing native sleeve/hand/index meshes');return {penetration,parts}}
function solve({arm,elbow,panel,target,theta=0,tipLength=b}){
 const local=arm.parent.worldToLocal(target.clone()).sub(arm.position),raw=local.length();
 if(!Number.isFinite(raw)||raw<1e-8)throw Error('degenerate target');
 const len=clamp(raw,Math.abs(a-tipLength)+.002,a+tipLength-.001),dir=local.clone().normalize(),pole=V(0,-1,.035);
 pole.addScaledVector(dir,-pole.dot(dir));if(pole.lengthSq()<1e-4)pole.set(1,0,0).addScaledVector(dir,-dir.x);pole.normalize();
 // One constant theta over whole shot. The pole rotates in the IK plane rather than changing target/limbs.
 pole.applyAxisAngle(dir,theta);
 const along=(a*a-tipLength*tipLength+len*len)/(2*len),perp=Math.sqrt(Math.max(0,a*a-along*along)),upper=dir.clone().multiplyScalar(along).addScaledVector(pole,perp),lower=dir.clone().multiplyScalar(len).sub(upper);
 arm.quaternion.setFromUnitVectors(down,upper.normalize());elbow.quaternion.setFromUnitVectors(down,lower.applyQuaternion(arm.quaternion.clone().invert()).normalize());arm.updateWorldMatrix(true,true);
 return sampleActual({arm,elbow,panel,target,tipLength});
}
function sampleActual({arm,elbow,panel,target,tipLength=b}){
 arm.updateWorldMatrix(true,true);
 const tip=elbow.localToWorld(V(0,-tipLength,0)),shoulder=arm.getWorldPosition(V()),joint=elbow.getWorldPosition(V()),collision=housingPenetration(arm,panel);
 const upperError=Math.abs(shoulder.distanceTo(joint)-a),lowerError=Math.abs(joint.distanceTo(tip)-tipLength);
 return {tipError:tip.distanceTo(target),upperError,lowerError,elbowWorld:joint,tipWorld:tip,armQ:arm.quaternion.clone(),elbowQ:elbow.quaternion.clone(),...collision};
}
// Real shot integration: reset actual native pose for every state and every candidate; never modify the rest pose.
// Adapter receives already authorized local shot states and pure native reset function, not data/story or executable JSON.
function makePlanAdapter({resetNativePose,arm,elbow,panel,tipLength=b}) {
 return (s,theta)=>{
  if(!Number.isFinite(s.reach)||s.reach<0||s.reach>1||!s.desired?.isVector3)throw Error('missing reach/target');
  resetNativePose(s);arm.updateWorldMatrix(true,true);panel.updateWorldMatrix(true,true);
  const free=elbow.localToWorld(V(0,-tipLength,0)),target=free.clone().lerp(s.desired,s.reach);
  // reach=0 is measured as real rest, not artificially solved. evaluate includes both seam transitions.
  return s.reach<=1e-7?sampleActual({arm,elbow,panel,target,tipLength}):solve({arm,elbow,panel,target,theta,tipLength});
 };
}

function evaluate(rows,apply,theta,expectedFrames=rows?.length){
 if(!Array.isArray(rows)||!Number.isSafeInteger(expectedFrames)||expectedFrames<2||rows.length!==expectedFrames||typeof apply!=='function'||!Number.isFinite(theta)||!rows.every((s,i)=>Number.isSafeInteger(s.f)&&s.f===rows[0].f+i&&typeof s.contact==='boolean'))throw Error('missing or nonconsecutive native frame states');
 let maxPen=0,maxTip=0,maxContact=0,maxElbowStep=0,maxArmAngle=0,maxElbowAngle=0,maxBone=0,violations=[],parts={},prev=null;
 const out=rows.map((s,i)=>{const r=apply(s,theta);maxPen=Math.max(maxPen,r.penetration);maxTip=Math.max(maxTip,r.tipError);if(s.contact)maxContact=Math.max(maxContact,r.tipError);
 maxBone=Math.max(maxBone,r.upperError,r.lowerError);
 for(const [k,v] of Object.entries(r.parts))parts[k]=Math.max(parts[k]||0,v);
 if(prev){maxElbowStep=Math.max(maxElbowStep,r.elbowWorld.distanceTo(prev.elbowWorld));maxArmAngle=Math.max(maxArmAngle,r.armQ.angleTo(prev.armQ));maxElbowAngle=Math.max(maxElbowAngle,r.elbowQ.angleTo(prev.elbowQ))}
 if(![r.penetration,r.tipError,r.upperError,r.lowerError].every(Number.isFinite)||r.penetration>limit||r.tipError>.065||(s.contact&&r.tipError>.025)||!Number.isFinite(r.tipError))violations.push(i);prev=r;return {f:i,penetration:r.penetration,parts:r.parts,tipError:r.tipError};});
 const continuity=maxElbowStep<=.075&&maxArmAngle<=.15&&maxElbowAngle<=.15;
 return {theta,states:rows.length,maxPen,maxTip,maxContact,maxElbowStep,maxArmAngle,maxElbowAngle,maxBone,parts,violations,continuity,pass:!violations.length&&continuity&&maxBone<=1e-6,out};
}
function select(rows,apply,expectedFrames=rows?.length){
 // Search constant coil angles, nearest old zero wins among complete collision-free and continuity-safe shot candidates.
 const angles=Array.from({length:37},(_,i)=>(i===0?0:Math.ceil(i/2)*(i%2?1:-1)*Math.PI/18));
 for(const theta of angles){const result=evaluate(rows,apply,theta,expectedFrames);if(result.pass)return result}
 throw Error('no globally collision-free continuous swivel candidate; change staging or use wrist articulation; never relax housing limit');
}
module.exports={T,V,a,b,limit,solve,sampleActual,makePlanAdapter,evaluate,select,housingPenetration};
