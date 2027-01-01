import test from 'node:test';import assert from 'node:assert/strict';import {transformPoint,localPoint,plantMetrics,gripMetrics,ownershipMetrics,massCenter,balanceMetric,boneMetric,sphereAABB,capsuleAABB,sweptSphereAABB,sweptSpheres,kinematicMetrics,cameraMetric,auditSequence,FPS,ballisticState,restToRest,twoBoneTarget} from './physics-qa.mjs';
const Q=[0,0,0,1],pose=p=>({p,q:Q}),near=(a,b,e=1e-7)=>Math.abs(a-b)<=e;
test('rigid support transforms rotate and translate with inverse; no foot root drift on moving support',()=>{const q=[0,Math.sin(Math.PI/4),0,Math.cos(Math.PI/4)],T={p:[1,2,3],q},local=[.3,0,.1],p=transformPoint(T,local);assert.ok(p.every((x,i)=>near(x,[1.1,2,2.7][i])));assert.ok(localPoint(T,p).every((x,i)=>near(x,local[i])));
 const frames=Array.from({length:120},(_,f)=>{const T={p:[f/60,.1*Math.sin(f/60),0],q:[0,Math.sin(f/120),0,Math.cos(f/120)]};return {frame:f,support:T,point:transformPoint(T,[.2,0,.1]),active:true,phase:'plant'}});
 assert.equal(plantMetrics(frames,{maxDrift:.005}).ok,true);frames[90].point[0]+=.03;assert.equal(plantMetrics(frames,{maxDrift:.005}).ok,false);
 // New declared anchor every frame does not mask drift from the actual plant anchor.
 assert.ok(plantMetrics(frames.map((x,i)=>({...x,anchorLocal:[i/100,0,0]})),{maxDrift:.005}).maxDrift>.02)});
test('grip anchors move with rigid object and release only after receiver contact',()=>{const object=pose([1,1,0]),local=[.1,0,0],hit=transformPoint(object,local);assert.equal(gripMetrics(object,[{point:hit,anchorLocal:local,active:true}],{maxError:.025,required:1}).ok,true);assert.equal(gripMetrics(object,[{point:[1.2,1,0],anchorLocal:local,active:true}],{maxError:.025,required:1}).ok,false);
 const m=[{frame:0,objectId:'part',owner:{kind:'support',ids:['tray']},contacts:[{id:'tray',active:true}]},{frame:1,objectId:'part',owner:{kind:'grip',ids:['left','right']},contacts:[{id:'tray',active:true},{id:'left',active:true},{id:'right',active:true}]},{frame:2,objectId:'part',owner:{kind:'grip',ids:['left','right']},contacts:[{id:'left',active:true},{id:'right',active:true}]}];assert.equal(ownershipMetrics(m).ok,true);m[1].contacts=m[1].contacts.filter(c=>c.id!=='right');assert.equal(ownershipMetrics(m).ok,false);m[1].contacts=[{id:'left',active:true},{id:'right',active:true}];assert.equal(ownershipMetrics(m).ok,false)});
