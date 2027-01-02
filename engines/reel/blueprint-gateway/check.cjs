const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');const [scene,brief]=process.argv.slice(2),B=JSON.parse(fs.readFileSync(brief,'utf8'));
globalThis.NZ_BP_TEST={};let def;const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,u)=>a+(b-a)*u;
globalThis.RS={story:B,TAU:Math.PI*2,clamp,lerp,seg:(t,a,b,e='lin')=>{let u=clamp((t-a)/(b-a));return e==='io3'?(u<.5?4*u*u*u:1-(-2*u+2)**3/2):u},text:()=>{},line:()=>{},define:d=>def=d};
vm.runInThisContext(fs.readFileSync(scene,'utf8'));const x=NZ_BP_TEST,{chain,world,drive,camera,TOTAL,L0,L1,L2,L3,SMALL,LARGE,DD,LINKS,t1,t2,b1,b2}=x;let error=0,maxSeam=0,maxCam=0,prev=null,minOmega=1e9,maxOmega=0,maxCoupling=0,state=[],last=null;
for(const [v,centre,r] of [[t1,0,SMALL],[b1,0,SMALL],[t2,DD,LARGE],[b2,DD,LARGE]])error=Math.max(error,Math.abs(Math.hypot(v[0]-centre,v[1])-r));
const boundaries=[0,L0,L0+L1,L0+L1+L2,TOTAL];for(const s of boundaries){const a=chain(s-1e-5),b=chain(s+1e-5);maxSeam=Math.max(maxSeam,Math.hypot(a[0]-b[0],a[1]-b[1]))}
for(let i=0;i<576;i++){const t=i/60,c=camera(t),a=drive(t),q=nzBlueprintState(t);maxCoupling=Math.max(maxCoupling,Math.abs(a.rear*SMALL-a.chain),Math.abs(a.crank*LARGE-a.chain));assert(maxCoupling<1e-8);assert(Object.values(c).every(Number.isFinite));if(prev)maxCam=Math.max(maxCam,Math.hypot(c.x-prev.x,c.y-prev.y));prev=c;
 assert.equal(q.links.length,LINKS);assert.ok(q.omega>0&&q.omega<5);minOmega=Math.min(minOmega,q.omega);maxOmega=Math.max(maxOmega,q.omega);
 if(last){assert.ok(q.chain>last.chain);const d=(q.chain-last.chain)*60;assert.ok(Math.abs(d-LARGE*(q.omega+last.omega)/2)<1e-8)}last=q;
 for(let k=0;k<LINKS;k++){const p=chain(k*TOTAL/LINKS+a.chain),w=world(p);assert.deepEqual(q.links[k],p);assert(w.every(Number.isFinite));assert(Math.hypot(p[0],p[1])>=SMALL-1e-6&&Math.hypot(p[0]-DD,p[1])>=LARGE-1e-6)}
 state.push(JSON.stringify(q));}
for(let i=575;i>=0;i--)assert.equal(JSON.stringify(nzBlueprintState(i/60)),state[i]);assert.equal(new Set(state).size,576);
assert(error<1e-8&&maxSeam<3e-5&&maxCam<5&&def.scenes.length===6&&minOmega<maxOmega&&B.blueprint.largeTeeth/B.blueprint.smallTeeth===LARGE/SMALL);
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
console.log(JSON.stringify({samples:576,state_unique:576,reverse_seeks:576,links:LINKS,contactError:error,maxSeam,maxCam,maxCoupling,minOmega,maxOmega,ratio:LARGE/SMALL,small:SMALL,large:LARGE,state_sha256:hash(state.join('\n')),source_sha256:hash(fs.readFileSync(scene)),brief_sha256:hash(fs.readFileSync(brief)),preset:B.blueprint.preset,pixel_qa:false}));
