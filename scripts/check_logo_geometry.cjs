'use strict';
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict'), {createHash}=require('node:crypto');
const d=process.argv[2], read=f=>fs.readFileSync(path.join(d,f)), hash=b=>createHash('sha256').update(b).digest('hex');
const c={document:{readyState:'loading'},addEventListener:()=>{},Path2D:class{constructor(){return new Proxy({},{get:()=>()=>{}})}}};
c.window=c;vm.createContext(c);for(const f of ['plan.js','story-kit.js','scene.js'])vm.runInContext(read(f).toString(),c,{filename:f,timeout:5000});
const at=c.nzStateAt, states=Array.from({length:540},(_,i)=>at(i/60)), len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]), clamp=x=>Math.max(0,Math.min(1,x));
function edgeDist(a,b){const dx=b[0]-a[0],dy=b[1]-a[1],u=clamp(-(a[0]*dx+a[1]*dy)/(dx*dx+dy*dy));return Math.hypot(a[0]+u*dx,a[1]+u*dy)}
assert.equal(c.STORY.duration,9);assert.equal(c.STORY.fps,60);assert.equal(c.STORY.beats.length,3);assert.equal(typeof c.nzPhysicalAt,'function');
const hashes=states.map(s=>hash(JSON.stringify(s)));assert.equal(new Set(hashes).size,540);
for(const s of states){assert.ok(Number.isFinite(s.hubAngle)&&Number.isFinite(s.coreAngle));assert.equal(s.pieces.length,4);
 for(const p of s.pieces)for(let j=0;j<5;j++){
   const a=p.pts[j],b=p.pts[(j+1)%5],old=states[0].pieces[p.j].pts;
   assert.ok(Math.abs(len(a,b)-len(old[j],old[(j+1)%5]))<1e-8);
   assert.ok(a[0]>40&&a[0]<680&&a[1]>200&&a[1]<870);
   assert.ok(p.local[j][0]*p.sx>=32-1e-8&&p.local[j][1]*p.sy>=32-1e-8);
   assert.ok(edgeDist(p.local[j],p.local[(j+1)%5])>45.24);
 }}
for(let f=539;f>=0;f--){const s=states[f];assert.equal(JSON.stringify(s),JSON.stringify(at(f/60)));if(f)for(const p of s.pieces)assert.ok(p.offset<=states[f-1].pieces[p.j].offset+1e-8)}
assert.ok(at(6.81).pieces.every(x=>x.offset===0));assert.ok(Math.abs(states.at(-1).hubAngle-Math.PI)<.001);
let lag=[];for(let f=30;f<540;f++){let sum=0;for(let j=0;j<4;j++)for(let k=0;k<5;k++)sum+=len(states[f].pieces[j].pts[k],states[f-30].pieces[j].pts[k]);lag.push({t:f/60,mean:sum/20})}
assert.ok(lag.every(x=>x.mean>17));for(const [a,b,m] of [[0,.85,17],[6.883,7.483,44],[8.383,9,37]])assert.ok(lag.filter(x=>x.t>=a&&x.t<=b).every(x=>x.mean>m));
console.log(JSON.stringify({samples:540,state_unique:new Set(hashes).size,reverse_seeks:540,lag_mean_min:Math.min(...lag.map(x=>x.mean)),lag_windows:[[0,.85],[6.883,7.483],[8.383,9]].map(([a,b])=>Math.min(...lag.filter(x=>x.t>=a&&x.t<=b).map(x=>x.mean))),source_sha256:hash(read('scene.js')),brief_sha256:hash(read('brief.json')),pixel_qa:false}));
