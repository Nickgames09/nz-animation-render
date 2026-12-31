const assert = require('node:assert/strict');
const {state} = require('./timeline.cjs');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const boxes = [];
const context = {
  collect:b=>boxes.push(b), RS:{define(){}}, NZCity:require('./timeline.cjs'), f:()=>null,
  R3:{box:(w,h,d,_,x,y,z)=>({min:{x:x-w/2,y:y-h/2,z:z-d/2},max:{x:x+w/2,y:y+h/2,z:z+d/2}})}
};
vm.runInNewContext(readFileSync(__dirname+'/scene.js','utf8')+
  '\nscene={add(...objects){objects.forEach(o=>collect(o))}};station(.08,0);station(.92,1);',
  context);
assert.equal(boxes.length,28);
const hit = context.stationBlocks;
assert.equal(typeof hit,'function');
const eye={x:0,y:0,z:5}, target={x:0,y:0,z:0};
const cube=z=>({min:{x:-1,y:-1,z:z-1},max:{x:1,y:1,z:z+1}});
assert.ok(hit(eye,target,cube(2)));
assert.ok(!hit(eye,target,cube(-2)));
assert.ok(!hit(eye,target,cube(7)));
assert.ok(!hit({...eye,x:2},{...target,x:2},cube(2)));
for(let i=0;i<540;i++){
  const q=state(i/60);
  const camera={x:q.cameraX,y:q.cameraY,z:q.cameraZ};
  const samples=context.windowSamples(q);
  assert.equal(samples.length,5);
  for(const p of samples){
    assert.ok(!boxes.some(box=>hit(camera,p,box)), 'station occlusion at '+i);
  }
  if(q.arrived)assert.ok(Math.abs(q.roofY-1.555-boxes[15].max.y-.08)<1e-8);
}
console.log('540 poses, 5 window rays per pose, 28 station boxes, actual arrival gap OK');
