// Dependency-free QA geometry for software animation. Units: calibrated world units, right-handed y-up, 60 native samples/s.
// Analytic primitives are measurements, NOT full mesh collision/rigid-body dynamics or artistic approval.
export const FPS=60,DT=1/FPS;
const EPS=1e-10;const require=(ok,msg)=>{if(!ok)throw TypeError(msg)};
const finite=(x,name='number')=>{require(typeof x==='number'&&Number.isFinite(x),name+' must be finite');return x};
const vec=(p,name='point',n=3)=>{require(Array.isArray(p)&&p.length===n,name+' length '+n);for(const x of p)finite(x,name);return p};
const nn=(v,name)=>{finite(v,name);require(v>=0,name+' nonnegative');return v};const positive=(v,name)=>{nn(v,name);require(v>0,name+' positive');return v};
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0),norm=a=>Math.hypot(...a),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>norm(sub(a,b));
function quat(q){vec(q,'quaternion',4);const m=norm(q);require(m>EPS&&Math.abs(m-1)<1e-4,'quaternion must be unit normalized');return mul(q,1/m)}
function rotate(q,p){const u=q.slice(0,3),v=vec(p);const t=mul(cross(u,v),2);return add(v,add(mul(t,q[3]),cross(u,t)))}
export function transformPoint(T,p){require(T&&typeof T==='object','support transform');return add(vec(T.p),rotate(quat(T.q),vec(p)))}
export function localPoint(T,p){const q=quat(T.q);return rotate([-q[0],-q[1],-q[2],q[3]],sub(vec(p),vec(T.p)))}
function frames(a){require(Array.isArray(a)&&a.length>0,'nonempty frames');for(let i=0;i<a.length;i++){const f=a[i].frame;require(Number.isInteger(f)&&f>=0&&(i===0||f===a[i-1].frame+1),'consecutive global native frames required; split at cuts')}}
const result=(ok,data={})=>({status:ok?'measured_pass':'failed',ok,...data});
const unsupported=(reason,data={})=>({status:'unsupported',ok:false,reason,...data});
export function plantMetrics(a,c){frames(a);const limit=nn(c.maxDrift,'maxDrift'),contactLimit=c.maxContactError===undefined?null:nn(c.maxContactError,'maxContactError');let held=null,count=0,continuous=0,maxDrift=0,maxContactError=0;const failed=[];
 for(const x of a){require(typeof x.active==='boolean','explicit active');if(!x.active){held=null;continue}
  require(x.phase==='plant','active planted interval only');const local=localPoint(x.support,vec(x.point));count++;
  if(!held){held={local:[...local],id:x.supportId??null,target:x.targetLocal?vec(x.targetLocal):null};if(contactLimit!==null)require(held.target!==null,'targetLocal required for absolute surface contact')}
  else{continuous++;require(held.id===(x.supportId??null),'plant support switch requires explicit free interval')}
  const em=dist(local,held.local),ce=held.target?dist(local,held.target):0;maxDrift=Math.max(maxDrift,em);maxContactError=Math.max(maxContactError,ce);
  if(em>limit+EPS||(contactLimit!==null&&ce>contactLimit+EPS))failed.push(x.frame);
 }
 const minimum=c.minPlantSamples===undefined?2:c.minPlantSamples;require(Number.isInteger(minimum)&&minimum>=2,'minPlantSamples');if(!continuous||count<minimum)return unsupported('insufficient consecutive planted samples',{samples:count});
 return result(!failed.length,{samples:count,continuous,maxDrift,maxContactError,failedFrames:failed});
}
export function gripMetrics(T,contacts,c){const limit=nn(c.maxError,'maxError');require(Number.isInteger(c.required)&&c.required>=1,'required grip count');require(Array.isArray(contacts),'contacts');const active=contacts.filter(x=>{require(typeof x.active==='boolean','explicit active');return x.active});const ids=new Set();let maxError=0;for(const g of active){if(c.required>1)require(typeof g.id==='string','grip ids required for multi-contact');if(g.id!==undefined){require(typeof g.id==='string'&&!ids.has(g.id),'unique grip id');ids.add(g.id)}maxError=Math.max(maxError,dist(vec(g.point),transformPoint(T,vec(g.anchorLocal))))}
 if(active.length<c.required)return result(false,{active:active.length,maxError,reason:'insufficient active grips'});
 return result(maxError<=limit+EPS,{active:active.length,maxError});
}
export function ownershipMetrics(a){frames(a);let previous=null,changes=0;const failed=[];
 for(const x of a){require(typeof x.objectId==='string'&&x.objectId===a[0].objectId,'same object track');const owner=x.owner;require(owner&&['support','grip','free'].includes(owner.kind)&&Array.isArray(owner.ids)&&owner.ids.every(y=>typeof y==='string')&&new Set(owner.ids).size===owner.ids.length&&(owner.kind==='free'?owner.ids.length===0:owner.ids.length>=1),'owner contract');
  require(Array.isArray(x.contacts)&&x.contacts.every(y=>typeof y.id==='string'&&typeof y.active==='boolean')&&new Set(x.contacts.map(y=>y.id)).size===x.contacts.length,'explicit unique active contact ids');const active=new Set(x.contacts.filter(y=>y.active).map(y=>y.id));
  if(!owner.ids.every(y=>active.has(y)))failed.push({frame:x.frame,reason:'owner lacks support/grip'});
  const key=owner.kind+':'+[...owner.ids].sort().join('|');if(previous&&previous.key!==key){changes++;if(owner.kind!=='free'&&previous.owner.kind!=='free'){const overlapNow=previous.owner.ids.every(y=>active.has(y))&&owner.ids.every(y=>active.has(y)),overlapPrior=previous.owner.ids.every(y=>previous.active.has(y))&&owner.ids.every(y=>previous.active.has(y));if(!overlapNow&&!overlapPrior)failed.push({frame:x.frame,reason:'no simultaneous outgoing and incoming contact in transfer sample pair'})}}
  previous={key,owner,active};
 }return result(!failed.length,{transfers:changes,failures:failed})
}
export function massCenter(parts){require(Array.isArray(parts)&&parts.length>0,'mass parts');let m=0,s=[0,0,0];for(const p of parts){positive(p.mass,'mass');vec(p.p);m+=p.mass;s=add(s,mul(p.p,p.mass))}require(Number.isFinite(m)&&s.every(Number.isFinite),'mass overflow');return mul(s,1/m)}
function hull(p){const sorted=[...new Map(p.map(x=>[x.join(','),x])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const z=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);const chain=p=>{const h=[];for(const x of p){while(h.length>=2&&z(h.at(-2),h.at(-1),x)<=EPS)h.pop();h.push(x)}return h};
 if(sorted.length<3)return sorted;return chain(sorted).slice(0,-1).concat(chain(sorted.reverse()).slice(0,-1))}
export function balanceMetric(com,points,c){vec(com);require(Array.isArray(points)&&points.length>0,'finite support footprint');points.forEach(p=>vec(p));const margin=nn(c.margin,'support margin');let clearance;
 if(c.mode==='2d'){const lo=Math.min(...points.map(p=>p[0])),hi=Math.max(...points.map(p=>p[0]));if(hi-lo<EPS)return unsupported('2d support interval degenerate');clearance=Math.min(com[0]-lo,hi-com[0]);return result(clearance>=margin-EPS,{clearance,mode:'2d'})}
 require(c.mode==='3d','balance mode');const poly=hull(points.map(p=>[p[0],p[2]]));if(poly.length<3)return unsupported('3d support polygon degenerate');
 clearance=Infinity;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],u=b[0]-a[0],v=b[1]-a[1];clearance=Math.min(clearance,(u*(com[2]-a[1])-v*(com[0]-a[0]))/Math.hypot(u,v))}
 return result(clearance>=margin-EPS,{clearance,mode:'3d',polygon:poly})
}
export function boneMetric(a,j,b,c){vec(a);vec(j);vec(b);const u=sub(a,j),v=sub(b,j),lengthA=norm(u),lengthB=norm(v);positive(lengthA,'bone A');positive(lengthB,'bone B');const ea=positive(c.lengthA??c.length,'length A'),eb=positive(c.lengthB??c.length,'length B'),limit=nn(c.maxLengthError,'length tolerance'),alo=nn(c.angleMinDeg,'minimum angle'),ahi=nn(c.angleMaxDeg,'maximum angle');require(alo<=ahi&&ahi<=180,'angle limits');
 const angleDeg=Math.acos(clamp(dot(u,v)/(lengthA*lengthB),-1,1))*180/Math.PI,error=Math.max(Math.abs(lengthA-ea),Math.abs(lengthB-eb));return result(error<=limit+EPS&&angleDeg>=alo-EPS&&angleDeg<=ahi+EPS,{lengthA,lengthB,maxLengthError:error,angleDeg})
}
function box(b){require(b&&typeof b==='object','box');vec(b.min,'box min');vec(b.max,'box max');require(b.min.every((x,i)=>x<=b.max[i]),'box min <= max');return b}
function sqDistBox(p,b){let s=0;for(let i=0;i<3;i++){const d=Math.max(b.min[i]-p[i],0,p[i]-b.max[i]);s+=d*d}return s}
export function sphereAABB(p,r,B){vec(p);nn(r,'radius');const b=box(B),d=Math.sqrt(sqDistBox(p,b));const inside=d<=EPS;let depth=inside?r+Math.max(0,Math.min(...p.map((v,i)=>Math.min(v-b.min[i],b.max[i]-v)))):Math.max(0,r-d);if(depth<EPS)depth=0;return {distance:d,penetration:depth,overlap:depth>0,inside}}
 // Exact minimum point-to-AABB distance along a linear segment by splitting at the six slab-plane crossings.
