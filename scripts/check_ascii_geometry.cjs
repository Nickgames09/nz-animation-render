const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=process.argv[2],read=f=>fs.readFileSync(path.join(root,f)),sha=f=>crypto.createHash('sha256').update(read(f)).digest('hex');
const c={document:{readyState:'loading'},addEventListener:()=>{},Path2D:class{constructor(){return new Proxy({},{get:()=>()=>{}})}}};c.window=c;vm.createContext(c);
for(const f of ['plan.js','story-kit.js','scene.js'])vm.runInContext(read(f).toString(),c,{filename:f,timeout:1500});
const at=c.nzStateAt,s=Array.from({length:540},(_,i)=>at(i/60)),j=JSON.stringify;assert.equal(c.STORY.duration,9);assert.equal(c.STORY.fps,60);assert.equal(c.STORY.beats.length,3);
let min=Infinity;for(let i=539;i>=0;i--){const q=s[i],tx=-100-18*q.flap,ty=-70+132*q.flap;assert.equal(j(q),j(at(i/60)));assert.ok(q.x+Math.min(-151,tx-35)>8&&q.x+123<690);const y=q.y+Math.min(-61,ty-30);min=Math.min(min,y-140);assert.ok(y>160&&q.footY<=760+1e-8&&q.y+Math.max(52,ty+22)<=760);if(i)assert.ok(q.x>=s[i-1].x-1e-8);}
const a=at(8.85),z=s.at(-1);assert.equal(a.footY,760);assert.equal(z.footY,760);assert.equal(a.x,z.x);assert.equal(a.y,z.y);assert.ok(Math.abs(a.flap-z.flap)>.5);assert.ok(at(7.8).footY<760);
console.log(j({samples:540,state_unique:new Set(s.map(j)).size,reverse_seeks:540,minimum_hud_gap:min,source_sha256:sha('scene.js'),brief_sha256:sha('brief.json'),seek_states:[0,60,120,180,240,299,359,419,479,539].map(f=>({f,state:s[f]})),pixel_qa:false}));
