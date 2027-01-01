import {keys,probe,samplePairs} from './probe-map.mjs';
import assert from 'node:assert/strict';
assert.equal(probe.length,35);
assert.ok(probe.every((r,i)=>Number.isInteger(r.target)&&r.target>=0&&r.target<540&&(i===0||r.target!==probe[i-1].target)));
for(const [phase,order] of [['warm-forward',keys],['warm-reverse',keys.slice().reverse()],['forward',keys],['reverse',keys.slice().reverse()]])assert.deepEqual(probe.filter(r=>r.phase===phase).map(r=>r.target),order);
assert.equal(samplePairs.length,8);assert.ok(samplePairs.every(p=>p.forward>=18&&p.forward<=25&&p.reverse>=27&&p.reverse<=34&&probe[p.forward].target===probe[p.reverse].target));
console.log(JSON.stringify({probeFrames:probe.length,contexts:2,maxNativeCaptures:70,pairs:samplePairs}));