test('COM weighted by actual segment masses; support polygon margin and planar degeneracy',()=>{assert.deepEqual(massCenter([{mass:2,p:[0,1,0]},{mass:1,p:[3,1,0]}]),[1,1,0]);const poly=[[-1,0,-1],[-1,0,1],[1,0,1],[1,0,-1]];assert.ok(balanceMetric([0,1,0],poly,{mode:'3d',margin:.1}).ok);assert.equal(balanceMetric([1.3,1,0],poly,{mode:'3d',margin:.1}).ok,false);assert.equal(balanceMetric([0,1,0],[[0,0,0]],{mode:'3d',margin:.01}).status,'unsupported');assert.ok(balanceMetric([.2,1,0],[[-.5,0,0],[.5,0,0]],{mode:'2d',margin:.1}).ok);assert.throws(()=>massCenter([{mass:0,p:[0,0,0]}]));});
test('bone normalized lengths and actual angle limits',()=>{const cfg={length:.4,maxLengthError:.005,angleMinDeg:35,angleMaxDeg:180},a=[0,0,0],j=[.4,0,0],b=[.4,.4,0];assert.ok(boneMetric(a,j,b,cfg).ok);assert.equal(boneMetric(a,[.42,0,0],b,cfg).ok,false);assert.equal(boneMetric(a,j,[0,0,0],cfg).ok,false);assert.throws(()=>boneMetric(a,a,b,cfg));});
test('static/swept primitive collisions detect tunnelling, moving obstacle and safe near miss',()=>{const box={min:[-.1,-1,-1],max:[.1,1,1]};assert.equal(sphereAABB([.30,0,0],.10,box).penetration,0);assert.ok(sphereAABB([.05,0,0],.10,box).penetration>.1);assert.ok(capsuleAABB([-1,0,0],[1,0,0],.05,box).overlap);const a=sweptSphereAABB([-1,0,0],[1,0,0],.05,box);assert.ok(a.hit&&a.penetration>=.05);assert.equal(sweptSphereAABB([-1,2,0],[1,2,0],.05,box).hit,false);assert.ok(sweptSphereAABB([-1,0,0],[-1,0,0],.05,box,{delta:[-2,0,0]}).hit);assert.ok(sweptSpheres({a0:[-1,0,0],a1:[1,0,0],ra:.1,b0:[1,0,0],b1:[-1,0,0],rb:.1}).hit);assert.equal(sweptSpheres({a0:[-1,0,0],a1:[1,0,0],ra:.1,b0:[1,1,0],b1:[-1,1,0],rb:.1}).hit,false);});
test('60fps ballistic acceleration, no teleport, easing vs step jump; explicit non-ballistic skip',()=>{const ballistic=Array.from({length:60},(_,f)=>({frame:f,p:[.8*f/FPS,2+3*f/FPS-4.905*(f/FPS)**2,0],airborne:true}));assert.ok(kinematicMetrics(ballistic,{maxSpeed:8,maxAcceleration:12,gravity:[0,-9.81,0],gravityTolerance:.001}).ok);const bad=structuredClone(ballistic);bad[20].p[0]+=.8;assert.equal(kinematicMetrics(bad,{maxSpeed:8,maxAcceleration:12,gravity:[0,-9.81,0],gravityTolerance:.001}).ok,false);const standing=ballistic.map(x=>({...x,airborne:false}));assert.equal(kinematicMetrics(standing,{maxSpeed:8,maxAcceleration:12,gravity:[0,-9.81,0],gravityTolerance:.001}).gravitySamples,0);const missing=ballistic.filter(x=>x.frame!==10);assert.throws(()=>kinematicMetrics(missing,{maxSpeed:8,maxAcceleration:12,gravity:[0,-9.81,0],gravityTolerance:.001}))});
test('camera actual projected bounds and ray visibility; blocking object counted, intentional occlusion explicit',()=>{const t={camera:[0,0,0],points:[{world:[0,0,4],ndc:[0,0,.9]},{world:[.4,0,4],ndc:[.3,0,.9]}],blockers:[]};assert.ok(cameraMetric(t,{ndcLimit:.98,minVisibleFraction:.5}).ok);t.blockers=[{min:[-.6,-1,1],max:[.6,1,2]}];assert.equal(cameraMetric(t,{ndcLimit:.98,minVisibleFraction:.5}).ok,false);assert.equal(cameraMetric(t,{ndcLimit:.98,minVisibleFraction:.5,allowIntentionalOcclusion:true}).status,'flagged_intentional_occlusion');t.points[0].ndc=[1.1,0,.9];assert.equal(cameraMetric(t,{ndcLimit:.98,minVisibleFraction:.5,allowIntentionalOcclusion:true}).ok,false)});
test('audit fail-closed: missing required sensor, gap/NaN, and explicit unsupported; never artistic approval',()=>{const cfg={require:['plant','grip'],fps:60,plant:{maxDrift:.005},grip:{maxError:.025,required:1}},data={plant:[],grip:[{object:pose([0,0,0]),contacts:[{point:[0,0,0],anchorLocal:[0,0,0],active:true}]}]};assert.equal(auditSequence(data,cfg).status,'incomplete');const good={...data,plant:[{frame:0,support:pose([0,0,0]),point:[0,0,0],active:true,phase:'plant'},{frame:1,support:pose([1,0,0]),point:[1,0,0],active:true,phase:'plant'}]};assert.equal(auditSequence(good,cfg).status,'measured_pass');assert.equal(auditSequence(good,cfg).approval,false);good.plant[1].point=[NaN,0,0];assert.equal(auditSequence(good,cfg).status,'failed');assert.throws(()=>auditSequence(good,{...cfg,fps:30}))});

