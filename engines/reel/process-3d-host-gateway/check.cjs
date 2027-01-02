'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const source=fs.readFileSync(process.argv[2]),briefraw=fs.readFileSync(process.argv[3]),brief=JSON.parse(briefraw),{preset}=require('./process-neutral.cjs'),cfg=preset(brief.process);
const hash=b=>crypto.createHash('sha256').update(b).digest('hex'),sandbox={RS:{define:d=>sandbox.def=d}};
vm.runInNewContext(source.toString('utf8'),sandbox);
const state=sandbox.NZ_PROCESS.state,sequence=[];const seeks=[0,1,95,199,291,300,420,539];let dock=null,clamp=null,spin=null,maxR=0,minGap=Infinity,maxStep=0,maxArmError=0;
assert.equal(sandbox.def.scenes.length,3);assert.equal(sandbox.def.step,60);assert.equal(sandbox.def.three,true);
for(let i=0;i<540;i++){
 const q=state(i/60);assert(q.offsets.length===4&&q.offsets.every(v=>v>=0&&v<=cfg.offset+1e-9));
 const gap=q.capZ-.195;minGap=Math.min(minGap,gap);assert(gap>=-1e-9);
 maxR=Math.max(maxR,...q.offsets.map(v=>Math.hypot(v+1.14,.16,.13)),Math.hypot(q.capZ+.065,.36,.36));assert(maxR<3.05);
 let armError=Math.max(Math.abs(Math.hypot(q.arm.e[0]-q.arm.a[0],q.arm.e[1]-q.arm.a[1])-.42),Math.abs(Math.hypot(q.arm.b[0]-q.arm.e[0],q.arm.b[1]-q.arm.e[1])-.41));assert(armError<1e-8);maxArmError=Math.max(maxArmError,armError);
 if(q.offsets.every(v=>v===0)&&dock===null)dock=i;
 if(Math.abs(gap)<1e-9&&clamp===null)clamp=i;
 if(q.angle>1e-8){if(spin===null)spin=i;assert(q.offsets.every(v=>v===0)&&Math.abs(gap)<1e-9);}
 if(i){const prev=JSON.parse(sequence[i-1]);assert(q.angle>=prev.angle-1e-9&&q.offsets.every((v,j)=>v<=prev.offsets[j]+1e-9)&&q.capZ<=prev.capZ+1e-9);maxStep=Math.max(maxStep,q.angle-prev.angle,...q.offsets.map((v,j)=>prev.offsets[j]-v),prev.capZ-q.capZ);assert(maxStep<.1);}
 sequence.push(JSON.stringify(q));
}
assert(dock!==null&&clamp!==null&&spin!==null&&dock<clamp&&clamp<spin&&state(539/60).angle>10);
assert.equal(new Set(sequence).size,540);for(let f=539;f>=0;f--)assert.equal(JSON.stringify(state(f/60)),sequence[f]);
console.log(JSON.stringify({perfil:brief.process.perfil,samples:540,state_unique:540,reverse_seeks:540,dock,clamp,spin,maxR,minGap,maxStep,maxArmError,final_angle:state(539/60).angle,pixel_qa:false,state_sha256:hash(sequence.join('\n')),source_sha256:hash(source),brief_sha256:hash(briefraw),seek_states:seeks.map(f=>({f,state:JSON.parse(sequence[f])}))}));
