const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const d=process.argv[2],T=require(path.join(d,'timeline.js')),states=[],motion=[],read=f=>JSON.parse(fs.readFileSync(path.join(d,f),'utf8')),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(d,f))).digest('hex');
for(let i=0;i<540;i++){const s=T.stateAt(i/60);states.push(JSON.stringify(s));motion.push(T.traceFrame(i/60,s));if(i){const p=JSON.parse(states[i-1]);for(let j=0;j<10;j++)assert.ok(s.buildRow[j]>=p.buildRow[j]-1e-9);for(let j=0;j<5;j++)assert.ok(s.buildCross[j]>=p.buildCross[j]-1e-9);}}
for(let i=539;i>=0;i--)assert.equal(JSON.stringify(T.stateAt(i/60)),states[i]);assert.equal(new Set(states).size,540);
// The added world fixtures are physically anchored to the known facades. Check every frame and the exact measured hold windows.
for(let f=0;f<540;f++){
 const st=JSON.parse(states[f]),prev=f?JSON.parse(states[f-1]):null;
 for(const h of st.shutters){
  assert.ok(h.lift>=0&&h.lift<=h.h+1e-9&&h.z>=0&&h.y<-1.65&&h.y>-1.9&&h.w>0&&h.h>0);
  const bounds=h.id===1?[-4.18,-1.66,2.40]:h.id===2?[2.24,4.17,1.89]:[-.70,1.44,3.12];
  assert.ok(h.x>=bounds[0]&&h.x+h.w<=bounds[1]+1e-9&&h.z+h.h+.13<=bounds[2]);
  if(prev){const b=prev.shutters[h.id];assert.equal(h.x,b.x);assert.equal(h.y,b.y);assert.equal(h.z,b.z);assert.equal(h.w,b.w);assert.equal(h.h,b.h);assert.ok(h.lift>=b.lift-1e-9&&(h.lift-b.lift)*60<=3.1);}
  // Native draw trace binds exact shutter progress and geometry to the same state.
  assert.equal(JSON.stringify(motion[f].construction.shutters[h.id]),JSON.stringify(h));
 }
}
const profile=read('brief.json').preset;
if(profile==='caminho'){
 const w=[62,106,226,258,379,423,509,539].map(f=>JSON.parse(states[f]));
 assert.ok(w[1].buildRow.reduce((v,a,i)=>v+a-w[0].buildRow[i],0)>2);
 assert.ok(Math.abs(w[2].truck-w[3].truck)>.25&&w[3].shutters[0].lift-w[2].shutters[0].lift>.65);
 assert.ok(w[5].shutters[1].lift-w[4].shutters[1].lift>.85&&w[5].shutters[2].lift-w[4].shutters[2].lift>.70);
 assert.ok(w[7].shutters[3].lift-w[6].shutters[3].lift>.75);
}
const cfg=read('brief.json'),firstRow=T.stateAt(.65).buildRow.map((v,i)=>v>0?i:-1).filter(i=>i>=0),firstCross=T.stateAt(.65).buildCross.map((v,i)=>v>0?i:-1).filter(i=>i>=0);
if(cfg.preset==='caminho'){assert.ok(firstRow.length>firstCross.length);assert.equal(firstCross.length,0)}else{assert.ok(firstCross.length>firstRow.length);}
assert.ok(T.stateAt(8.98).buildRow.every(x=>x===1)&&T.stateAt(8.98).buildCross.every(x=>x===1));
fs.writeFileSync(process.argv[3],JSON.stringify(motion,null,2));
console.log(JSON.stringify({samples:540,state_unique:540,reverse_seeks:540,state_sha256:crypto.createHash('sha256').update(states.join('\n')).digest('hex'),geometry:true,pixel_qa:false,firstRow,firstCross,plan_sha256:sha('timeline.js'),source_sha256:sha('scene.js'),brief_sha256:sha('brief.json'),renderer_sha256:sha('render.mjs'),origin_sha256:read('envelope.json').origem_sha256}));