function segmentMin(a,c,b){vec(a);vec(c);box(b);const d=sub(c,a),cuts=[0,1];for(let i=0;i<3;i++)if(Math.abs(d[i])>EPS)for(const h of [b.min[i],b.max[i]]){const t=(h-a[i])/d[i];if(t>0&&t<1)cuts.push(t)}cuts.sort((x,y)=>x-y);
 let best=Infinity,bestT=0;const tryT=t=>{const v=sqDistBox(add(a,mul(d,t)),b);if(v<best){best=v;bestT=t}};
 for(let j=0;j<cuts.length-1;j++){const lo=cuts[j],hi=cuts[j+1];tryT(lo);tryT(hi);const mid=(lo+hi)/2;let n=0,den=0;for(let i=0;i<3;i++){const v=a[i]+d[i]*mid;let h;if(v<b.min[i])h=b.min[i];else if(v>b.max[i])h=b.max[i];else continue;n+=d[i]*(a[i]-h);den+=d[i]*d[i]}if(den>EPS)tryT(clamp(-n/den,lo,hi))}
 return {t:bestT,distance:Math.sqrt(best)}
}
export function capsuleAABB(a,b,r,B){positive(r,'capsule radius');const q=segmentMin(a,b,B),penetration=Math.max(0,r-q.distance);return {...q,penetration,overlap:penetration>EPS,depthLowerBound:q.distance<EPS}}
export function sweptSphereAABB(a0,a1,r,B,{delta=[0,0,0]}={}){vec(delta);positive(r,'radius');const q=segmentMin(a0,sub(vec(a1),delta),B),p=Math.max(0,r-q.distance);return {...q,penetration:p,hit:p>EPS,depthLowerBound:q.distance<EPS}} // relative translation only; rotating box not represented
export function sweptSpheres({a0,a1,ra,b0,b1,rb}){[a0,a1,b0,b1].forEach(p=>vec(p));positive(ra,'radius A');positive(rb,'radius B');const a=sub(a0,b0),d=sub(sub(a1,b1),a),dd=dot(d,d),t=dd>EPS?clamp(-dot(a,d)/dd,0,1):0,distance=norm(add(a,mul(d,t))),penetration=Math.max(0,ra+rb-distance);return {t,distance,penetration,hit:penetration>EPS}}
export function kinematicMetrics(a,c){frames(a);require(a.length>=3,'kinematic track needs >=3 frames');const maxSpeed=positive(c.maxSpeed,'maxSpeed'),maxAccel=positive(c.maxAcceleration,'maxAcceleration'),g=vec(c.gravity,'gravity'),tol=nn(c.gravityTolerance,'gravityTolerance');a.forEach(x=>{vec(x.p);require(typeof x.airborne==='boolean','explicit airborne')});const maxJerk=c.maxJerk===undefined?null:positive(c.maxJerk,'maxJerk');let speed=0,accel=0,jerk=0,gravityError=0,gravitySamples=0,failed=[],previousAccel=null;
 for(let i=1;i<a.length;i++){const v=mul(sub(a[i].p,a[i-1].p),FPS),s=norm(v);speed=Math.max(speed,s);if(s>maxSpeed+EPS)failed.push({frame:a[i].frame,reason:'speed'});if(i>=2){const ac=mul(add(sub(a[i].p,mul(a[i-1].p,2)),a[i-2].p),FPS*FPS),n=norm(ac);accel=Math.max(accel,n);if(previousAccel){const j=norm(mul(sub(ac,previousAccel),FPS));jerk=Math.max(jerk,j);if(maxJerk!==null&&j>maxJerk+EPS)failed.push({frame:a[i-1].frame,reason:'jerk'})}previousAccel=ac;if(n>maxAccel+EPS)failed.push({frame:a[i-1].frame,reason:'acceleration'});if(a[i].airborne&&a[i-1].airborne&&a[i-2].airborne){gravitySamples++;const e=dist(ac,g);gravityError=Math.max(gravityError,e);if(e>tol+EPS)failed.push({frame:a[i-1].frame,reason:'gravity'})}}}
 if(c.minGravitySamples!==undefined){require(Number.isInteger(c.minGravitySamples)&&c.minGravitySamples>=1,'minGravitySamples');if(gravitySamples<c.minGravitySamples&&!failed.length)return unsupported('insufficient ballistic samples',{gravitySamples})}
 return result(!failed.length,{maxSpeed:speed,maxAcceleration:accel,maxJerk:jerk,gravitySamples,maxGravityError:gravitySamples?gravityError:null,failures:failed})
}
function rayBox(a,b,B){box(B);const d=sub(b,a);let lo=0,hi=1;for(let i=0;i<3;i++){if(Math.abs(d[i])<EPS){if(a[i]<B.min[i]||a[i]>B.max[i])return false;continue}const x=(B.min[i]-a[i])/d[i],y=(B.max[i]-a[i])/d[i];lo=Math.max(lo,Math.min(x,y));hi=Math.min(hi,Math.max(x,y));if(lo>hi)return false}return lo<1-EPS&&hi>EPS}
// Screen rectangles and projected points share NDC coordinates (Y up).
// Omit screenBlockers if the renderer does not expose its UI rectangles.
export function cameraMetric({camera,points,blockers,screenBlockers},c){
 vec(camera);
 require(Array.isArray(points)&&points.length>0&&Array.isArray(blockers),'visibility input');
 const limit=positive(c.ndcLimit,'ndcLimit'),target=positive(c.minVisibleFraction,'minVisibleFraction');
 require(limit<=1&&target<=1,'camera fractions');
 for(const blocker of blockers)box(blocker);
 const overlayMeasured=screenBlockers!==undefined;
 const overlays=overlayMeasured?screenBlockers:[];
 require(Array.isArray(overlays),'screenBlockers array');
 for(const rect of overlays){
  vec(rect.min,'screen min',2);vec(rect.max,'screen max',2);
  require(rect.min.every((v,i)=>v<rect.max[i]),'positive screen rectangle');
 }
 let cropped=0,occluded=0,screenOccluded=0,visible=0;
 for(const t of points){
  vec(t.world);
  const [x,y,z]=vec(t.ndc);
  if(Math.abs(x)>limit||Math.abs(y)>limit||z< -1||z>1){cropped++;continue}
  if(blockers.some(b=>rayBox(camera,t.world,b))){occluded++;continue}
  if(overlays.some(b=>b.min[0]<=x&&x<=b.max[0]&&b.min[1]<=y&&y<=b.max[1])){
   screenOccluded++;occluded++;continue;
  }
  visible++;
 }
 const visibleFraction=visible/points.length;
 const metrics={count:points.length,cropped,occluded,visible,visibleFraction,screenOccluded,overlayMeasured};
 if(cropped)return result(false,metrics);
 if(visibleFraction+EPS<target&&c.allowIntentionalOcclusion===true)
  return {status:'flagged_intentional_occlusion',ok:false,...metrics};
 return result(visibleFraction+EPS>=target,metrics);
}
function cameraSequence(samples,c){
 // Share coverage option names with the flat physics gate. Coverage is opt-in;
 // a declared range requires actual indices even if require_frame_index=false.
 const hasCount=Object.hasOwn(c,'expected_frame_count'),hasFirst=Object.hasOwn(c,'first_frame');
 if(Object.hasOwn(c,'require_frame_index'))
  require(typeof c.require_frame_index==='boolean','require_frame_index must be boolean');
 if(hasCount)
  require(Number.isSafeInteger(c.expected_frame_count)&&c.expected_frame_count>=1,'invalid expected_frame_count');
 if(hasFirst)
  require(Number.isSafeInteger(c.first_frame)&&c.first_frame>=0,'invalid first_frame');
 if(hasCount||hasFirst||c.require_frame_index===true){
  require(Array.isArray(samples)&&samples.length>0,'nonempty camera coverage');
  const first=hasFirst?c.first_frame:0;
  if(hasCount)require(samples.length===c.expected_frame_count,'camera coverage frame count mismatch');
  require(Number.isSafeInteger(first+samples.length-1),'camera coverage frame range overflow');
  frames(samples);
  require(samples[0].frame===first,'camera coverage first frame mismatch');
 }else if(Array.isArray(samples)&&samples.some(x=>x?.frame!==undefined))frames(samples);
 return arrayMetric(samples,x=>{
  const m=cameraMetric(x,c);
  if(c.requireScreenBlockers===true&&!m.overlayMeasured&&m.ok)
   return unsupported('missing screen rectangles');
  return m;
 });
}
const handlers={plant:(d,c)=>plantMetrics(d,c),grip:(d,c)=>arrayMetric(d,x=>gripMetrics(x.object,x.contacts,c)),ownership:(d)=>ownershipMetrics(d),balance:(d,c)=>arrayMetric(d,x=>{if(x.quasiStatic!==true)return unsupported('balance only quasi-static');return balanceMetric(x.com??massCenter(x.parts),x.supportPoints,c)}),bones:(d,c)=>arrayMetric(d,x=>boneMetric(x.a,x.j,x.b,x.limits??c)),kinematics:(d,c)=>kinematicMetrics(d,c),camera:cameraSequence,collision:(d,c)=>arrayMetric(d,x=>{let q;if(x.kind==='sphere-aabb')q=sphereAABB(x.p,x.radius,x.box);else if(x.kind==='capsule-aabb')q=capsuleAABB(x.a,x.b,x.radius,x.box);else if(x.kind==='swept-sphere-aabb')q=sweptSphereAABB(x.a0,x.a1,x.radius,x.box,{delta:x.delta});else if(x.kind==='swept-spheres')q=sweptSpheres(x);else return unsupported('unimplemented primitive '+String(x.kind));const tolerance=nn(c.maxPenetration,'maxPenetration');if(q.depthLowerBound&&q.penetration<=tolerance+EPS)return unsupported('centerline intersects volume; exact penetration depth unknown',q);return result(q.penetration<=tolerance+EPS,{...q})})};
function arrayMetric(a,fn){require(Array.isArray(a)&&a.length>0,'nonempty samples');const m=Array.from(a,fn);return {status:m.some(x=>x.status==='failed')?'failed':m.every(x=>x.ok)?'measured_pass':'unsupported',ok:m.every(x=>x.ok),samples:m}}
export function auditSequence(data,config){require(config&&config.fps===60&&Array.isArray(config.require)&&config.require.length>0&&new Set(config.require).size===config.require.length&&Array.from(config.require).every(k=>typeof k==='string'&&Object.hasOwn(handlers,k)),'explicit 60fps required sensors');const reports={};
 for(const k of config.require){const v=data?.[k];if(v===undefined||Array.isArray(v)&&!v.length){reports[k]=unsupported('required sensor missing');continue}try{reports[k]=handlers[k](v,config[k]??{})}catch(e){reports[k]={status:'failed',ok:false,reason:String(e.message)}}}
 const r=Object.values(reports);return {schema:'nz-physics-qa/1',status:r.some(x=>x.status==='failed')?'failed':r.every(x=>x.ok)?'measured_pass':'incomplete',fps:60,reports,approval:false,publication:false,visualQA:'PENDING'}
}

