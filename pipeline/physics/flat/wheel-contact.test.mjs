import test from 'node:test';import assert from 'node:assert/strict';import {measureWheel,measureFixedCamera} from './wheel-contact.mjs';
const samples=Array.from({length:60},(_,frame)=>({frame,center:[frame/60,1],angle:-frame/60,active:true})),p={fps:60,radius:1,maxSlipSpeed:.001,maxContactError:.01,minSamples:60};
test('synthetic wheel rolls on support with correct clockwise angle in y-up, no slip; slide/hovers blocked',()=>{assert.equal(measureWheel(samples,p).status,'measured_pass');const slide=structuredClone(samples);slide[20].angle=0;assert.equal(measureWheel(slide,p).status,'failed');const hover=structuredClone(samples);hover[20].center[1]=1.2;assert.equal(measureWheel(hover,p).status,'failed');const no=structuredClone(samples);no.forEach(s=>s.active=false);assert.equal(measureWheel(no,p).status,'unvalidated');assert.throws(()=>measureWheel(samples.filter(s=>s.frame!==10),p));});
test('fixed real camera affine distinct from root movement',()=>{const c=Array.from({length:30},()=>[1,0,0,1,0,0]);assert.equal(measureFixedCamera(c).status,'measured_pass');c[15][4]=2;assert.equal(measureFixedCamera(c).status,'failed')});
test('short disconnected contacts cannot substitute for a continuous rolling interval',()=>{
 const clips=samples.map(s=>({...s,active:s.frame!==30}));
 assert.equal(measureWheel(clips,{...p,minSamples:40}).status,'unvalidated');
 assert.equal(measureWheel(clips,{...p,minSamples:30}).status,'measured_pass');
});
test('sparse samples and collapsed camera are invalid',()=>{
 const broken=structuredClone(samples);delete broken[0].center[0];
 assert.throws(()=>measureWheel(broken,p));
 assert.throws(()=>measureFixedCamera([Array(6).fill(0),Array(6).fill(0)]));
});
