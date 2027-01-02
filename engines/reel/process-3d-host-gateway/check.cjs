'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const source=fs.readFileSync(process.argv[2]),briefraw=fs.readFileSync(process.argv[3]),brief=JSON.parse(briefraw),{preset}=require('./process-neutral.cjs'),cfg=preset(brief.process);
const hash=b=>crypto.createHash('sha256').update(b).digest('hex'),sandbox={RS:{define:d=>sandbox.def=d}};
vm.runInNewContext(source.toString('utf8'),sandbox);
const state=sandbox.NZ_PROCESS.state,sequence=[];
function radius(q){const pts=[];const add=(cx,cy,cz,w,h,d,a=0)=>{for(const x of [-w/2,w/2])for(const y of [-h/2,h/2])for(const z of [-d/2,d/2]){const u=cx+x*Math.cos(a)-y*Math.sin(a),v=cy+x*Math.sin(a)+y*Math.cos(a);pts.push([u*Math.cos(q.angle)-v*Math.sin(q.angle),u*Math.sin(q.angle)+v*Math.cos(q.angle),cz+z]);}};add(0,0,0,1,1,.26);for(let i=0;i<4;i++){const a=i*Math.PI/2,c=.82+q.offsets[i];add(c*Math.cos(a),c*Math.sin(a),0,.64,.62,.26,a);}add(q.capX,q.capY,q.capZ,.98,.98,.13);add(q.capX,q.capY,q.capZ+.075,.46,.06,.02);const b=[0,1,2].map(j=>Math.max(...pts.map(p=>Math.abs(p[j]))));return Math.hypot(...b);}
const seeks=[0,1,95,199,291,300,420,539];let dock=null,clamp=null,spin=null,maxR=0,minGap=Infinity,maxStep=0,maxArmError=0,minAlignmentClearance=Infinity;
assert.equal(sandbox.def.scenes.length,3);assert.equal(sandbox.def.step,60);assert.equal(sandbox.def.three,true);
for(let i=0;i<540;i++){
 const q=state(i/60);assert(q.offsets.length===4&&q.offsets.every(v=>v>=0&&v<=cfg.offset+1e-9));
 const gap=q.capZ-.195;minGap=Math.min(minGap,gap);assert(gap>=-1e-9);
 maxR=Math.max(maxR,radius(q));assert(maxR<3.05);const lat=Math.hypot(q.capX,q.capY);if(lat>1e-9){assert(gap>=.20);minAlignmentClearance=Math.min(minAlignmentClearance,gap);}if(gap<=.05)assert(lat<1e-9);
 let armError=Math.max(Math.abs(Math.hypot(q.arm.e[0]-q.arm.a[0],q.arm.e[1]-q.arm.a[1])-.42),Math.abs(Math.hypot(q.arm.b[0]-q.arm.e[0],q.arm.b[1]-q.arm.e[1])-.41));assert(armError<1e-8);maxArmError=Math.max(maxArmError,armError);
 if(q.offsets.every(v=>v===0)&&dock===null)dock=i;
 if(Math.abs(gap)<1e-9&&clamp===null)clamp=i;
 if(q.angle>1e-8){if(spin===null)spin=i;assert(q.offsets.every(v=>v===0)&&Math.abs(gap)<1e-9&&lat<1e-9);}
 if(i){const prev=JSON.parse(sequence[i-1]);assert(q.angle>=prev.angle-1e-9&&q.offsets.every((v,j)=>v<=prev.offsets[j]+1e-9)&&q.capZ<=prev.capZ+1e-9);maxStep=Math.max(maxStep,q.angle-prev.angle,...q.offsets.map((v,j)=>prev.offsets[j]-v),prev.capZ-q.capZ,Math.hypot(q.capX-prev.capX,q.capY-prev.capY));assert(Math.abs(q.capX)<=Math.abs(prev.capX)+1e-9&&Math.abs(q.capY)<=Math.abs(prev.capY)+1e-9&&maxStep<.1);}
 sequence.push(JSON.stringify(q));
}
assert(dock!==null&&clamp!==null&&spin!==null&&dock<clamp&&clamp<spin&&state(539/60).angle>10);
assert.equal(new Set(sequence).size,540);for(let f=539;f>=0;f--)assert.equal(JSON.stringify(state(f/60)),sequence[f]);
console.log(JSON.stringify({perfil:brief.process.perfil,samples:540,state_unique:540,reverse_seeks:540,dock,clamp,spin,maxR,minGap,maxStep,maxArmError,minAlignmentClearance,final_angle:state(539/60).angle,pixel_qa:false,state_sha256:hash(sequence.join('\n')),source_sha256:hash(source),brief_sha256:hash(briefraw),seek_states:seeks.map(f=>({f,state:JSON.parse(sequence[f])}))}));
