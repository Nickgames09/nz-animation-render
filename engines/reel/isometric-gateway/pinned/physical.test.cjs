const {test}=require('node:test'),assert=require('node:assert/strict');
const T=require('./timeline.js');
test('bus rolls on lane with wheels and then opens doors only at stop',()=>{
 let prev=null,maxA=0,peak=0,stop=0;
 for(let i=0;i<T.FRAME_COUNT;i++){
  const s=T.stateAt(i/T.FPS),v=s.vehicle;
  assert.ok(v.x>=-4.42&&v.x+1.8<=4.62&&v.y>=2.72&&v.y+.88<=3.80);
  assert.ok(Math.abs(v.wheelZ-v.radius-.012)<1e-9);
  if(prev){
   assert.ok(v.x>=prev.x-1e-9);
   assert.ok(Math.abs((v.wheelAngle-prev.wheelAngle)*v.radius+(v.x-prev.x))<1e-7);
   maxA=Math.max(maxA,Math.abs(v.speed-prev.speed)*60);
  }
  if(v.door>0){assert.ok(v.speed<1e-6);stop++}
  peak=Math.max(peak,v.speed);prev=v;
 }
 assert.ok(maxA<6.5&&peak>2.5&&stop>30);
});
test('bus has actual sustained world motion and boarding response across prior hold',()=>{
 let a=T.stateAt(6.25),b=T.stateAt(7.0833333333);
 assert.ok(b.vehicle.x-a.vehicle.x>2.0);
 assert.ok(b.passenger.x-a.passenger.x>.45);
 let angles=[];
 for(let i=375;i<426;i++)angles.push(T.stateAt(i/60).passenger.arm);
 assert.ok(Math.max(...angles)-Math.min(...angles)>.7);
});
test('grounded foot remains planted; other foot swings; feet off road',()=>{
 let prev=null,contacts=0,swings=0;
 for(let i=0;i<T.FRAME_COUNT;i++){
  const p=T.stateAt(i/60).passenger;
  assert.ok(p.y<2.21&&p.y>1.8);assert.ok(p.x>=.02&&p.x<=1.92+1e-9);
  assert.ok(p.feet.some(f=>f.contact));
  for(let j=0;j<2;j++){
   const f=p.feet[j];assert.ok(f.z>=.11-1e-9);
   if(f.contact){
    assert.ok(Math.abs(f.z-.11)<1e-9);contacts++;
    if(prev&&prev.feet[j].contact)assert.ok(Math.hypot(f.x-prev.feet[j].x,f.y-prev.feet[j].y,f.z-prev.feet[j].z)<1e-7);
   }else if(f.z>.13)swings++;
  }
  prev=p;
 }
 assert.ok(contacts>600&&swings>20);
});

test('acceleration eases in and out rather than jerking at segment boundaries',()=>{
 for(const t of [T.BUS_START,T.BUS_START+T.ACCEL,T.BUS_STOP-T.BRAKE,T.BUS_STOP]){
  const a=T.stateAt(t-.001).vehicle.speed,b=T.stateAt(t+.001).vehicle.speed;
  assert.ok(Math.abs(b-a)/.002<.12,t);
 }
});
