const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path'),{createHash}=require('node:crypto');
const dir=__dirname,{measure}=require('./measure.cjs');
const ctx={RS:{story:{calibration:{profile:'curso-curto'}},define(x){this.def=x;}}};vm.createContext(ctx);
const t=fs.readFileSync(path.join(dir,'timeline.cjs'),'utf8').replace('module.exports={state,SCALE,FLOOR};','return {state,SCALE,FLOOR};'),scene=fs.readFileSync(path.join(dir,'scene.js'),'utf8').replace('// NATIVE_TOOL_HELPERS',fs.readFileSync(path.join(dir,'helpers.js'),'utf8'));
vm.runInContext('const NZTool=(()=>{'+t+'})();(()=>{'+scene+'})();',ctx);
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),out=[];
for(const profile of ['curso-curto','curso-longo']){
 ctx.RS.story.calibration.profile=profile;const rows=[];
 for(let i=0;i<540;i++)rows.push(ctx.NZ_TOOL.qa(i/60));
 const hs=rows.map(r=>hash(r.q));assert.equal(new Set(hs).size,540);
 for(let i=539;i>=0;i--)assert.equal(hash(ctx.NZ_TOOL.qa(i/60).q),hs[i]);
 out.push({profile,unique:540,reverse:540,trajectory_sha256:hash(rows.map(r=>[r.q.object,r.q.right.end,r.q.rootX,r.q.rootY])),state_sha256:hash(hs),...measure(rows)});
}
assert.equal(new Set(out.map(q=>q.trajectory_sha256)).size,2);console.log(JSON.stringify(out));
