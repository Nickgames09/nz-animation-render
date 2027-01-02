import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import path from 'node:path';import {createRequire} from 'node:module';import {createHash} from 'node:crypto';import {compile,stateAt,FPS,FRAME_COUNT,DURATION,PROFILES} from './timeline.mjs';
const p=path.resolve(process.argv[2]);assert.equal(createHash('sha256').update(fs.readFileSync(p)).digest('hex'),'170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa');const T=createRequire(import.meta.url)(p);
const c={THREE:T,document:{createElement:()=>({getContext:()=>({fillRect(){}})})}};c.window=c;vm.createContext(c);
vm.runInContext(fs.readFileSync(new URL('stage-generic.js',import.meta.url),'utf8'),c);
if(fs.existsSync(new URL('candidate.js',import.meta.url)))vm.runInContext(fs.readFileSync(new URL('candidate.js',import.meta.url),'utf8'),c);
assert.ok(c.NZ_STAGE_CAL,'actual native Build mesh API');
assert.equal(FPS,30);assert.equal(FRAME_COUNT,360);assert.equal(DURATION,12);
for(const profile of PROFILES){const p=compile({version:1,profile,fps:30,duration:12}),g=c.NZ_STAGE_CAL.build(p),q=c.NZ_STAGE_CAL.check(p,g,f=>stateAt(f/FPS,profile));assert.equal(q.frames,360);assert.equal(q.reverse,360);assert.equal(q.occluded,0);assert.equal(q.contactRays,720);assert.ok(q.maxContactError<.003&&q.maxFixtureError<1e-6&&q.maxPulleyError<.004&&q.minMotion15>8&&q.minCrop>0);console.log(JSON.stringify(q));}
for(const x of [null,{}, {version:1,profile:'blocos',fps:60,duration:12},{version:1,profile:'other',fps:30,duration:12},{version:1,profile:'blocos',fps:30,duration:12,story:'no'}])assert.throws(()=>compile(x))
