/* Independent VM test of actual compiled native-scene state. No browser, pixels or audio. */
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const input=JSON.parse(fs.readFileSync(0,'utf8')),D=input.brief.data;
const RS={story:input.brief,define:d=>RS.def=d},ctx={RS,Math};ctx.globalThis=ctx;ctx.window=ctx;vm.createContext(ctx);vm.runInContext(input.source,ctx);
const api=ctx.NZ_PAPER_MULTISHOT;assert.equal(RS.def.scenes.length,D.shots.length);assert.equal(RS.def.step,30);assert.equal(RS.def.transition,'cut');assert.equal(RS.cues().length,0);
const fields=s=>s.actors.map(a=>[a.x,a.y,a.rotation_deg,a.fold*100]);let maxErr=0,unique=new Set(),rows=[],native=[];
for(let i=0;i<D.total_frames*2;i++){const f=i/2,s=api.state(f),q=fields(s),ex=input.expected[i];assert.equal(s.plan,ex.plan);for(let a=0;a<2;a++)for(let k=0;k<4;k++)maxErr=Math.max(maxErr,Math.abs(q[a][k]-ex.poses[a][k]));if(i%2===0){unique.add(JSON.stringify(q.map(v=>v.map(x=>Math.round(x*1e6)/1e6))));assert.ok(Math.abs(api.clock(f/30)-f)<1e-8);native.push(JSON.stringify(s,(_,v)=>typeof v==='number'?Math.round(v*1e6)/1e6:v));}rows.push(JSON.stringify(s));}
assert.ok(maxErr<1e-8);assert.equal(unique.size,D.total_frames);for(let i=D.total_frames*2-1;i>=0;i--)assert.equal(JSON.stringify(api.state(i/2)),rows[i]);
assert.throws(()=>api.state(D.total_frames));assert.throws(()=>api.state(NaN));
console.log(JSON.stringify({samples:D.total_frames*2,reverse:D.total_frames*2,analytic_pose_unique:unique.size,max_error:maxErr,scenes:RS.def.scenes.length,native_state_sha256:createHash('sha256').update(native.join('\n')).digest('hex'),pixel_qa:false}));
