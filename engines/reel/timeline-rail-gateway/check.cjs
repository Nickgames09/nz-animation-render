const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const story=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
globalThis.RS={story,clamp:x=>Math.max(0,Math.min(1,x)),lerp:(a,b,t)=>a+(b-a)*t,define:()=>{}};globalThis.NZ_TIMELINE_TEST=true;
vm.runInThisContext(fs.readFileSync(process.argv[2],'utf8'));
const {stage,STOP,TOP,H,artPose,VOLUME,FRAMES,START,FINISH,phase}=NZ_TIMELINE_TEST;
let prev=stage(0),seq=[],checks=0,counts=Array(6).fill(0),contact=0,volume=0;
for(let f=0;f<576;f++){const t=f/60,p=stage(t);assert(p.i>=0&&p.i<=5&&p.pos>=prev.pos-1e-8&&p.pos<=5);if(seq.at(-1)!==p.i)seq.push(p.i);counts[p.i]++;
 assert(f>=START[p.i]&&f<START[p.i+1]);assert(Math.abs(p.u-(f-START[p.i])/FRAMES[p.i])<1e-8);
 let open=STOP.map((s,i)=>Math.max(0,1-Math.abs(i-p.pos)));assert(Math.abs(open.reduce((a,b)=>a+b,0)-1)<1e-8);
 let ys=STOP.map((s,n)=>TOP+(n-p.pos)*74+(n>p.pos?Math.min(1,n-p.pos)*H:0));
 for(let n=0;n<5;n++){if(open[n]>0){assert(ys[n]+40+H*open[n]<=ys[n+1]-30+1e-8||open[n+1]===0);checks++;}}
 const art=artPose(p.i,p.u,408,682);
 if(p.i===0){assert(art.y+art.ry<=art.base+1e-8);assert(Math.abs(art.r**2*art.ry-87**3)<1e-6);contact++;volume++;}
 if(p.i===1){assert(Math.abs(art.w**2*art.h-VOLUME)<1e-6&&art.base===682);contact++;volume++;}
 if(p.i===5){assert(art.x-art.tray>=140&&art.x+art.tray<=676&&art.base===682);assert(Math.abs(art.angle-p.u*Math.PI*2.5)<1e-8);contact++;}
 prev=p;
}
assert.deepEqual(counts,story.dataset.frames);assert.deepEqual(FRAMES,story.dataset.frames);assert.equal(FINISH,story.dataset.finish);assert(seq.join(',')==='0,1,2,3,4,5'&&prev.pos===5);
console.log(JSON.stringify({samples:576,sequence:seq,frames_per_stage:counts,separation_checks:checks,contact_checks:contact,volume_checks:volume,finish:FINISH,final:prev}));