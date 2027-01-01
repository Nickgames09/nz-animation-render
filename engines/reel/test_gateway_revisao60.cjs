const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path');
const story=fs.readFileSync(process.argv[2],'utf8');let def;
const beat={id:1,global_frame_start:0,frames:194,shot_start_frame:0,shot_frames:194};
const ctx={RS:{story:{beats:[beat]},define:x=>def=x,cues:()=>[]},sheet(){},cut:p=>p,hill(){},cloud(){}};
vm.createContext(ctx);vm.runInContext(story,ctx);
assert.equal(def.step,60);assert.equal(def.scenes.length,1);
const {state,clockFor}=ctx.NZ_LUA_EP;const frames=[];
for(let i=0;i<388;i++){const f=clockFor(beat,i/60);assert.equal(f,i/2);const s=state(f);assert.equal(s.frame,i/2);assert.equal(s.plan,1);frames.push(s);}
assert.equal(new Set(frames.map(s=>s.frame)).size,388);
assert.equal(frames[0].p,0);assert.equal(frames[387].p,1);
assert.ok(frames[387].home.cam>1.12);assert.ok(frames.some(s=>s.home.lean>.2));
for(const i of [387,1,0,194,193,2,386])assert.deepEqual(state(i/2),frames[i]);
assert.throws(()=>state(194));assert.throws(()=>state(.25));
console.log('388 source poses at i/2; camera and tilt vary; global timestamps stable under seeks');
