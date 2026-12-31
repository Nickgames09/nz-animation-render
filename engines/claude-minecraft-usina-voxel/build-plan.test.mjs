import test from 'node:test';import assert from 'node:assert/strict';import {blocks,DUR,FPS,T_SLAM} from './build-plan.mjs';
test('pure decorative construction: unique solid voxels, bounded stage, final accent',()=>{
 assert.equal(DUR,6);assert.equal(FPS,60);
 assert.ok(blocks.length>180&&blocks.length<500);
 const keys=blocks.map(b=>[b.x,b.L,b.z].join(','));
 assert.equal(new Set(keys).size,blocks.length);
 assert.ok(blocks.every(b=>[-9,9].includes(b.x)||Math.abs(b.x)<9));
 assert.ok(blocks.every(b=>Number.isInteger(b.L) && b.L>=0&&b.L<=7&&b.T>=.1&&b.T<=T_SLAM));
 assert.equal(blocks.filter(b=>b.T===T_SLAM).length,1);
 for(const group of ['hall','left','right'])assert.ok(blocks.filter(b=>b.group===group).length>40);
 const after=blocks.filter(b=>b.T>3.5);assert.ok(after.length>10);
 console.log({voxels:blocks.length,frames:DUR*FPS,final:T_SLAM});
});
