import assert from 'node:assert/strict';import {compile,state,check,N,topology} from './motion.mjs';
const q=compile({profile:'branch-contact-v1',fps:60,duration:5.5});
for(const b of [{...q,fps:30},{...q,profile:'other'},{...q,lines:['story']}])assert.throws(()=>compile(b));
for(const f of [-1,N,NaN,1.5])assert.throws(()=>state(q,f));
const a=check(q);assert.equal(a.frames,330);assert.equal(a.finalBranches,31);assert(a.maxGap<1e-9&&a.maxLengthError<1e-9&&a.crossings===0);assert.equal(a.unique,330);assert.equal(a.halfFrames,659);
assert.equal(topology.filter(s=>s.parent===null).length,1);for(const b of topology){const kids=topology.filter(x=>x.parent===b.id);assert.equal(kids.length,b.depth===4?0:2)}
console.log(JSON.stringify(a));
