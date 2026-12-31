const test=require('node:test'),assert=require('node:assert/strict'),{fixture}=require('./generic-fixture.cjs'),{evaluate,select,V}=require('./panel-ik.cjs');
const f=fixture([-.6,3.7,.85],0);
test('native fixed pole reproducibly fails housing gate while fingertip and lengths stay valid',()=>{
 const original=evaluate(f.states,f.apply,0);assert.equal(original.states,150);assert.equal(original.pass,false);assert(original.maxPen>.015);assert(original.maxTip<.065);assert(original.maxContact<.025);assert(original.maxBone<1e-6);assert(original.violations.length>0);
});
test('global constant swivel preserves contact/length, all 150 frames and continuous joints',()=>{
 const original=evaluate(f.states,f.apply,0),chosen=select(f.states,f.apply),repeat=select(f.states,f.apply);assert(chosen.pass);assert.equal(chosen.maxPen,0);assert.equal(chosen.violations.length,0);assert(chosen.maxTip<.065);assert(chosen.maxContact<.025);assert(chosen.maxBone<1e-6);assert(chosen.continuity);assert.deepEqual(repeat,chosen);
 const omit=({out,...x})=>x;console.log(JSON.stringify({original:omit(original),candidate:omit(chosen)}));
});
test('unsatisfiable target fails closed rather than weakening collision or contact',()=>{const impossible=f.states.map(s=>({...s,target:V(10,10,10)}));assert.throws(()=>select(impossible,f.apply),/no globally collision-free/);});
test('plan adapter measures genuine rest→active→rest seam and refuses abrupt pose changes',()=>{
 const {solve,makePlanAdapter}=require('./panel-ik.cjs'),F=fixture([-.6,3.7,.85],0),restTarget=V(-.20,2.93,.84);
 // Neutral prior pose from native solver only to configure synthetic fixture; not a reconstruction of any episode.
 const init=solve({arm:F.arm,elbow:F.elbow,panel:F.panel,target:restTarget,theta:-Math.PI/9});
 const qa=F.arm.quaternion.clone(),qe=F.elbow.quaternion.clone();
 const states=Array.from({length:150},(_,f)=>{let u=f/149;const reach=u<.12?0:u<.42?((u-.12)/.30)**2*(3-2*(u-.12)/.30):u<.6?1:u<.9?1-((u-.6)/.30)**2*(3-2*(u-.6)/.30):0;return {f,reach,desired:V(0,3.38,.38),contact:reach===1}});
 const apply=makePlanAdapter({arm:F.arm,elbow:F.elbow,panel:F.panel,resetNativePose(){F.arm.quaternion.copy(qa);F.elbow.quaternion.copy(qe)}});
 const result=select(states,apply);assert(result.pass);assert(result.continuity);assert.equal(result.states,150);assert.equal(result.maxPen,0);assert.equal(result.violations.length,0);
 // A consciously opposite swivel is a seam-negative case, retaining point contact but jumping at engagement.
 const bad=evaluate(states,apply,Math.PI*0.9);assert(!bad.pass);assert(!bad.continuity);
 const {out,...metrics}=result;console.log(JSON.stringify({seam_test:{...metrics,negative_continuity:bad.continuity,rest_frames:states.filter(s=>s.reach===0).length,contact_frames:states.filter(s=>s.contact).length}}));
});

test('missing or nonconsecutive native states fail closed',()=>{assert.throws(()=>select([],f.apply,150),/missing or nonconsecutive/);assert.throws(()=>select(f.states.slice(1),f.apply,150),/missing or nonconsecutive/);const gap=f.states.slice();gap[20]={...gap[20],f:22};assert.throws(()=>select(gap,f.apply,150),/missing or nonconsecutive/);});
