import test from 'node:test';
import assert from 'node:assert/strict';
import {sceneAt,FPS,DURATION,FRAME_COUNT} from './timeline.mjs';
test('duration fixed at 8 seconds, deterministic and bounded',()=>{
 assert.equal(FRAME_COUNT,FPS*DURATION); assert.equal(FPS,30);
 for(let i=0;i<FRAME_COUNT;i++){
  const a=sceneAt(i/FPS),b=sceneAt(i/FPS); assert.deepEqual(a,b);
  for(const v of Object.values(a))if(typeof v==='number')assert.ok(Number.isFinite(v));
  assert.ok(a.x>=-2.1&&a.x<=-.9); assert.ok(a.align>=0&&a.align<=1);
 }
});
test('approach finishes before contact, antenna follows crank, unlock after alignment',()=>{
 assert.ok(sceneAt(.1).x<sceneAt(1.8).x);assert.equal(sceneAt(2.4).x,-.9);
 assert.equal(sceneAt(2.4).contact,0);assert.equal(sceneAt(3.2).contact,1);
 assert.equal(sceneAt(3.2).align,0);assert.ok(sceneAt(4.3).align>0&&sceneAt(4.3).align<1);
 assert.equal(sceneAt(5.5).align,1);assert.equal(sceneAt(5.5).signal,0);
 assert.equal(sceneAt(6.2).signal,1);
 assert.equal(sceneAt(7.5).contact,0);
});
test('three narrative beats have distinct captions',()=>{
 assert.notEqual(sceneAt(0).caption,sceneAt(3.5).caption);
 assert.notEqual(sceneAt(3.5).caption,sceneAt(6.5).caption);
});
