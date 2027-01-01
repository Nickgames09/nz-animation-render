// One scoped native acting adjustment and fixed review composition.
// All geometry/contacts remain controlled by the original rig and collision solver.
const D=Math.PI/180;
export function anticipationWeight(frame){
 if(!Number.isFinite(frame)||frame<0||frame>=150)throw Error('Unexpected anticipation frame');
 if(frame>=14)return 0;
 const k=frame/14;return 1-k*k*(3-2*k);
}
export function applyUpperBodyAnticipation(rig,state){
 const w=anticipationWeight(state.frame);if(w===0)return;
 rig.trunk.rotation.x+=-10*w*D;rig.trunk.rotation.y+=-12*w*D;rig.trunk.rotation.z+=6*w*D;
 rig.armL.rotation.x+=-35*w*D;rig.armL.rotation.z+=-10*w*D;rig.elbowL.rotation.x+=-25*w*D;
 rig.root.updateMatrixWorld(true);
}
export function setReviewCamera(camera){
 camera.fov=58;camera.position.set(1,3.5,14);camera.lookAt(-3,3.6,-4);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
const overlap=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
const area=a=>(a[2]-a[0])*(a[3]-a[1]);
export function reviewComposition({THREE:T,rig,camera,door,button,screenBounds,state}){
 const actor=screenBounds(rig.root),head=screenBounds(rig.head),db=screenBounds(door),bb=screenBounds(button);
 if(![...actor,...head,...db,...bb].every(Number.isFinite)||area(db)<=0)throw Error('Invalid native review geometry');
 const maxActor=Math.max(...actor.map(Math.abs)),doorOverlap=overlap(actor,db)/area(db),headButtonOverlap=overlap(head,bb);
 const hp=rig.head.getWorldPosition(new T.Vector3()),bp=button.getWorldPosition(new T.Vector3()),origin=camera.position.clone(),d=bp.clone().sub(origin);
 const face=new T.Vector3(0,0,1).applyQuaternion(rig.head.getWorldQuaternion(new T.Quaternion())).dot(origin.clone().sub(hp).normalize());
 const hits=new T.Raycaster(origin,d.clone().normalize(),0,d.length()-.01).intersectObject(rig.root,true);
 let o=hits[0]?.object,byArm=false;while(o){if(o===rig.armR){byArm=true;break}o=o.parent}
 const occluded=hits.length>0,unexpectedOcclusion=occluded&&(!state.press||!byArm);
 if(maxActor>.96||doorOverlap>.13||headButtonOverlap>1e-5||!Number.isFinite(face)||face<.10||unexpectedOcclusion)throw Error('Review composition gate: actor bounds, overlap, face or sightline');
 return {actorBounds:actor,actorHeight:(actor[3]-actor[1])/2,actorWidth:(actor[2]-actor[0])/2,doorOverlap,headButtonOverlap,face,occluded,unexpectedOcclusion};
}
