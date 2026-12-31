import {test} from 'node:test';import assert from 'node:assert/strict';
import {stateAt,FPS,DURATION,FRAME_COUNT,CUT1,CUT2,STOP,LIGHT_OFF,SHADOW_ON} from './timeline.mjs';
test('three recurring road passes, deterministically sought; wheels follow true path',()=>{
 assert.equal(FPS,30);assert.equal(DURATION,12);assert.equal(FRAME_COUNT,360);
 let prev=stateAt(0),cuts=0;
 for(let i=0;i<FRAME_COUNT;i++){
  const a=stateAt(i/FPS);assert.deepEqual(a,stateAt(i/FPS));
  if(a.pass===prev.pass){assert.ok(a.z>=prev.z-1e-7);assert.ok(Math.abs((a.z-prev.z)-(a.distance-prev.distance))<1e-6);}
  else {cuts++;assert.ok(a.z<prev.z-10);assert.ok(Math.abs(a.distance-prev.distance)<.24);}
  assert.ok(a.speed>=0&&a.speed<7);prev=a;
 }
 assert.equal(cuts,2);assert.equal(stateAt(CUT1).pass,1);assert.equal(stateAt(CUT2).pass,2);
});
test('the shadow appears only after stopping and the station light goes out',()=>{
 assert.equal(stateAt(0).sign,0);assert.equal(stateAt(CUT1).sign,1);
 assert.equal(stateAt(STOP).z,-4.8);assert.equal(stateAt(STOP).speed,0);
 assert.equal(stateAt(LIGHT_OFF).lamp,0);assert.ok(SHADOW_ON>LIGHT_OFF);
 assert.equal(stateAt(SHADOW_ON-.1).shadow,0);
 assert.ok(stateAt(DURATION).shadow>.95);
 assert.ok(stateAt(DURATION).z+2.44<0); // vehicle never reaches the distant silhouette
});
