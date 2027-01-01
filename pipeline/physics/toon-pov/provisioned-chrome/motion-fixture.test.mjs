import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
test('original generic motion fixture uses native pose, grip and fixed camera; 360 source frames, no actual audio',()=>{
 const piece=JSON.parse(read('./fixture-motion/piece.json')),voice=JSON.parse(read('./fixture-motion/voice.json'));
 assert.equal(piece.fps*piece.duration,360);assert.equal(piece.music,false);assert.equal(piece.captions,false);assert.equal(voice.estimated,true);
 assert.deepEqual(voice,JSON.parse(read('./fixture/voice.json')));assert(!fs.existsSync(new URL('./fixture-motion/voice/voice.wav',import.meta.url)));
 const raw=read('./fixture-motion/story.js');assert(!/https?:|AudioContext|renderAudioWav|fetch\(/.test(raw));const scenes={};vm.runInNewContext(raw,{window:{TOON:{scenes}}});
 const poses=[],holds=[],cam=[],actor={pose:(...a)=>poses.push(a),hold:(fn,o)=>holds.push(o)},S={look(){},draw(){},char:o=>{assert.equal(o.pose,'hold-one');return actor},subject:a=>assert.equal(a,actor),cam:{set:c=>cam.push(c)}};
 scenes.fixture(S);assert.equal(poses.length,6);assert.equal(holds.length,1);assert.deepEqual([...holds[0].anchor],[0,0]);assert.equal(holds[0].grip,'wrap');assert.equal(cam.length,1);assert.equal(cam[0].h,1280/5.1);assert.equal(poses.at(-1)[1]+poses.at(-1)[2],6.22);
});
