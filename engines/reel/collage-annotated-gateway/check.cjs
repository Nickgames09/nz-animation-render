'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const {preset}=require('./collider.cjs'),source=fs.readFileSync(process.argv[2]),briefraw=fs.readFileSync(process.argv[3]),brief=JSON.parse(briefraw),cfg=preset(brief.collage),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const box={RS:{story:brief,define:d=>box.def=d}};
vm.runInNewContext(source.toString('utf8'),box);
assert.equal(box.def.scenes.length,6);
const seq=[],seeks=new Set(Array.from({length:10},(_,i)=>Math.round(575*i/9)));let minStep=Infinity,maxStep=0,minSeparation=Infinity,minDetectorMargin=Infinity,contacts=0;
for(let f=0;f<576;f++){
 const p=box.nzCollageState(f/60),t=f/60;
 assert(Math.abs(p.speed-(cfg.V0+cfg.ACC*t))<1e-9&&p.speed>0&&Math.abs(p.rot-(p.s-p.S0)/p.R)<1e-9);
 assert(p.center[0]-135>=0&&p.center[0]+135<=720);
 const b=p.detector;assert(b[0]>=7&&b[1]>=49&&b[2]<=713&&b[3]<=1273);
 for(const w of p.wheels){
  const [cx,cy]=w.c,[x,y]=w.contact;assert(Math.abs(Math.hypot(cx-x,cy-y)-p.R)<1e-8);
  assert(Math.abs((cx-x)*p.ux+(cy-y)*p.uy)<1e-8);assert(Math.abs((x-p.start[0])*p.uy-(y-p.start[1])*p.ux)<1e-8);
  assert(w.s>=0&&w.s<=p.len);contacts++;
  const margin=Math.min(cx-p.R-b[0],cy-p.R-b[1],b[2]-cx-p.R,b[3]-cy-p.R);
  assert(margin>=9);minDetectorMargin=Math.min(minDetectorMargin,margin);
 }
 const sep=Math.hypot(p.wheels[0].c[0]-p.wheels[1].c[0],p.wheels[0].c[1]-p.wheels[1].c[1])-2*p.R;assert(sep>=20);minSeparation=Math.min(minSeparation,sep);
 if(f){const old=JSON.parse(seq[f-1]),d=Math.hypot(p.base[0]-old.base[0],p.base[1]-old.base[1]);assert(d>0&&d<1.5&&Math.abs(d-(p.rot-old.rot)*p.R)<1e-8);minStep=Math.min(minStep,d);maxStep=Math.max(maxStep,d);}
 seq.push(JSON.stringify(p));
}
assert.equal(new Set(seq).size,576);assert.equal(contacts,1152);
for(let f=575;f>=0;f--)assert.equal(JSON.stringify(box.nzCollageState(f/60)),seq[f]);
console.log(JSON.stringify({perfil:brief.collage.perfil,samples:576,state_unique:576,reverse_seeks:576,contacts,minStep,maxStep,minSeparation,minDetectorMargin,camera:'fixed',pixel_qa:false,state_sha256:sha(seq.join('\n')),source_sha256:sha(source),brief_sha256:sha(briefraw),seek_states:[...seeks].map(f=>({f,state:JSON.parse(seq[f])}))}));
