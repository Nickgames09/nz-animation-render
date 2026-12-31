// Code-owned technical review profile for the generic fixture only. Not full physics certification.
import {createHash} from 'node:crypto';
import {plantMetrics,gripMetrics,ownershipMetrics,boneMetric,capsuleAABB,sphereAABB,localPoint,kinematicMetrics} from './physics-qa.mjs';
import {resolveStyle} from './style-physics-registry.mjs';
export const PROFILE_ID='hinge-grip-physical-review-v1',PROFILE_SHA='6bae50b66db02ace8df6f023347442605b269ed193ff13728e3b16711e202820';
const req=(ok,msg)=>{if(!ok)throw Error(msg)};
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const hash=x=>createHash('sha256').update(JSON.stringify(stable(x))+'\n').digest('hex');
export function validateProfile(p){req(hash(p)===PROFILE_SHA&&p.id===PROFILE_ID,'trusted profile hash mismatch');return p}
const v=(x,n=3)=>{req(Array.isArray(x)&&x.length===n&&x.every(y=>typeof y==='number'&&Number.isFinite(y)),'missing/nonfinite geometry sensor');return x};
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dist=(a,b)=>Math.hypot(...sub(v(a),v(b))),Q=[0,0,0,1],O=[0,0,0];
const AVAILABLE=['frame_index','native_time','shot_id','native_fps','expected_frame_count','post_transform_sample','scene_units','axis_convention','camera_transform','world_or_layout_bounds','screen_bounds','visibility_policy','root_world','speed_limit','acceleration_limit','braking_limit','bone_endpoints','bone_lengths','joint_limits','rig_space','contact_state','support_id','support_pose','anchor_world','anchor_local','contact_windows','surface_normal','contact_tolerance','object_pose','hand_anchor_world','object_anchor_local','grip_ids','ownership_state','handover_window','collision_shapes','collision_pairs','collision_policy','penetration_limit','camera_motion_windows','target_visibility_policy'];
export function reviewMotion(motion,profile,registry,evidenceKind){
 validateProfile(profile);req(['synthetic_unit_test','browser_post_transform'].includes(evidenceKind),'explicit evidence class');
 const applicability=resolveStyle(registry,profile.style_id,{space:profile.space,native_fps:profile.native_fps,actions:profile.actions,available:AVAILABLE});
 const receipt={schema:'nz-ps1-physical-review-receipt/1',profile:profile.id,profile_sha256:PROFILE_SHA,style_id:profile.style_id,scope:profile.context,evidence_kind:evidenceKind,actions:profile.actions,available_fields:AVAILABLE,registry_checks:applicability.checks.map(({check,status,missing_fields})=>({check,status,missing_fields})),mandatory_checks:profile.mandatory,status:'failed',mandatory_pass:false,approval:false,publication:false,visualQA:'PENDING',pending_checks:applicability.checks.filter(x=>x.status==='unvalidated'&&x.missing_fields.length>0).map(x=>x.check),not_applicable_checks:applicability.checks.filter(x=>x.status==='not_applicable').map(x=>x.check),not_certified:profile.not_certified,measures:{},failures:[]};
 const l=profile.limits,fail=(check,frame)=>receipt.failures.push({check,frame});
 try{
  req(Array.isArray(motion)&&motion.length===360,'expected 360 post-transform samples');
  const s=motion;for(let i=0;i<s.length;i++){const x=s[i];req(x&&x.frame===i&&typeof x.t==='number'&&Number.isFinite(x.t)&&Math.abs(x.t-i/60)<1e-8,'native clock gap or invalid sensor');v(x.pelvis);req(typeof x.floorY==='number'&&Number.isFinite(x.floorY)&&Math.abs(x.floorY-s[0].floorY)<1e-8,'floor sensor');req(Array.isArray(x.feet)&&x.feet.length===2,'feet');x.feet.forEach(p=>v(p));req(Array.isArray(x.arms)&&x.arms.length===2&&x.cabinet?.length===5,'rig and cabinet sensor');v(x.object.p);v(x.object.q,4);req(Math.abs(Math.hypot(...x.object.q)-1)<1e-4,'object quaternion');req(['niche','both_hands'].includes(x.object.owner),'ownership sensor');v(x.hatch.p);v(x.hatch.q,4);v(x.hatch.knob);req(typeof x.hatch.gripped==='boolean'&&x.hatch.panel,'hatch sensor');v(x.camera.p);v(x.camera.matrix,16);req(Array.isArray(x.camera.bounds)&&x.camera.bounds.length>0,'camera bounds sensor')}
  receipt.measures.clock={frames:s.length,fps:60};
  const feet=s[0].feet.map((p,i)=>plantMetrics(s.map(x=>({frame:x.frame,supportId:'floor',support:{p:O,q:Q},point:x.feet[i],targetLocal:[p[0],s[0].floorY,p[2]],active:true,phase:'plant'})),{maxDrift:l.foot_drift,maxContactError:l.foot_contact,minPlantSamples:360}));
  const pelvisDrift=Math.max(...s.map(x=>dist(x.pelvis,s[0].pelvis)));receipt.measures.feet=feet.map(x=>({maxDrift:x.maxDrift,maxContactError:x.maxContactError,samples:x.samples,ok:x.ok}));receipt.measures.pelvisDrift=pelvisDrift;if(feet.some(x=>!x.ok)||pelvisDrift>l.foot_drift)fail('feet',null);
  let maxGripError=0,gripFrames=0,hatchFrames=0,hatchError=0,boneError=0,minAngle=180,maxAngle=0,boneSamples=0,collisionPairs=0,penetration=0;
  let collisionFailure=false,boneFailure=false,gripFailure=false,hatchFailure=false,boundsMax=0;const ownership=[];
  for(const x of s){
   const contact=[];for(const [i,a] of x.arms.entries()){
    [a.shoulder,a.elbow,a.palm,a.lowerStart,a.lowerEnd].forEach(p=>v(p));req(Array.isArray(a.fingers)&&a.fingers.length===3,'finger sensors');
    const q=boneMetric(a.shoulder,a.elbow,a.palm,{length:l.bone_length,maxLengthError:l.bone_error,angleMinDeg:l.bone_angle_min,angleMaxDeg:l.bone_angle_max});boneSamples++;const error=Math.max(q.maxLengthError,dist(a.elbow,a.lowerStart),dist(a.palm,a.lowerEnd));boneError=Math.max(boneError,error);minAngle=Math.min(minAngle,q.angleDeg);maxAngle=Math.max(maxAngle,q.angleDeg);if(!q.ok||error>l.bone_error)boneFailure=true;
    const collider=q=>{collisionPairs++;penetration=Math.max(penetration,q.penetration);if(q.penetration>l.penetration+1e-10||q.depthLowerBound)collisionFailure=true};
    const seg=(a,b,r)=>{for(const B of x.cabinet)collider(capsuleAABB(a,b,r,B));collider(capsuleAABB(localPoint(x.hatch,a),localPoint(x.hatch,b),r,x.hatch.panel))};
    const ball=(p,r)=>{for(const B of x.cabinet)collider(sphereAABB(p,r,B));collider(sphereAABB(localPoint(x.hatch,p),r,x.hatch.panel))};
    seg(a.shoulder,a.elbow,.043);seg(a.lowerStart,a.lowerEnd,.036);ball(a.palm,.052);
    for(const [j,f] of a.fingers.entries()){req(f.id==='hand-'+i+'-finger-'+j&&typeof f.active==='boolean','finger id/state');[f.knuckle,f.bend,f.bendNext,f.tipEndpoint,f.tip].forEach(p=>v(p));const joinError=Math.max(dist(f.bend,f.bendNext),dist(f.tipEndpoint,f.tip));boneError=Math.max(boneError,joinError);if(joinError>l.bone_error)boneFailure=true;seg(f.knuckle,f.bend,.015);seg(f.bendNext,f.tipEndpoint,.015);ball(f.tip,.015);
      if(f.active){v(f.normal);v(f.anchorLocal);req(Math.abs(Math.hypot(...f.normal)-1)<1e-6,'finger normal');const point=f.tip.map((p,k)=>p-.015*f.normal[k]);contact.push({id:f.id,active:true,point,anchorLocal:f.anchorLocal})}}
   }
   if(x.hatch.gripped){hatchFrames++;const e=Math.abs(dist(x.arms[0].palm,x.hatch.knob)-(.045+.052));hatchError=Math.max(hatchError,e);if(e>l.hatch_error)hatchFailure=true}
   if(contact.length){gripFrames++;const r=gripMetrics(x.object,contact,{maxError:l.grip_error,required:6});maxGripError=Math.max(maxGripError,r.maxError);if(!r.ok)gripFailure=true}
   const shelf=dist(x.object.p,s[0].object.p)<1e-7,own=x.object.owner==='both_hands'?{kind:'grip',ids:contact.map(y=>y.id)}:{kind:'support',ids:['tray']};ownership.push({frame:x.frame,objectId:'ornament',owner:own,contacts:[{id:'tray',active:shelf},...contact]});
   for(const b of x.camera.bounds){v(b,4);req(b[0]<=b[2]&&b[1]<=b[3],'invalid projected bounds');boundsMax=Math.max(boundsMax,...b.map(Math.abs));if(b.some(z=>Math.abs(z)>l.ndc_bound+1e-10))fail('camera_bounds',x.frame)}
  }
  receipt.measures.hatch_contact={frames:hatchFrames,maxError:hatchError};if(hatchFailure||hatchFrames<l.min_hatch_frames)fail('hatch_contact',null);
  receipt.measures.grips={frames:gripFrames,maxError:maxGripError};if(gripFailure||gripFrames<l.min_grip_frames)fail('grips',null);
  receipt.measures.bones={samples:boneSamples,maxError:boneError,minAngle,maxAngle};if(boneFailure)fail('bones',null);
  receipt.measures.static_proxy_collision={pairs:collisionPairs,maxPenetration:penetration};if(collisionFailure)fail('static_proxy_collision',null);
  const transfer=ownershipMetrics(ownership);receipt.measures.ownership={transfers:transfer.transfers,failures:transfer.failures};if(!transfer.ok||transfer.transfers!==1)fail('ownership',null);
  const k=kinematicMetrics(s.map(x=>({frame:x.frame,p:x.object.p,airborne:false})),{maxSpeed:l.max_speed,maxAcceleration:l.max_accel,maxJerk:l.max_jerk,gravity:[0,-9.81,0],gravityTolerance:.02});
  receipt.measures.object_trajectory={maxSpeed:k.maxSpeed,maxAcceleration:k.maxAcceleration,maxJerk:k.maxJerk,gravitySamples:k.gravitySamples};if(!k.ok)fail('object_trajectory',null);
  receipt.measures.camera_bounds={maxAbsNDC:boundsMax};receipt.measures.sensor_frames=s.length;
  receipt.mandatory_pass=receipt.failures.length===0;receipt.status=receipt.mandatory_pass?'incomplete':'failed';return receipt;
 }catch(e){fail('missing_or_invalid_required_sensor',null);return receipt}
}
