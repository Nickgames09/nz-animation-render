import assert from 'node:assert/strict';
import {compile,state,check,N} from './motion.mjs';
const cfg=compile({profile:'wheel-arc-v1',fps:60,duration:7.8});
for(const p of [{...cfg,fps:30},{...cfg,profile:'old'},{...cfg,asset:'foreign'}])assert.throws(()=>compile(p));
for(const f of [N,-1,1.2,NaN])assert.throws(()=>state(cfg,f));
const r=check(cfg);assert.equal(r.frames,468);assert.equal(r.unique,468);assert.equal(r.reverse,468);assert.equal(r.halfFrames,935);
assert(r.maxGap<1e-9&&r.maxSlip<1e-9&&r.arc>600&&r.minMargin>12&&r.minStep>.5&&r.maxStep<1);
console.log(JSON.stringify(r));