test('hardening: multi-grip identifiers, sparse contacts fail, unsupported exact penetration depth, gravity requirement and jerk',()=>{assert.throws(()=>gripMetrics(pose([0,0,0]),[{point:[0,0,0],anchorLocal:[0,0,0],active:true},{point:[0,0,0],anchorLocal:[0,0,0],active:true}],{maxError:.025,required:2}));const few=[{frame:0,support:pose([0,0,0]),point:[0,0,0],active:true,phase:'plant'},{frame:1,support:pose([0,0,0]),point:[0,0,0],active:true,phase:'plant'}];assert.equal(plantMetrics(few,{maxDrift:.005,minPlantSamples:10}).status,'unsupported');const stationary=Array.from({length:12},(_,f)=>({frame:f,p:[0,0,0],airborne:false}));assert.equal(kinematicMetrics(stationary,{maxSpeed:3,maxAcceleration:3,gravity:[0,-9.81,0],gravityTolerance:.01,minGravitySamples:3}).status,'unsupported');stationary[8].p=[.001,0,0];assert.equal(kinematicMetrics(stationary,{maxSpeed:10,maxAcceleration:10,gravity:[0,-9.81,0],gravityTolerance:.01,maxJerk:100}).ok,false);const b={min:[-.1,-1,-1],max:[.1,1,1]};assert.equal(auditSequence({collision:[{kind:'swept-sphere-aabb',a0:[-1,0,0],a1:[1,0,0],radius:.005,box:b}]},{fps:60,require:['collision'],collision:{maxPenetration:.015}}).status,'incomplete')});
test('sampled handover allows proven overlap immediately before transfer, rejects no overlap',()=>{const a={frame:0,objectId:'part',owner:{kind:'support',ids:['tray']},contacts:[{id:'tray',active:true},{id:'left',active:true},{id:'right',active:true}]},b={frame:1,objectId:'part',owner:{kind:'grip',ids:['left','right']},contacts:[{id:'left',active:true},{id:'right',active:true}]};assert.ok(ownershipMetrics([a,b]).ok);a.contacts=a.contacts.filter(c=>c.id==='tray');assert.equal(ownershipMetrics([a,b]).ok,false)});
test('authoring helpers: fixed gravity, rest-to-rest acceleration/braking, stable two-bone target without stretching',()=>{const g=[0,-9.81,0],a=ballisticState([0,1,0],[1,4,0],g,1);assert.ok(near(a.p[1],.095));assert.ok(near(a.v[1],-5.81));const m=restToRest([0,0,0],[1,0,0],1,.5);assert.ok(near(m.p[0],.5));assert.ok(m.v[0]>0);for(const t of [0,1]){const m=restToRest([0,0,0],[1,0,0],1,t);assert.ok(m.v.every(x=>near(x,0))&&m.a.every(x=>near(x,0)))}const q=twoBoneTarget([0,0,0],[.5,0,0],.4,.4,[0,-1,0]);assert.ok(q.ok&&q.error<1e-8);assert.equal(twoBoneTarget([0,0,0],[.9,0,0],.4,.4,[0,-1,0]).status,'unsupported');assert.equal(twoBoneTarget([0,0,0],[.5,0,0],.4,.4,[1,0,0]).status,'unsupported')});

const visibilityConfig={ndcLimit:.98,minVisibleFraction:1};
const subject=()=>({camera:[0,0,0],points:[{world:[0,0,4],ndc:[0,-.7,.8]}],blockers:[]});
test('screen overlays cover critical points even without a world blocker',()=>{
 const input=subject();
 input.screenBlockers=[{min:[-.8,-.8],max:[.8,-.6]}];
 const covered=cameraMetric(input,visibilityConfig);
 assert.equal(covered.ok,false);
 assert.equal(covered.screenOccluded,1);
 input.points[0].ndc[1]=.45;
 assert.equal(cameraMetric(input,visibilityConfig).ok,true);
 input.screenBlockers[0].max[0]=-.9;
 assert.throws(()=>cameraMetric(input,visibilityConfig));
});
test('holes in readings and an empty visibility threshold cannot certify a camera',()=>{
 const point=subject();delete point.points[0].ndc[1];
 assert.throws(()=>cameraMetric(point,visibilityConfig));
 assert.throws(()=>cameraMetric(subject(),{...visibilityConfig,minVisibleFraction:0}));
 assert.throws(()=>cameraMetric({...subject(),blockers:Array(1)},visibilityConfig));
 const cfg={fps:60,require:['camera'],camera:visibilityConfig};
 assert.equal(auditSequence({camera:Array(1)},cfg).status,'failed');
 assert.throws(()=>auditSequence({},{fps:60,require:['toString']}));
});
test('every labelled camera frame must be contiguous',()=>{
 const data={camera:[{...subject(),frame:10},{...subject(),frame:12}]};
 const cfg={fps:60,require:['camera'],camera:visibilityConfig};
 assert.equal(auditSequence(data,cfg).status,'failed');
 data.camera[1].frame=11;
 assert.equal(auditSequence(data,cfg).status,'measured_pass');
});
test('required overlay evidence cannot silently become an empty layer',()=>{
 const cfg={fps:60,require:['camera'],camera:{...visibilityConfig,requireScreenBlockers:true}};
 assert.equal(auditSequence({camera:[subject()]},cfg).status,'incomplete');
 assert.equal(auditSequence({camera:[{...subject(),screenBlockers:[]}]},cfg).status,'measured_pass');
});

const fullCoverage = {fps:60,require:['camera'],camera:{ndcLimit:.98,minVisibleFraction:1,
  requireScreenBlockers:true,expected_frame_count:540,first_frame:0,require_frame_index:true}};
