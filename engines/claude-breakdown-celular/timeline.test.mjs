import {test} from 'node:test';import assert from 'node:assert/strict';import {FPS,DURATION,FRAME_COUNT,motionAt,labelAt,Y0,Y1} from './timeline.mjs';
test('480 native 60fps requests, five actual hardware layers separate with smooth easing',()=>{
 assert.equal(FPS,60);assert.equal(FRAME_COUNT,480);assert.deepEqual(motionAt(0).y,Y0);assert.deepEqual(motionAt(4).y,Y1);
 for(let f=0;f<FRAME_COUNT;f++){const a=motionAt(f/FPS),b=motionAt((f+1)/FPS);a.y.forEach((y,i)=>{assert.ok(b.y[i]>=y-1e-10);assert.ok(Math.abs(b.y[i]-y)<.08)});
 assert.ok(Math.abs(a.rotationY-b.rotationY)<.06);}
});
test('labels stay hidden until the actual explosion completes and reveal in top-down order',()=>{
 for(let i=0;i<6;i++){assert.equal(labelAt(3.8,i).text,0);assert.equal(labelAt(6,i).text,1);for(let t=3.8;t<6;t+=.05)if(i)assert.ok(labelAt(t,i-1).text>=labelAt(t,i).text)}
});
