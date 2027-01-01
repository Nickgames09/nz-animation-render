import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prePairs} from './production-map.mjs';

const anchors = JSON.parse(readFileSync(new URL('./paving-anchors.json',import.meta.url),'utf8'));

export function validatePaving(flooring, evidence) {
  assert.ok(flooring.length > 0, 'missing paving source');
  for (const floor of flooring) {
    assert.deepEqual([floor.width,floor.height,floor.readback], [2048,2048,true]);
    assert.equal(floor.sha256, anchors.texture, 'paving bytes differ');
  }
  assert.equal(prePairs.length, 8);
  const results = [];
  for (const {target,forward,reverse} of prePairs) {
    const ref = anchors.frames[target];
    for (const index of [forward,reverse]) {
      const sample = evidence[index];
      assert.equal(sample.target, target, 'wrong reference target');
      assert.equal(sample.gpu_sha256, ref.gpu, 'independent GPU mismatch at '+target);
      assert.equal(sample.rgba_sha256, ref.rgba, 'independent PNG mismatch at '+target);
      results.push({target,index,gpu:ref.gpu,rgba:ref.rgba});
    }
  }
  return {reference_run:anchors.run,reference_commit:anchors.commit,
    texture:anchors.texture,results};
}
