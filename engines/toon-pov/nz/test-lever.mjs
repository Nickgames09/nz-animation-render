import assert from 'node:assert/strict';
import {leverState,leverPose,leverCamera,PIVOT,LENGTH} from './lever.mjs';
let last=-Infinity;
for(let n=0;n<=75;n++){
 const s=leverState('puxar',n/30,2.5);
 assert.ok(Math.abs(Math.hypot(s.x-PIVOT.x,s.y-PIVOT.y)-LENGTH)<1e-8);
 assert.ok(s.progress>=last);last=s.progress;
 assert.equal(s.gate,0);
}
assert.deepEqual(leverState('aproximar',2.5,2.5),leverState('hesitar',0,2.5));
assert.equal(leverState('hesitar',2.5,2.5).x,leverState('puxar',0,2.5).x);
assert.equal(leverState('puxar',2.5,2.5).x,leverState('abrir',0,2.5).x);
assert.equal(leverState('abrir',0,2.5).gate,0);assert.equal(leverState('abrir',2.5,2.5).gate,1);
const f={B:{hs:1,shJ:-92},mirror:false,phi:0,mx:0,my:0,sway:0,tremble:0};
const p=leverPose({x:-14,y:0,scale:1},f,{x:0,y:-100});assert.equal(p.x,14);assert.equal(p.y,-8);
for(const phase of ['aproximar','hesitar','puxar','abrir']){const cam=leverCamera(phase,1.25,2.5);assert.ok(Number.isFinite(cam.x)&&cam.h>100);}
console.log('lever: continuous four-phase mechanics and camera PASS');