const cleanFrame=frame=>({frame,camera:[0,0,0],points:[{world:[0,0,4],ndc:[0,-.7,.8]}],blockers:[],screenBlockers:[]});
const fullShot=()=>Array.from({length:540},(_,frame)=>cleanFrame(frame));
test('camera declared full shot cannot certify a contiguous prefix (occlusion may be outside trace)',()=>{
 assert.notEqual(auditSequence({camera:fullShot().slice(0,412)},fullCoverage).status,'measured_pass');
});
test('camera declared full shot requires indexed samples',()=>{
 const rows=fullShot();for(const row of rows)delete row.frame;
 assert.notEqual(auditSequence({camera:rows},fullCoverage).status,'measured_pass');
});
test('camera declared full shot rejects full length at wrong offset',()=>{
 const rows=fullShot().map(row=>({...row,frame:row.frame+1}));
 assert.notEqual(auditSequence({camera:rows},fullCoverage).status,'measured_pass');
});
test('camera full trace detects blocker at 412 and passes clean full trace',()=>{
 const rows=fullShot();assert.equal(auditSequence({camera:rows},fullCoverage).status,'measured_pass');
 rows[412].screenBlockers=[{min:[-.8,-.8],max:[.8,-.6]}];
 assert.equal(auditSequence({camera:rows},fullCoverage).status,'failed');
});
test('camera declared full range accepts nonzero global shot start',()=>{
 const rows=fullShot().map(row=>({...row,frame:row.frame+720}));
 const cfg={...fullCoverage,camera:{...fullCoverage.camera,first_frame:720}};
 assert.equal(auditSequence({camera:rows},cfg).status,'measured_pass');
});
test('camera declared count cannot be bypassed with require_frame_index false',()=>{
 const rows=fullShot().map(({frame,...r})=>r);
 const cfg={...fullCoverage,camera:{...fullCoverage.camera,require_frame_index:false}};
 assert.notEqual(auditSequence({camera:rows},cfg).status,'measured_pass');
});
test('camera rejects malformed coverage configuration',()=>{
 const bad=[
  {expected_frame_count:0},{expected_frame_count:-1},{expected_frame_count:1.25},
  {expected_frame_count:'540'},{expected_frame_count:true},{expected_frame_count:null},
  {first_frame:-1},{first_frame:1.25},{first_frame:'0'},{first_frame:false},{first_frame:null},
  {require_frame_index:1},{require_frame_index:'true'},{require_frame_index:null},
  {first_frame:Number.MAX_SAFE_INTEGER,expected_frame_count:540}
 ];
 for(const change of bad){
  const cfg={...fullCoverage,camera:{...fullCoverage.camera,...change}};
  assert.equal(auditSequence({camera:fullShot()},cfg).status,'failed',JSON.stringify(change));
 }
});
test('camera coverage requires exact native indices rather than floats, strings, booleans or holes',()=>{
 for(const tamper of [r=>{r[50].frame=50.5},r=>{r[50].frame='50'},r=>{r[50].frame=true},r=>{delete r[50]}]){
  const rows=fullShot();tamper(rows);
  assert.equal(auditSequence({camera:rows},fullCoverage).status,'failed');
 }
});
test('camera explicit index requirement without a count starts at declared first_frame',()=>{
 const cfg={fps:60,require:['camera'],camera:{ndcLimit:.98,minVisibleFraction:1,requireScreenBlockers:true,require_frame_index:true,first_frame:20}};
 assert.equal(auditSequence({camera:[cleanFrame(20),cleanFrame(21)]},cfg).status,'measured_pass');
 assert.equal(auditSequence({camera:[cleanFrame(21),cleanFrame(22)]},cfg).status,'failed');
});
test('camera legacy samples-only contract preserves both unlabeled and nonzero indexed samples',()=>{
 const cfg={fps:60,require:['camera'],camera:{ndcLimit:.98,minVisibleFraction:1,requireScreenBlockers:true}};
 assert.equal(auditSequence({camera:[cleanFrame(38),cleanFrame(39)]},cfg).status,'measured_pass');
 const {frame,...unlabelled}=cleanFrame(0);
 assert.equal(auditSequence({camera:[unlabelled]},cfg).status,'measured_pass');
 delete unlabelled.screenBlockers;
 assert.equal(auditSequence({camera:[unlabelled]},cfg).status,'incomplete');
});
test('camera complete trace still requires overlay sensors and detects an actual blocker',()=>{
 const rows=fullShot();delete rows[412].screenBlockers;
 assert.equal(auditSequence({camera:rows},fullCoverage).status,'incomplete');
 rows[412].screenBlockers=[{min:[-.8,-.8],max:[.8,-.6]}];
 assert.equal(auditSequence({camera:rows},fullCoverage).status,'failed');
});
