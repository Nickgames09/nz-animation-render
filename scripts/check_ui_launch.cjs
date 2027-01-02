const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=process.argv[2],read=f=>fs.readFileSync(path.join(root,f),'utf8'),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex');
const c={document:{readyState:'loading'},addEventListener:()=>{},Path2D:class{constructor(){return new Proxy({},{get:()=>()=>{}})}}};c.window=c;vm.createContext(c);
for(const f of ['plan.js','story-kit.js','scene.js'])vm.runInContext(read(f),c,{filename:f});
new vm.Script(read('render-scene.mjs'));const cfg=c.NZ_UI_CONFIG,at=c.nzStateAt,env=JSON.parse(read('envelope.json')),q=Array.from({length:540},(_,i)=>at(i/60));
assert.equal(c.STORY.duration,9);assert.equal(c.STORY.fps,60);assert.equal(c.STORY.beats.length,3);
const states=q.map(x=>JSON.stringify(x)),expected=cfg.sequence.split('-');let last='none',actions=[],maxPointerStep=0,dragContacts=0,sliderContacts=0,buttonContacts=0;
for(let i=0;i<540;i++){
 const v=q[i];assert.equal(JSON.stringify(at(i/60)),states[i]);assert.ok(v.x>=90&&v.x<=620&&v.y>=650&&v.y<=1150&&v.tileX>=195&&v.tileX<=500&&v.tileY>=705&&v.tileY<=825+1e-8&&v.slider>=0&&v.slider<=1);
 if(v.action!==last&&v.action!=='none')actions.push(v.action);last=v.action;
 if(v.action==='drag'){dragContacts++;assert.ok(v.isDown&&!v.dropped&&Math.abs(v.x-v.tileX)<1e-8&&Math.abs(v.y-v.tileY)<1e-8);}
 if(v.action==='adjust'){sliderContacts++;assert.ok(v.isDown&&Math.abs(v.x-(128+464*v.slider))<1e-8&&v.y===690);}
 if(v.action==='assemble'){buttonContacts++;assert.ok(v.isDown&&v.dropped&&v.adjusted&&v.x===360&&v.y===985);}
 assert.ok(!v.run||(v.dropped&&v.adjusted&&v.z>=6.08));assert.ok(!v.done||(v.run&&v.p>=1&&v.z>=8.98));assert.ok(v.run||v.p===0);
 if(i){const p=q[i-1];maxPointerStep=Math.max(maxPointerStep,Math.hypot(v.x-p.x,v.y-p.y));assert.ok(v.adjust>=p.adjust-1e-9&&v.drag>=p.drag-1e-9&&v.p>=p.p-1e-9);if(v.drag>p.drag)assert.ok(v.action==='drag'||p.action==='drag');if(v.adjust>p.adjust)assert.ok(v.action==='adjust'||p.action==='adjust');}
}
for(let i=539;i>=0;i--)assert.equal(JSON.stringify(at(i/60)),states[i]);assert.equal(new Set(states).size,540);assert.ok(maxPointerStep>0&&maxPointerStep<48&&q.at(-1).done);
assert.equal(actions.join('-'),expected.join('-'));assert.equal(q[0].tileX,cfg.reverse?500:195);assert.equal(q.at(-1).tileX,cfg.reverse?195:500);assert.equal(q[0].slider,cfg.reverse?1:0);assert.equal(q.at(-1).slider,cfg.reverse?0:1);
console.log(JSON.stringify({samples:540,state_unique:540,reverse_seeks:540,state_sha256:crypto.createHash('sha256').update(states.join('\n')).digest('hex'),historical_physics:5,geometry:true,pixel_qa:false,maxPointerStep,sequence:cfg.sequence,reverse:cfg.reverse,dragContacts,sliderContacts,buttonContacts,plan_sha256:sha('plan.js'),source_sha256:sha('scene.js'),brief_sha256:sha('brief.json'),renderer_sha256:sha('render.mjs'),origin_sha256:env.origem_sha256}));
