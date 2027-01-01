const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const story=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
globalThis.RS={story,clamp:x=>Math.max(0,Math.min(1,x)),lerp:(a,b,t)=>a+(b-a)*t,define:()=>{}};globalThis.NZ_VERSUS_TEST=true;
vm.runInThisContext(fs.readFileSync(process.argv[2],'utf8'));
const {pose,R,CX,GROUND,END,FINAL,CUT}=NZ_VERSUS_TEST;let prev=pose(0),contacts=0,min=1e9,rollchecks=0,spacechecks=0;
for(let i=0;i<576;i++){let p=pose(i/60);assert(p.d>=prev.d);
 for(let j=0;j<2;j++){let w=p.w[j],o=prev.w[j];assert(w.y+w.r===GROUND);
 assert(Math.abs(w.angle*w.r-p.d)<1e-8);assert(Math.abs(w.turns*2*Math.PI*w.r-p.d)<1e-8);
 assert(Math.abs((w.angle-o.angle)*w.r-(p.d-prev.d))<1e-8);rollchecks++;
 if(j===0)assert(w.x+w.r+8<CUT(w.y+w.r));else assert(w.x-w.r-8>CUT(w.y-w.r));
 assert(w.x-w.r>=0&&w.x+w.r<=720&&w.turns<=4+1e-8);spacechecks++;contacts++;}
 if(i>0){assert(p.d>prev.d);min=Math.min(min,p.d-prev.d);}
 assert(Math.abs(p.w[0].turns-p.w[1].turns*R[1]/R[0])<1e-8);prev=p;}
assert.deepEqual(R,story.dataset.radius);assert(Math.abs(prev.w[1].turns-story.dataset.turns)<1e-8);assert(Math.abs(prev.w[0].turns-story.dataset.turns*R[1]/R[0])<1e-8);
console.log(JSON.stringify({samples:576,contacts,rollchecks,spacechecks,min_step:min,distance:prev.d,radii:R,turns:prev.w.map(w=>w.turns)}));