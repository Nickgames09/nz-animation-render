// Independent audit of the existing serial artifact. Works offline, after extraction.
// node verify-serial-evidence.mjs path/to/out-serial
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {W, H, readRGBA, groundWhite} from './pixel-diff.mjs';
import {production, prePairs, postPairs, episodeOffset, needsGpu} from './production-map.mjs';

const sha = data => createHash('sha256').update(data).digest('hex');
const validHash = h => typeof h === 'string' && /^[0-9a-f]{64}$/.test(h);
const contract = 'single_persistent_context_only';

// readPixels starts at the bottom-left corner. Chromium PNG starts at top-left.
// Only row order changes. Never round, ignore channels, or compare lossy H.264 to PNG.
export function gpuHash(rgba) {
  assert.equal(rgba.length, W * H * 4, 'RGBA dimensions');
  const hash = createHash('sha256');
  for (let y = H - 1; y >= 0; y--) hash.update(rgba.subarray(y * W * 4, (y + 1) * W * 4));
  return hash.digest('hex');
}

export function indexTraces(traces, ctx) {
  assert.ok(typeof ctx === 'string' && ctx.length > 0, 'missing session');
  const index = new Map();
  for (const t of traces) {
    assert.equal(t.ctx, ctx, 'different WebGL context');
    const row = production[t.outer];
    assert.ok(Number.isInteger(t.outer) && row, 'unexpected capture index');
    assert.equal(t.target, row.target, 'incorrect target');
    assert.deepEqual(t.size, [W, H], 'buffer size');
    assert.equal(t.composerMSAA, 4, 'unexpected MSAA');
    if (needsGpu(row)) assert.ok(validHash(t.gpu_sha256), 'missing GPU fingerprint');
    if (index.has(t.outer)) {
      assert.equal(t.gpu_sha256, index.get(t.outer).gpu_sha256, 'inconsistent repeated trace');
    }
    index.set(t.outer, t);
  }
  assert.equal(index.size, 594, 'missing trace');
  return index;
}

export function pairPlan() {
  const plan = [];
  for (const a of prePairs) {
    const b = postPairs.find(item => item.target === a.target);
    const source = episodeOffset + a.target;
    plan.push(['pre-flight', a.target, a.forward, a.reverse],
      ['post-flight', a.target, b.forward, b.reverse],
      ['pre-post', a.target, a.forward, b.forward],
      ['pre-source', a.target, a.forward, source],
      ['post-source', a.target, b.forward, source]);
  }
  return plan;
}

export function checkPairs(checks, records, ctx) {
  const plan = pairPlan();
  assert.equal(plan.length, 40);
  assert.equal(checks.length, 40, 'pair count');
  for (const [label, target, i, j] of plan) {
    const a = records.get(i), b = records.get(j);
    assert.ok(a && b && validHash(a.rgba) && validHash(a.gpu), 'missing anchor');
    assert.equal(a.rgba, b.rgba, 'anchor pixels');
    assert.equal(a.gpu, b.gpu, 'anchor framebuffer');
    const check = checks.find(c => c.label === label && c.target === target);
    assert.ok(check, 'missing pair ' + label + ' at ' + target);
    assert.deepEqual(check, {label, target, outerA:i, outerB:j, exact:true,
      rgbaA:a.rgba, rgbaB:b.rgba, gpuA:a.gpu, gpuB:b.gpu, ctx}, 'inconsistent pair evidence');
  }
}

