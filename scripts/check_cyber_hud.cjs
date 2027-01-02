const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=process.argv[2],read=f=>fs.readFileSync(path.join(root,f),'utf8'),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex');
const c={};vm.createContext(c);vm.runInContext(read('plan.js'),c);const p=c.NZ_CYBER_PLAN,env=JSON.parse(read('envelope.json')),preset=env.peca.preset;
new vm.Script(read('render-scene.mjs'));const states=[];let maxAngleStep=0;
for(let f=0;f<540;f++){const q=p.at(f/60);states.push(JSON.stringify(q));if(f){const prev=JSON.parse(states[f-1]);for(let i=0;i<6;i++)maxAngleStep=Math.max(maxAngleStep,Math.abs(q.panels[i].angle-prev.panels[i].angle));}}
for(let f=539;f>=0;f--)assert.equal(JSON.stringify(p.at(f/60)),states[f]);assert.equal(new Set(states).size,540);assert.ok(maxAngleStep>0&&maxAngleStep<.04);
const activeAtHalf=p.at(.5).panels.filter(x=>x.open>0).map(x=>x.id),settleEarly=p.at(6.6).panels.filter(x=>x.settle>0).map(x=>x.id);
if(preset==='onda'){assert.equal(JSON.stringify(activeAtHalf),'[0,1]');assert.equal(JSON.stringify(settleEarly),'[4,5]');assert.ok(p.at(5).coreYaw>0);}
else{assert.equal(preset,'trios');assert.equal(JSON.stringify(activeAtHalf),'[0,2,4]');assert.equal(JSON.stringify(settleEarly),'[1,3,5]');assert.ok(p.at(5).coreYaw<0);}
console.log(JSON.stringify({samples:540,state_unique:540,reverse_seeks:540,state_sha256:crypto.createHash('sha256').update(states.join('\n')).digest('hex'),historical_physics:7,geometry:true,pixel_qa:false,maxAngleStep,activeAtHalf,settleEarly,plan_sha256:sha('plan.js'),source_sha256:sha('scene.js'),brief_sha256:sha('brief.json'),renderer_sha256:sha('render.mjs'),origin_sha256:env.origem_sha256}));
