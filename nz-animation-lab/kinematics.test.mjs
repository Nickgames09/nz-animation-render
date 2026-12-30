import {test} from 'node:test';
import assert from 'node:assert/strict';
import {solveIK} from './ik.mjs';
import {pose,motions} from './motion.mjs';
import {cameraAt,parallax} from './camera.mjs';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
test('IK preserves bone lengths and clamps unreachable targets',()=>{
 for(const a of [1,2,5])for(const b of [1,3,5])for(const bend of [-1,1])for(let i=0;i<100;i++){
 const root={x:2,y:-3},target={x:2+Math.cos(i)*i/5,y:-3+Math.sin(i)*i/5};
 const p=solveIK(root,target,a,b,bend);
 assert.ok(Math.abs(dist(root,p.joint)-a)<1e-7);
 assert.ok(Math.abs(dist(p.joint,p.end)-b)<1e-7);
 if(p.reachable)assert.ok(p.error<1e-7);
 }
});
test('motions deterministic and finite at 60fps',()=>{
 for(const name of motions)for(let i=0;i<600;i++){
 const p=pose(name,i/60);assert.deepEqual(p,pose(name,i/60));
 assert.ok(Object.values(p).every(Number.isFinite));
 }
});
test('camera interpolation and parallax endpoints',()=>{
 const keys=[{t:0,x:0,y:0,zoom:1},{t:2,x:10,y:20,zoom:2}];
 assert.deepEqual(cameraAt(keys,1),{x:5,y:10,zoom:1.5});
 assert.deepEqual(parallax(cameraAt(keys,1),0),{x:0,y:0,zoom:1});
 assert.deepEqual(parallax(cameraAt(keys,1),1),cameraAt(keys,1));
 assert.throws(()=>cameraAt([keys[0],keys[0]],0));
});
