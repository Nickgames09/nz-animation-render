import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {W, H} from './pixel-diff.mjs';
import {production, needsGpu} from './production-map.mjs';
import {gpuHash, indexTraces, checkPairs, pairPlan} from './verify-serial-evidence.mjs';

const ctx = 'test-session';
const digest = s => createHash('sha256').update(s).digest('hex');
const traces = production.map((r, outer) => ({outer, target:r.target, ctx, size:[W,H],
  composerMSAA:4, gpu_sha256:needsGpu(r) ? digest('gpu' + r.target) : null}));
const records = new Map(traces.map(t => [t.outer, {rgba:digest('pixels' + t.target),gpu:t.gpu_sha256}]));
const checks = pairPlan().map(([label,target,i,j]) => ({label,target,outerA:i,outerB:j,ctx,exact:true,
  gpuA:records.get(i).gpu, gpuB:records.get(j).gpu, rgbaA:records.get(i).rgba, rgbaB:records.get(j).rgba}));

test('GPU readback inverts only row order, including alpha', () => {
  const rgba = Buffer.alloc(W * H * 4);
  rgba[3] = 1;
  rgba[W * 4 + 10] = 2;
  const raw = Buffer.alloc(rgba.length);
  raw[(H-1) * W * 4 + 3] = 1;
  raw[(H-2) * W * 4 + 10] = 2;
  assert.equal(gpuHash(rgba), digest(raw));
  rgba[3] = 0;
  assert.notEqual(gpuHash(rgba), digest(raw));
  assert.throws(() => gpuHash(rgba.subarray(1)), /dimensions/);
});
test('a missing trace or a switched context invalidates the export', () => {
  assert.equal(indexTraces(traces, ctx).size, 594);
  assert.throws(() => indexTraces(traces.slice(1), ctx), /missing trace/);
  assert.throws(() => indexTraces([...traces, {...traces[0], ctx:'second'}], ctx), /context/);
  assert.throws(() => indexTraces([...traces, {...traces[0], target:99}], ctx), /target/);
  assert.throws(() => indexTraces([...traces, {...traces[0], gpu_sha256:digest('x')}], ctx), /repeated/);
});
test('repeating a valid pair cannot replace a missing pair', () => {
  checkPairs(checks, records, ctx);
  assert.throws(() => checkPairs([...checks.slice(1),checks[1]], records, ctx), /missing pair/);
  assert.throws(() => checkPairs([{...checks[0], outerB:0},...checks.slice(1)], records, ctx), /evidence/);
});
test('both PNG and GPU source anchors must match independently', () => {
  for (const key of ['rgba','gpu']) {
    const changed = new Map(records);
    changed.set(36, {...records.get(36), [key]:digest('changed')});
    assert.throws(() => checkPairs(checks, changed, ctx), /anchor/);
  }
});
