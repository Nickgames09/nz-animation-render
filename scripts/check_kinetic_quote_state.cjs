const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const folder=process.argv[2],src=fs.readFileSync(path.join(folder,'scene.js'),'utf8'),brief=JSON.parse(fs.readFileSync(path.join(folder,'brief.json'),'utf8'));
const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n)),ctx={RS:{clamp,define(){},E:{}},NZ_QUOTE_TEST:true};
new vm.Script(fs.readFileSync(path.join(folder,'assembled.js'),'utf8'));vm.createContext(ctx);vm.runInContext(src,ctx);
const {parts,pose}=ctx.NZ_QUOTE_TEST;assert.equal(JSON.stringify(parts),JSON.stringify(brief.parts));let prev,maxStep=0,maxRotationStep=0;
const states=[];
for(let i=0;i<576;i++){
 const p=pose(i/60),j=Math.floor(i/96),u=(i%96)/95,w=parts[j];
 assert.equal(p.i,j);assert.ok(Math.abs(p.u-u)<1e-12&&Math.abs(p.fill-u)<1e-12);
 assert.ok(p.xa-w[2]/2>10&&p.xa+w[2]/2<710&&p.xb-w[3]/2-12>0&&p.xb+w[3]/2+12<720&&p.ya>=375&&p.yb<=775&&p.ya<p.yb-250);
 if(prev&&prev.i===p.i){assert.ok(p.fill>=prev.fill);maxStep=Math.max(maxStep,Math.hypot(p.xa-prev.xa,p.ya-prev.ya),Math.hypot(p.xb-prev.xb,p.yb-prev.yb));maxRotationStep=Math.max(maxRotationStep,Math.abs(p.rot-prev.rot));}
 prev=p;states.push(JSON.stringify(p));
}
assert.ok(maxStep>0&&maxStep<3&&maxRotationStep<.004);
for(let i=575;i>=0;i--)assert.equal(JSON.stringify(pose(i/60)),states[i]);
const sha=f=>require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(folder,f))).digest('hex');
const origin=JSON.parse(fs.readFileSync(path.join(folder,'envelope.json'))).origem_sha256;
assert.equal(new Set(states).size,576);
console.log(JSON.stringify({samples:576,state_unique:576,reverse_seeks:576,reverseSeeking:true,maxStep,maxRotationStep,geometry:true,pixel_qa:false,source_sha256:sha('scene.js'),brief_sha256:sha('brief.json'),renderer_sha256:sha('render.mjs'),origin_sha256:origin}));
