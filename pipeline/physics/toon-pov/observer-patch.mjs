// Opt-in physics observation patch for the exact MIT upstream person draw; no pose or drawing changes.
// Input must be the audited pinned original, not arbitrary external source.
import {createHash} from 'node:crypto';
import fs from 'node:fs';import path from 'node:path';
export const TOON_PIN='2cd881e91c67aa8e9ecacf529e33a2cb36778ba9';
export const CHAR_SHA256='96b2403850538911ee99967447eedcc97235aec5e4167d13e9208a3b3f5113ac',CORE_SHA256='17fb022138c5fba33623cb50af982380c7ba9902bbc0bc3e1246622c948280be';
const hash=b=>createHash('sha256').update(b).digest('hex');
function once(s,anchor,replacement){if(s.split(anchor).length!==2)throw Error('upstream observation anchor mismatch');return s.replace(anchor,replacement)}
const affine='m => [m.a,m.b,m.c,m.d,m.e,m.f]';
export function patchChar(raw){if(hash(raw)!==CHAR_SHA256)throw Error('upstream char.js pin mismatch');let s=raw.toString('utf8');
 s=once(s,`if (A.hidden || A.alpha <= 0) return;
    const F = A.frame(t);
    ctx.save();`,`if (A.hidden || A.alpha <= 0) return;
    const F = A.frame(t);
    const __audit = typeof A.physicsObserver === 'function' && part === 'all';
    const __cam = __audit ? (${affine})(ctx.getTransform()) : null;
    ctx.save();`);
 s=once(s,`F.far = zoomOf(ctx) * 32 * F.B.headS < 46;
    drawPerson(ctx, A, F, t, part);
    ctx.restore();`,`F.far = zoomOf(ctx) * 32 * F.B.headS < 46;
    if (__audit) F.physicsObservation = {t, camera:__cam, actorMatrix:(${affine})(ctx.getTransform()), rootLocal:[0,0], scale:A.scale, mirror:F.mirror, expectedArms:{}, arms:null, legs:null, grips:null, propPlacement:null, turn:F.ta, walk:F.walk};
    drawPerson(ctx, A, F, t, part);
    if (__audit) A.physicsObserver(F.physicsObservation);
    ctx.restore();`);
 s=once(s,`return { s, S: S0, E, W, ha, fore, r: [r0, r1, r2] };`,`if (F.physicsObservation) F.physicsObservation.expectedArms[pre] = {upper:a,lower:b,fore,short:g('short')};
  return { s, S: S0, E, W, ha, fore, r: [r0, r1, r2] };`);
 s=once(s,`const placed = F.held.map((it) => itemPlace(F, it, hands, t)).filter(Boolean);
  const farSide`,`const placed = F.held.map((it) => itemPlace(F, it, hands, t)).filter(Boolean);
  if (F.physicsObservation) {
    F.physicsObservation.arms = Object.fromEntries(['L','R'].map(sd => [sd,{shoulder:arms[sd].S,elbow:arms[sd].E,wrist:arms[sd].W,radii:arms[sd].r}]));
    F.physicsObservation.grips = placed.flatMap(p => p.sides.map(sd => ({side:sd,point:gripOf(hands[sd],p.it.grip),type:p.it.grip,active:true})));
    F.physicsObservation.propPlacement = placed.map(p => ({sides:p.sides,anchor:p.it.anchor,anchors:p.it.anchors,grip:p.it.grip}));
    F.physicsObservation.torsoBounds = [torso.x0,torso.y0,torso.x1,torso.y1];
  }
  const farSide`);
 s=once(s,`const pelvis = rrect(-B.hw * (c * 0.92 + 0.08), B.hipY - 3 * hs, B.hw * 2 * (c * 0.92 + 0.08), 14 * hs, 6 * hs);`,`if (F.physicsObservation) F.physicsObservation.legs = legs.map(l => ({side:l.s < 0?'L':'R',hip:l.j.hip,knee:l.j.knee,ankle:l.j.ank,sole:[l.j.ank[0],l.j.ank[1]+7*hs]}));
  const pelvis = rrect(-B.hw * (c * 0.92 + 0.08), B.hipY - 3 * hs, B.hw * 2 * (c * 0.92 + 0.08), 14 * hs, 6 * hs);`);
 return s;
}
export function prepareObservedKit(sourceDir,outDir){
 const char=fs.readFileSync(path.join(sourceDir,'char.js')),core=fs.readFileSync(path.join(sourceDir,'core.js'));if(hash(core)!==CORE_SHA256)throw Error('upstream core.js pin mismatch');const patched=patchChar(char);
 fs.mkdirSync(outDir,{recursive:true});fs.writeFileSync(path.join(outDir,'package.json'),'{"type":"module"}\n');fs.writeFileSync(path.join(outDir,'core.js'),core);fs.writeFileSync(path.join(outDir,'char.js'),patched);
 return {pin:TOON_PIN,char_source_sha256:CHAR_SHA256,core_source_sha256:CORE_SHA256,patched_sha256:hash(patched),observer_opt_in:true}
}
