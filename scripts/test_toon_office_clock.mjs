import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const raw=fs.readFileSync(process.env.NZ_TOON_SOURCE_ROOT+'/engine/runtime.js');
test('source pinned clock rounds only former one-frame overflow at all exact 30fps counts',async()=>{
 const target=new URL('./office-clock.mjs',import.meta.url);assert(fs.existsSync(target),'exact stage clock adapter not supplied');
 const {patchRuntime}=await import(target);
 const patched=patchRuntime(raw);const start=patched.indexOf('const FRAMES ='),end=patched.indexOf('const TOON',start);assert(start>=0&&end>start);
 const code=patched.slice(start,end)+'; FRAMES';
 let overruns=0;
 for(let n=1;n<=3600;n++){if(Math.ceil(n/30*30)!==n)overruns++;assert.equal(vm.runInNewContext(code,{DURATION:n/30,FPS:30,PIECE:{fps:30},VOICE:{duration:n/30,estimated:true}}),n)}
 assert.equal(overruns,53);
 for(const ctx of [{DURATION:64.137,FPS:30,PIECE:{fps:30},VOICE:{duration:64.137,estimated:true}},{DURATION:64,FPS:60,PIECE:{fps:60},VOICE:{duration:64,estimated:true}},{DURATION:64,FPS:30,PIECE:{fps:30},VOICE:{duration:64,estimated:false}}]) assert.throws(()=>vm.runInNewContext(code,ctx),/office/);
 assert.throws(()=>patchRuntime(Buffer.concat([raw,Buffer.from('\n')])),/pin mismatch/);
});
