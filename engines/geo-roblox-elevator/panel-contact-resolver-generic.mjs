// Generic native Three geometry/contact resolver; no episode, pose table, media, or dependencies.
// The caller supplies the existing validated timeline, rig, local housing gate and existing target functions.
export function preparePanelContact({THREE:T,states,resetPose,arm,elbow,tipLength,upperLength,desiredTarget,contactTarget,measureHousing,isContact=s=>s.press,reachOf=s=>s.reach,indexOf=s=>s.global_frame,limits={housing:.015,tip:.065,contact:.025,elbowStep:.075,armAngleStep:.15,elbowAngleStep:.15}}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),down=V(0,-1,0),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),D=Math.PI/180;
 const require=(ok,msg)=>{if(!ok)throw Error(msg)};
 require(Array.isArray(states)&&states.length>=3&&states.every((s,i)=>Number.isSafeInteger(indexOf(s))&&indexOf(s)===indexOf(states[0])+i&&Number.isFinite(reachOf(s))&&reachOf(s)>=0&&reachOf(s)<=1),'missing native states');
 require(Number.isFinite(upperLength)&&upperLength>0&&Number.isFinite(tipLength)&&tipLength>0,'missing native lengths');
 const first=states.findIndex(isContact),last=states.findLastIndex(isContact);require(first>0&&last>=first,'missing contact interval');
 // Existing event times remain intact. Only free approach/return blocking is derived.
 const start=first-1,fullEnd=states.findLastIndex(s=>reachOf(s)>.998),returnEnd=states.findIndex((s,i)=>i>fullEnd&&reachOf(s)<=1e-7);
 require(fullEnd>=last&&start<fullEnd&&returnEnd>fullEnd&&returnEnd<states.length,'unsupported contact interval');
 function readPose(s){
  arm.updateWorldMatrix(true,true);const tip=elbow.localToWorld(V(0,-tipLength,0)),shoulder=arm.getWorldPosition(V()),joint=elbow.getWorldPosition(V()),housing=measureHousing();
  const tipError=tip.distanceTo(desiredTarget(s)),contactError=isContact(s)?tip.distanceTo(contactTarget(s)):0;
  const upperError=Math.abs(shoulder.distanceTo(joint)-upperLength),lowerError=Math.abs(joint.distanceTo(tip)-tipLength);
  require([housing,tipError,contactError,upperError,lowerError].every(Number.isFinite),'nonfinite geometry');
  return {tip,shoulder,joint,housing,tipError,contactError,upperError,lowerError,a:arm.quaternion.clone(),e:elbow.quaternion.clone()};
 }
 function solve(s,theta){
  const target=desiredTarget(s),v=arm.parent.worldToLocal(target.clone()).sub(arm.position),raw=v.length();
  require(Number.isFinite(raw)&&raw>1e-8,'degenerate target');
  const a=upperLength,b=tipLength,len=clamp(raw,Math.abs(a-b)+.002,a+b-.001),dir=v.clone().normalize(),pole=V(0,-1,.035);
  pole.addScaledVector(dir,-pole.dot(dir));if(pole.lengthSq()<1e-4)pole.set(1,0,0).addScaledVector(dir,-dir.x);pole.normalize().applyAxisAngle(dir,theta);
  const along=(a*a-b*b+len*len)/(2*len),perp=Math.sqrt(Math.max(0,a*a-along*along)),up=dir.clone().multiplyScalar(along).addScaledVector(pole,perp),lo=dir.clone().multiplyScalar(len).sub(up);
  arm.quaternion.setFromUnitVectors(down,up.normalize());elbow.quaternion.setFromUnitVectors(down,lo.applyQuaternion(arm.quaternion.clone().invert()).normalize());return readPose(s);
 }
 const valid=(m,full)=>m.housing<=limits.housing&&(!full||m.tipError<=limits.tip)&&m.contactError<=limits.contact&&m.upperError<=1e-6&&m.lowerError<=1e-6;
 const diff=(a,b)=>[a.joint.distanceTo(b.joint),a.a.angleTo(b.a),a.e.angleTo(b.e)],steps=[limits.elbowStep,limits.armAngleStep,limits.elbowAngleStep],ratio=d=>Math.max(...d.map((v,i)=>v/steps[i])),angular=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
 const angles=Array.from({length:360},(_,i)=>(i-180)*D); let reachable=[];
 for(let i=start;i<=fullEnd;i++){
  const s=states[i],candidates=angles.map(theta=>{resetPose(s);return {theta,m:solve(s,theta)}}).filter(x=>valid(x.m,true));
  if(i===start){reachable=candidates.map(x=>({...x,cost:angular(x.theta,0),via:null}));}
  else {const next=[];for(const c of candidates){let best=null,cost=Infinity;for(const p of reachable){const d=diff(c.m,p.m);if(ratio(d)>1+1e-9||angular(c.theta,p.theta)>10*D)continue;const v=p.cost+d.reduce((g,x,j)=>g+(x/steps[j])**2,0)+.01*angular(c.theta,p.theta)**2+.001*c.theta*c.theta;if(v<cost){best=p;cost=v}}if(best)next.push({...c,cost,via:best})}reachable=next}
  require(reachable.length>0,'no continuous collision-safe contact stage');
 }
 let lastNode=[...reachable].sort((a,b)=>a.cost-b.cost)[0],path=[];while(lastNode){path.unshift(lastNode);lastNode=lastNode.via}
 require(path.length===fullEnd-start+1,'incomplete contact stage');
 const begin=path[0].m,end=path.at(-1).m;
 function rest(s,adjust){resetPose(s);arm.rotation.x+=adjust.x*D;arm.rotation.z+=adjust.z*D;elbow.rotation.x-=adjust.flex*D;arm.updateWorldMatrix(true,true);return {a:arm.quaternion.clone(),e:elbow.quaternion.clone()}}
 function applyAt(i,s,adjust){const r=rest(s,adjust);
  if(i<start){const w=i/start;arm.quaternion.copy(r.a).slerp(begin.a,w);elbow.quaternion.copy(r.e).slerp(begin.e,w);return readPose(s)}
  if(i<=fullEnd)return solve(s,path[i-start].theta);
  if(i<returnEnd){const w=(i-fullEnd)/(returnEnd-fullEnd);arm.quaternion.copy(end.a).slerp(r.a,w);elbow.quaternion.copy(end.e).slerp(r.e,w);return readPose(s)}
  return readPose(s);
 }
 function validate(adjust,all){let prev=null,max=[0,0,0],housing=0,tip=0,contact=0;const ids=all?states.map((_,i)=>i):[...Array.from({length:start+1},(_,i)=>i),...Array.from({length:states.length-fullEnd},(_,i)=>i+fullEnd)];
  for(const i of ids){const s=states[i],m=applyAt(i,s,adjust),full=i>=start&&i<=fullEnd;if(!valid(m,full))return null;
   housing=Math.max(housing,m.housing);if(full)tip=Math.max(tip,m.tipError);contact=Math.max(contact,m.contactError);
   if(prev&&prev.i===i-1){const d=diff(m,prev.m);max=max.map((x,j)=>Math.max(x,d[j]));if(ratio(d)>1+1e-9)return null}
   prev={i,m};
  }return {frames:ids.length,maxHousing:housing,maxTip:tip,maxContact:contact,maxElbowStep:max[0],maxArmAngleStep:max[1],maxElbowAngleStep:max[2]};
 }
 const adjustments=[];for(const x of [0,-6,-16,-26,4,14,24,34])for(const z of [0,-8,8,16,24,32,40])for(const flex of [0,5,10,15,25,35,45,55,65])adjustments.push({x,z,flex});
 const norm=r=>r.x*r.x+r.z*r.z+r.flex*r.flex;adjustments.sort((a,b)=>norm(a)-norm(b));
 let picked=null;for(const adjust of adjustments)if(validate(adjust,false)){picked=adjust;break}
 require(picked,'no safe free-phase rest/approach/return adjustment');const receipt=validate(picked,true);require(receipt&&receipt.frames===states.length,'incomplete native continuity preflight');
 return {receipt:Object.freeze({...receipt,status:'geometry_only',noPublication:true}),apply(s){const i=indexOf(s)-indexOf(states[0]);require(Number.isInteger(i)&&i>=0&&i<states.length,'frame outside prepared interval');const m=applyAt(i,s,picked),full=i>=start&&i<=fullEnd;require(valid(m,full),'native geometry changed since preflight');return {tip:m.tip,tipError:full?m.tipError:0,contactError:m.contactError};}};
}
