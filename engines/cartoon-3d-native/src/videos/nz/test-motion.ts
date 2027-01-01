import assert from 'node:assert/strict';
import {state,FPS,TOTAL,SU,anchor,point} from './story.ts';
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
let grip=0,free=0,last=null,maxStep=0,maxGap=0,minAngle=180,maxCOM=0,tail=0,minClear=1e9;
for(let f=0;f<TOTAL;f++){const s=state(f);assert.deepEqual(state(f),s);
for(const [a,b,c,L] of [[s.shoulder,s.elbow,s.hand,120],[s.hipL,s.kneeL,s.footL,147],[s.hipR,s.kneeR,s.footR,147]]){assert.ok(Math.abs(dist(a,b)-L)<1e-7);assert.ok(Math.abs(dist(b,c)-L)<1e-7);const cos=(L*L+L*L-dist(a,c)**2)/(2*L*L);minAngle=Math.min(minAngle,Math.acos(Math.max(-1,Math.min(1,cos)))*180/Math.PI);}
assert.deepEqual(s.footL,[242,956]);assert.deepEqual(s.footR,[350,956]);maxCOM=Math.max(maxCOM,Math.abs(s.center-296));assert.ok(s.center>=250&&s.center<=342);
const kp=point(s.knob);if(s.grip){grip++;maxGap=Math.max(maxGap,dist(point(s.hand),kp));assert.ok(dist(point(s.hand),kp)<1e-9)}else free++;
if(last){maxStep=Math.max(maxStep,dist(last.hand,s.hand));assert.ok(s.angle>=last.angle-1e-9);if(f>=480)tail+=dist(last.hand,s.hand);}
assert.ok(s.hand[0]>30&&s.hand[0]<575&&s.hand[1]>80&&s.hand[1]<940);assert.ok(s.elbow[0]>30&&s.elbow[0]<575&&s.elbow[1]>80&&s.elbow[1]<940);
last=s;}
assert.equal(TOTAL,540);assert.equal(FPS,60);assert.ok(grip>250&&free>60);assert.ok(minAngle>30);assert.ok(maxStep<20);assert.ok(tail>20);assert.ok(state(539).angle>2*Math.PI);console.log(JSON.stringify({frames:TOTAL,fps:FPS,grip,free,maxGap,minAngle,maxStep,maxCOM,tail,contact:'2D kinematic proxy; pixel and occlusion not tested'}));