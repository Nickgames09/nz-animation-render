import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prePairs} from './production-map.mjs';
import {validatePaving} from './verify-paving.mjs';

const ref = JSON.parse(readFileSync(new URL('./paving-anchors.json',import.meta.url),'utf8'));
const floor = [{width:2048,height:2048,readback:true,sha256:ref.texture}];
const samples = {};
for (const {target,forward,reverse} of prePairs) {
  for (const i of [forward,reverse]) {
    samples[i] = {target,gpu_sha256:ref.frames[target].gpu,rgba_sha256:ref.frames[target].rgba};
  }
}
test('independent references require eight distinct controls and the original floor', () => {
  assert.equal(new Set(Object.values(ref.frames).map(f => f.rgba)).size,8);
  assert.equal(validatePaving(floor,samples).results.length,16);
  assert.throws(() => validatePaving([],samples), /missing paving/);
  assert.throws(() => validatePaving([{...floor[0],sha256:'x'}],samples), /paving bytes/);
});
test('reject matching forward and reverse images when both differ from the reference', () => {
  for (const key of ['gpu_sha256','rgba_sha256']) {
    const replacement = structuredClone(samples);
    replacement[18][key]=replacement[34][key]=samples[19][key];
    assert.throws(() => validatePaving(floor,replacement), /independent/);
  }
});
