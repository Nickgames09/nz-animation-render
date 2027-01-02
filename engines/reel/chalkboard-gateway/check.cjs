'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto'),{state}=require('./chalkboard.cjs');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const source=fs.readFileSync(process.argv[2]),briefraw=fs.readFileSync(process.argv[3]),brief=JSON.parse(briefraw),p=brief.chalkboard;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const box={RS:{story:brief,clamp,seg:(t,a,b)=>clamp((t-a)/(b-a)),define:d=>{box.def=d}}};
vm.runInNewContext(source.toString('utf8'),box);
assert.equal(box.def.scenes.length,6);
const seq=[],seeks=new Set(Array.from({length:10},(_,i)=>Math.round(539*i/9)));let minInkStep=Infinity,maxCam=0,maxZ=0;
for(let f=0;f<540;f++){
 const s=box.nzChalkboardState(f/60),model=state(p,f);
 assert.equal(JSON.stringify(s),JSON.stringify(model));seq.push(JSON.stringify(s));maxZ=Math.max(maxZ,s.camera.z);
 if(f){const old=JSON.parse(seq[f-1]),d=s.ink-old.ink,cam=Math.hypot(s.camera.x-old.camera.x,s.camera.y-old.camera.y);assert(d>0&&cam<2);minInkStep=Math.min(minInkStep,d);maxCam=Math.max(maxCam,cam);}
 assert(s.camera.z<1.13&&s.bounds[0]>=0&&s.bounds[1]<=720&&s.bounds[2]>=0&&s.bounds[3]<=1280);
}
assert.equal(new Set(seq).size,540);
for(let f=539;f>=0;f--)assert.equal(JSON.stringify(box.nzChalkboardState(f/60)),seq[f]);
console.log(JSON.stringify({esquema:p.esquema,samples:540,state_unique:540,reverse_seeks:540,physical_samples:539,minInkStep,maxCam,maxZ,pixel_qa:false,state_sha256:hash(seq.join('\n')),source_sha256:hash(source),brief_sha256:hash(briefraw),seek_states:[...seeks].map(f=>({f,state:JSON.parse(seq[f])}))}));
