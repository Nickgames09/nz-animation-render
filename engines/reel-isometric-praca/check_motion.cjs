'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),T=require('./timeline.js');
const motion=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
assert.equal(motion.length,T.FRAME_COUNT);
let prev=null,contacts=0,maxWheelError=0,maxSlip=0,maxGround=0,maxOverlap=0;
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
// JS implementations can differ by a final ULP; JSON normalizes signed zero. Preserve exact fields/structure.
function same(actual,expected,path='frame'){
 if(typeof expected==='number'){assert.ok(typeof actual==='number'&&Number.isFinite(actual)&&Math.abs(actual-expected)<1e-9,path);return}
 if(expected&&typeof expected==='object'){assert.deepEqual(Object.keys(actual),Object.keys(expected),path);for(const k of Object.keys(expected))same(actual[k],expected[k],path+'.'+k);return}
 assert.equal(actual,expected,path);
}
for(let f=0;f<motion.length;f++){
 const t=f/T.FPS,r=motion[f],expected=T.traceFrame(t);
 same(r,expected,'draw state differs from planned state: '+f);
 const a=r.actors,b=prev?.actors;
 if(a.bus){
  const [angle,door]=a.bus.pose;
  if(b?.bus){
   const dx=a.bus.root[0]-b.bus.root[0],dtheta=angle-b.bus.pose[0],e=Math.abs(dx+dtheta*.145)*T.FPS;
   maxWheelError=Math.max(maxWheelError,e);
   if(door>0)assert.ok(Math.abs(dx)<1e-9,'bus door opens before stopped');
  }
  for(const k of a.bus.on_ground)maxGround=Math.max(maxGround,Math.abs(a.bus.anchors[k][1]-.012));
  for(const q of ['passenger','gardener','truck']){
   const x=a.bus.world_box,y=a[q].world_box;
   const p=Math.max(0,Math.min(...[0,1,2].map(i=>Math.min(x[i+3],y[i+3])-Math.max(x[i],y[i]))));
   maxOverlap=Math.max(maxOverlap,p);
  }
 }
 for(const k of ['passenger','gardener'])if(a[k]){
  assert.ok(a[k].on_ground.length>0,'no foot support '+f);
  for(const foot of a[k].on_ground){
   contacts++;const point=a[k].anchors[foot];
   maxGround=Math.max(maxGround,Math.abs(point[1]-.11));
   if(b?.[k]&&b[k].on_ground.includes(foot))maxSlip=Math.max(maxSlip,dist(point,b[k].anchors[foot])*T.FPS);
  }
 }
 prev=r;
}
assert.ok(maxWheelError<1e-8&&maxGround<1e-8&&maxSlip<1e-8&&maxOverlap<1e-8&&contacts>700);
const a=motion[Math.round(6.25*T.FPS)],b=motion[425],measure=(x,y)=>y.root[0]-x.root[0];
const receipt={frames:motion.length,actual_seek_draw_state:!process.argv.includes('--dry-run'),sha256:createHash('sha256').update(fs.readFileSync(process.argv[2])).digest('hex'),fixed_projection:a.camera,previous_freeze_interval:[a.t,b.t],
 bus_world_displacement:measure(a.actors.bus,b.actors.bus),passenger_world_displacement:measure(a.actors.passenger,b.actors.passenger),maxRollingSlipSpeed:maxWheelError,maxContactGroundError:maxGround,maxPlantedSlipSpeed:maxSlip,maxPairAABBPenetration:maxOverlap,contactSamples:contacts,artistic_QA:'pending'};
assert.ok(receipt.bus_world_displacement>2&&receipt.passenger_world_displacement>.45);
fs.writeFileSync(process.argv[3],JSON.stringify(receipt,null,2)+'\n');
console.log(JSON.stringify(receipt));
