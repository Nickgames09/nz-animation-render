import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {validateVisual,createTimeline,CONTACT_FRAMES,SOURCE_SHA} from './timeline.mjs';
const source=JSON.parse(fs.readFileSync(new URL('./visual-plan.json',import.meta.url),'utf8')),clone=()=>structuredClone(source);
test('exact source and global 13-plan intervals, only P01 rendered',()=>{
 const d=validateVisual(clone());assert.equal(d.source.json_sha256,SOURCE_SHA);assert.equal(d.intervals.at(-1).end_frame,2250);
 const q=createTimeline(d);assert.equal(q.FRAME_COUNT,150);assert.equal(q.DURATION,5);
 assert.throws(()=>createTimeline(d,'P02'),/Unsupported/);assert.throws(()=>q.stateAtFrame(150),/outside/);
 let a=clone();a.intervals[2].start_frame++;assert.throws(()=>validateVisual(a),/interval/);
 a=clone();a.source.json_sha256='0'.repeat(64);assert.throws(()=>validateVisual(a),/hash/);
 a=clone();a.private_audio='forbidden.wav';assert.throws(()=>validateVisual(a),/envelope/);
});
test('five distinct moving-face contacts, no door opening/progress in P01, stable pause',()=>{
 const t=createTimeline(clone());let starts=[],last=false;
 for(let f=0;f<150;f++){const q=t.stateAtFrame(f);assert.equal(q.global_frame,f);assert.deepEqual(q,t.stateAtFrame(f));assert(q.buttonDepression>=0&&q.buttonDepression<=.065);assert(q.doorClosed);assert(q.panelLights.every(x=>!x));if(q.press){assert.equal(q.tipZ,q.buttonFaceZ);if(!last)starts.push(f)}else assert(q.tipZ>q.buttonFaceZ);last=q.press;}
 assert.deepEqual(starts,CONTACT_FRAMES);assert.equal(starts.length,5);assert.equal(t.stateAtFrame(149).pressCompleted,5);
 assert.equal(t.stateAtFrame(149).reach,0);assert.equal(t.stateAtFrame(149).footDeg,0);
 assert(t.stateAtFrame(149).pause>.99);
});
test('right foot lifts while equal hip/knee bend returns sole to the same planted pose',()=>{
 const t=createTimeline(clone());let max=0;
 for(let f=0;f<150;f++){let q=t.stateAtFrame(f);let lift=1-Math.cos(q.footDeg*Math.PI/180);assert(lift>=0);max=Math.max(max,lift)}
 assert(max>.06);assert.equal(t.stateAtFrame(0).footDeg,0);for(let f of CONTACT_FRAMES)assert.equal(t.stateAtFrame(f).footDeg,0);
});