export function verify(dir) {
  const json = file => JSON.parse(readFileSync(join(dir, file), 'utf8'));
  const receipt = json('receipt.json'), seek = json('serial-seek.json');
  const progress = json('serial-progress.json'), traces = json('serial-traces.json');
  assert.equal(receipt.qa_tecnico, 'PASS_SINGLE_CONTEXT_ONLY');
  assert.equal(receipt.qa_cross_context, 'FAIL_HISTORICAL');
  assert.equal(seek.historical_cross_context_exact, false);
  assert.equal(seek.historical_cross_context_run, 53095623095);
  assert.equal(receipt.cross_context_run, seek.historical_cross_context_run);
  assert.equal(receipt.publicacao, false);
  assert.equal(seek.publication, false);
  assert.equal(receipt.qa_artistico, 'PENDENTE');
  assert.equal(receipt.contract, contract);
  assert.equal(seek.contract, contract);
  assert.equal(progress.next, 594);
  assert.equal(progress.sourceFrames, 540);
  assert.deepEqual(progress.errors, []);
  assert.equal(progress.preflight, true);
  assert.equal(progress.postflight, true);
  assert.equal(seek.all_same_context_exact, true);
  assert.equal(seek.ctx_count, 1);
  assert.equal(seek.native_trace_events, traces.length);
  const ctx = progress.contextId, byOuter = indexTraces(traces, ctx);
  const records = new Map(), pixels = new Set(), pngs = new Set();
  assert.equal(Object.keys(seek.source).length, 540);
  for (let target = 0; target < 540; target++) {
    const outer = episodeOffset + target, s = seek.source[target];
    assert.ok(s && s.phase === 'episode' && s.ctx === ctx && s.target === target, 'source sequence');
    assert.ok(validHash(s.rgba_sha256) && validHash(s.png_sha256), 'source fingerprint');
    assert.equal(s.gpu_sha256, byOuter.get(outer).gpu_sha256);
    pixels.add(s.rgba_sha256);
    pngs.add(s.png_sha256);
    records.set(outer, {rgba:s.rgba_sha256, gpu:s.gpu_sha256});
  }
  assert.equal(pixels.size, 540, 'duplicate source pixels');
  assert.equal(pngs.size, 540, 'duplicate source PNG');
  const anchors = new Set(pairPlan().flatMap(([, , i, j]) => [i, j]));
  let controls = 0;
  for (const i of anchors) {
    const {phase, target} = production[i];
    if (phase === 'episode') continue;
    const rgba = readRGBA(join(dir, 'seek', i + '-' + phase + '-' + target + '.png'));
    const gpu = gpuHash(rgba);
    assert.equal(gpu, byOuter.get(i).gpu_sha256, 'GPU/PNG mismatch at capture ' + i);
    assert.ok(groundWhite(rgba).fraction <= 0.01, 'white patch on ground');
    records.set(i, {rgba:sha(rgba), gpu});
    controls++;
  }
  assert.equal(controls, 32);
  checkPairs(seek.checks, records, ctx);
  assert.deepEqual(progress.checks, seek.checks, 'conflicting progress report');
  const samples = json('arm-visibility.json');
  assert.equal(samples.length,540,'sleeve report length');
  assert.ok(samples.every((row,i)=>row.f===i && row.interior>=2000 && Number.isInteger(row.dark) &&
    row.dark>=0 && row.dark<=row.interior), 'sleeve sample grid');
  const proof = json('paving-match.json');
  const pin = JSON.parse(readFileSync(new URL('./paving-anchors.json',import.meta.url),'utf8'));
  assert.equal(proof.reference_run, pin.run);
  assert.equal(proof.reference_commit, pin.commit);
  assert.equal(proof.texture, pin.texture);
  assert.equal(proof.results.length,16);
  for (const {target,forward,reverse} of prePairs) {
    assert.equal(samples[target].dark,0,'foreground sleeve');
    for (const index of [forward,reverse]) {
      const ref=pin.frames[target];
      assert.deepEqual(records.get(index),ref,'independent reference drift');
      assert.deepEqual(proof.results.find(r=>r.index===index),{target,index,...ref});
    }
  }
  const video = sha(readFileSync(join(dir, 'nz-cartoon-native.mp4')));
  assert.equal(video, receipt.render_sha256, 'MP4 differs from receipt');
  assert.deepEqual([receipt.frames, receipt.fps, receipt.decoded_unique, receipt.black_or_freeze],
    [540, 60, 540, false]);
  assert.deepEqual(receipt.size, [W, H]);
  assert.ok(Math.abs(receipt.duration - 9) < 0.002 && receipt.max_pts_error <= 1e-5);
  return {scope:contract, captures:byOuter.size, controls, exactPairs:seek.checks.length,
    sourceFingerprints:pixels.size, video, historicalCrossContext:receipt.qa_cross_context,
    referenceRun:pin.run, independentMatches:proof.results.length, sleeveFrames:samples.length,
    sleeveFramesWithDarkPixels:samples.filter(r=>r.dark>0).length,
    art:receipt.qa_artistico, publish:receipt.publicacao};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  assert.ok(process.argv[2], 'expected extracted out-serial directory');
  console.log(JSON.stringify(verify(process.argv[2])));
}