// Authoring helpers (not solvers for full rigid bodies). Feed the resulting target states to existing rigs, then measure renderer output.
export function ballisticState(p0,v0,gravity,t){[p0,v0,gravity].forEach(p=>vec(p));nn(t,'time seconds');return {p:add(add(p0,mul(v0,t)),mul(gravity,.5*t*t)),v:add(v0,mul(gravity,t)),a:[...gravity]}}
export function restToRest(p0,p1,duration,t){[p0,p1].forEach(p=>vec(p));positive(duration,'duration seconds');nn(t,'time seconds');require(t<=duration,'time inside interval');const u=t/duration,s=u**3*(10-15*u+6*u*u),ds=(30*u*u-60*u**3+30*u**4)/duration,dds=(60*u-180*u*u+120*u**3)/(duration*duration),d=sub(p1,p0);return {p:add(p0,mul(d,s)),v:mul(d,ds),a:mul(d,dds)}}
export function twoBoneTarget(root,target,lengthA,lengthB,pole){vec(root);vec(target);vec(pole);positive(lengthA,'length A');positive(lengthB,'length B');const d=sub(target,root),r=norm(d);if(r<=EPS||r>lengthA+lengthB-EPS||r<Math.abs(lengthA-lengthB)+EPS)return unsupported('unreachable or singular target; preserve rig and change blocking');const dir=mul(d,1/r),p=sub(pole,mul(dir,dot(pole,dir))),pn=norm(p);if(pn<=EPS)return unsupported('pole parallel to target; no stable bend plane');const along=(lengthA*lengthA-lengthB*lengthB+r*r)/(2*r),h=Math.sqrt(Math.max(0,lengthA*lengthA-along*along)),joint=add(add(root,mul(dir,along)),mul(p,h/pn));return result(true,{root:[...root],joint,tip:[...target],error:Math.max(Math.abs(dist(root,joint)-lengthA),Math.abs(dist(joint,target)-lengthB))})}
