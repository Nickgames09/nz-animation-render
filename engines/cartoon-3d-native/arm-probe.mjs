import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {sleeve} from './arm-samples.mjs';
import {readRGBA} from './pixel-diff.mjs';
import {samplePairs} from './probe-map.mjs';
const root = process.argv[2];
const fixture=JSON.parse(readFileSync(new URL('./paving-anchors.json',import.meta.url),'utf8'));
const report=JSON.parse(readFileSync(join(root,'probe-receipt.json'),'utf8'));
assert.ok(report.allExact && report.uniqueTargets===8 && report.pavingExact);
assert.equal(report.pavingByEpoch[0].sha256,fixture.texture);
const results=samplePairs.map(({target,forward})=>{
  const rgba=readRGBA(join(root,'ctx0-outer'+forward+'-target'+target+'-forward.png'));
  return sleeve(target,rgba);
});
console.log(JSON.stringify(results));
assert.ok(results.every(r=>r.interior>2000 && r.dark===0),'unexpected dark line inside the sleeve');
