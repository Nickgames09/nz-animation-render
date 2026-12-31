import test from 'node:test';
import assert from 'node:assert/strict';
import {checkVehicle, checkEnding} from './framing.mjs';

const sample = x => ({carHeight:1.655, frame:Array.from({length:8}, () => [x,-.91])});

test('detects the KM13 v2 regression before encoding', async () => {
  const calls = [];
  await assert.rejects(checkEnding(async t => {
    const f = Math.round(t * 30);
    calls.push(f);
    return sample(f === 350 ? .940022954461894 : .92);
  }, 360, 30), /at 350 /);
  assert.deepEqual(calls, [348,349,350]);
});

test('includes the final frame and preserves inclusive margins', async () => {
  const calls = [];
  await checkEnding(async t => {calls.push(t); return sample(-.94)}, 360, 30);
  assert.equal(calls.length, 12);
  assert.equal(calls.at(-1), 359 / 30);
});

test('rejects invalid output, missing corners and vertical overflow', () => {
  for (const m of [null, sample(NaN), {...sample(0),frame:[]}, {...sample(0),carHeight:Infinity}]) {
    assert.throws(() => checkVehicle(m, 1), /at 1 /);
  }
  const m = sample(0);
  m.frame[7][1] = .911;
  assert.throws(() => checkVehicle(m, 2), /at 2 /);
});
