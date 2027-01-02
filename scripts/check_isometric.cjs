const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const d=process.argv[2],T=require(path.join(d,'timeline.js')),states=[],motion=[],read=f=>JSON.parse(fs.readFileSync(path.join(d,f),'utf8')),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(d,f))).digest('hex');
for(let i=0;i<540;i++){const s=T.stateAt(i/60);states.push(JSON.stringify(s));motion.push(T.traceFrame(i/60,s));if(i){const p=JSON.parse(states[i-1]);for(let j=0;j<10;j++)assert.ok(s.buildRow[j]>=p.buildRow[j]-1e-9);for(let j=0;j<5;j++)assert.ok(s.buildCross[j]>=p.buildCross[j]-1e-9);}}
for(let i=539;i>=0;i--)assert.equal(JSON.stringify(T.stateAt(i/60)),states[i]);assert.equal(new Set(states).size,540);
const cfg=read('brief.json'),firstRow=T.stateAt(.65).buildRow.map((v,i)=>v>0?i:-1).filter(i=>i>=0),firstCross=T.stateAt(.65).buildCross.map((v,i)=>v>0?i:-1).filter(i=>i>=0);
if(cfg.preset==='caminho'){assert.ok(firstRow.length>firstCross.length);assert.equal(firstCross.length,0)}else{assert.ok(firstCross.length>firstRow.length);}
assert.ok(T.stateAt(8.98).buildRow.every(x=>x===1)&&T.stateAt(8.98).buildCross.every(x=>x===1));
fs.writeFileSync(process.argv[3],JSON.stringify(motion,null,2));
console.log(JSON.stringify({samples:540,state_unique:540,reverse_seeks:540,state_sha256:crypto.createHash('sha256').update(states.join('\n')).digest('hex'),geometry:true,pixel_qa:false,firstRow,firstCross,plan_sha256:sha('timeline.js'),source_sha256:sha('scene.js'),brief_sha256:sha('brief.json'),renderer_sha256:sha('render.mjs'),origin_sha256:read('envelope.json').origem_sha256}));
