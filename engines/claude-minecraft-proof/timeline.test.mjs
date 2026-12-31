import test from 'node:test';
import assert from 'node:assert/strict';
import {at,heading,FPS,FRAME_COUNT} from './timeline.mjs';
test('300 native frames, correct inventory and bridge',()=>{
 assert.equal(FRAME_COUNT,300);assert.equal(FPS,30);
 assert.equal(at(0).stock,0);assert.equal(at(3.4).stock,1);assert.equal(at(5).stock,2);
 assert.equal(at(7.1).stock,1);assert.equal(at(8).stock,0);
 for(let i=0;i<300;i++){let a=at(i/30);assert.ok(a.stock>=0&&a.stock<=2);if(a.x>.5&&a.x<3.5)assert.equal(a.blocks,2);assert.deepEqual(a,at(i/30));}
});
test('actual direction, alternate foot planting, no ground penetration',()=>{
 let count=0,plant=0,alt=0, min=1;
 for(let t=.005;t<9.98;t+=.005){
  let a=at(t),b=at(t+.005),v=(b.x-a.x)/.005;
  if(v>0.06){assert.ok(Math.sin(heading(t))*v>.97*v);min=Math.min(min,Math.sin(heading(t)));count++;
   if(a.segment===b.segment&&a.n===b.n){
    assert.equal(a.feet[a.support].lift,0);
    assert.ok(Math.abs(a.feet[a.support].x-b.feet[a.support].x)<1e-8);
    plant++;
   }else if(a.segment===b.segment&&a.n!==b.n){assert.notEqual(a.support,b.support);alt++;}
  }
  for(let f of a.feet)assert.ok(f.lift>=0&&f.lift<=.281);
 }
 console.log({headingDotMin:min,headingSamples:count,plantSamples:plant,alternations:alt}); assert.ok(count>800&&plant>600&&alt>8);
});

