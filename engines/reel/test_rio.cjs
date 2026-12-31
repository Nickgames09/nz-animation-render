const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');globalThis.NZ_RIVER_TEST={};let def;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,u)=>a+(b-a)*u;
globalThis.RS={story:{beats:['relevo','nascente','afluentes','vale','foz','mapa'].map(id=>({id}))},TAU:Math.PI*2,clamp,lerp,seg:(t,a,b,e='lin')=>{let u=clamp((t-a)/(b-a));return e==='io3'?(u<.5?4*u*u*u:1-(-2*u+2)**3/2):u},text:()=>{},E:{},fbm:()=>0,disc:()=>{},define:d=>def=d};
vm.runInThisContext(fs.readFileSync(process.argv[2],'utf8'));const x=NZ_RIVER_TEST,{height,main,branchL,branchR,place,camera,endL,endR}=x,report={};let shore=0,prev;
for(const [id,fn] of [['main',main],['branchL',branchL],['branchR',branchR]]){let prev=Infinity,m=Infinity;for(let i=0;i<=1000;i++){const u=i/1000,h=height(...fn(u));assert(h<=prev+1e-8,id+' uphill '+u);if(i)m=Math.min(m,prev-h);prev=h;if(id==='main'&&h>=.12)shore=u}report[id]={start:height(...fn(0)),end:height(...fn(1)),minDrop:m}}
assert(Math.hypot(...branchL(1).map((v,i)=>v-main(endL)[i]))<1e-7);assert(Math.hypot(...branchR(1).map((v,i)=>v-main(endR)[i]))<1e-7);
assert(shore>.65&&shore<.85);let maxCam=0,pc=null;
for(let i=0;i<576;i++){const c=camera(i/60);assert(Object.values(c).every(Number.isFinite));if(pc)maxCam=Math.max(maxCam,Math.hypot(c.x-pc.x,c.y-pc.y));pc=c;assert(c.z>=1&&c.z<=1.26)}
assert(maxCam<5);console.log(JSON.stringify({frames:576,routeChecks:3003,report,shore,joins:2,maxCam}));
