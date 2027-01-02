const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const opts={story:JSON.parse(fs.readFileSync(process.argv[3],'utf8')),rng:s=>()=>{s|=0;s=(s+0x6d2b79f5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296},clamp:(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp:(a,b,t)=>a+(b-a)*t,seg:(t,a,b,e='lin')=>{let u=Math.min(1,Math.max(0,(t-a)/(b-a)));return e==='io3'?(u<.5?4*u*u*u:1-(-2*u+2)**3/2):u},text:()=>{},disc:()=>{},hash:x=>{const r=Math.sin(x*127.1)*43758.5453;return r-Math.floor(r)},rr:()=>{},line:()=>{}};
const scope={NZ_PROB_TEST:{},RS:opts};opts.define=d=>scope.def=d;vm.createContext(scope);vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),scope);scope.def.init();
const {N,R,P,pegs,paths,pos,histogram,counts,ROWS,binX,BOTTOM,camera}=scope.NZ_PROB_TEST,def=scope.def,state=t=>scope.nzProbabilityState(t);
const quant=x=>JSON.stringify(x,(_,v)=>typeof v==='number'?Math.round(v*1e6)/1e6:v);
assert.equal(N,20);assert.equal(paths.length,N);assert.equal(counts.reduce((a,b)=>a+b,0),N);assert.equal(pegs.length,21);assert.equal(def.step,60);assert.equal(def.scenes.length,6);
assert.equal(new Set(paths.map(p=>p.i)).size,N);
let minPeg=Infinity,minPair=Infinity,maxLeap=0,maxCamLeap=0,contacts=0,checks=0,last=0;
for(const p of paths){
 assert.equal(p.nodes.length,7);assert.equal(p.choices.length,6);assert(p.choices.every(x=>x===1||x===-1));
 assert.equal(p.bin,p.choices.filter(x=>x===1).length);assert.equal(p.nodes.at(-1)[0],binX(p.bin));assert(p.land<8&&p.endY>688);
 // Native exact row contacts; calculate time from the original constants, then verify point at peg top.
 for(let row=0;row<6;row++){
  const tt=p.t0+.28+row*.25,q=pos(p,tt),target=p.nodes[row];
  assert(Math.hypot(q[0]-target[0],q[1]-target[1])<1e-6);
  assert(pegs.some(peg=>Math.abs(Math.hypot(q[0]-peg[0],q[1]-peg[1])-(R+P))<1e-6));contacts++;
 }
 const y=BOTTOM-R-p.rank*2*R,q=pos(p,p.land);assert(Math.abs(q[1]-y)<1e-6&&Math.abs(q[0]-binX(p.bin))<1e-6);contacts++;
 const next=pos(p,p.land+.18);assert(Math.abs(next[1]-y)<1e-6&&next[1]+R<=BOTTOM+1e-6);
}
for(let i=0;i<1140;i++){
 const t=i/120,active=paths.filter(p=>p.t0<=t).map(p=>({p,q:pos(p,t)})),bins=histogram(t),n=bins.reduce((a,b)=>a+b,0);
 assert(n>=last&&n<=active.length);last=n;assert.equal(n,paths.filter(p=>p.land<=t).length);
 for(let j=0;j<active.length;j++){
  const {p,q}=active[j];assert(q.every(Number.isFinite));assert(q[0]>=80&&q[0]<=640&&q[1]>=175&&q[1]+R<=BOTTOM+1e-6);
  for(const peg of pegs){minPeg=Math.min(minPeg,Math.hypot(q[0]-peg[0],q[1]-peg[1]));checks++}
  const prev=pos(p,t-1/120);if(prev)maxLeap=Math.max(maxLeap,Math.hypot(q[0]-prev[0],q[1]-prev[1]));
  for(let k=0;k<j;k++){const o=active[k],distance=Math.hypot(q[0]-o.q[0],q[1]-o.q[1]);minPair=Math.min(minPair,distance);checks++;}
 }
}
assert.equal(last,N);assert(minPeg>=R+P-.05);assert(minPair>=2*R-.1);assert(contacts===140);assert(maxLeap<12);
const g=new Proxy({},{get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)}),states=[];
for(let i=0;i<570;i++){
 const t=i/60,a=camera(t),b=camera(Math.max(0,t-1/60));assert(Object.values(a).every(Number.isFinite));assert(a.z>=1&&a.z<=2.65);
 assert(a.x-288/a.z>=71.999&&a.x+288/a.z<=648.001&&a.y-371/a.z>=175.999&&a.y+371/a.z<=918.001);
 maxCamLeap=Math.max(maxCamLeap,Math.hypot(a.x-b.x,a.y-b.y));states.push(quant(state(t)));def.scenes[0](g,{t});
}
// The observed native JPEG duplicates were 465→466 and 467→468 (7.75–7.8 s).
// A changing scan counter alone cannot prove a visible camera sweep.
const cameraStep=i=>{const a=camera(i/60),b=camera((i-1)/60);return Math.hypot(a.x-b.x,a.y-b.y)};
const duplicateRegression=[466,468].map(i=>({from:i-1,to:i,step:cameraStep(i)}));
assert(duplicateRegression.every(q=>q.step>.001),'camera stopped across native duplicate pairs: '+JSON.stringify(duplicateRegression));
const sweepSteps=Array.from({length:60},(_,k)=>cameraStep(464+k));
const minSweepStep=Math.min(...sweepSteps);
assert(minSweepStep>.001,'clamped camera sweep freezes: '+minSweepStep);
for(let i=569;i>=0;i--)assert.equal(quant(state(i/60)),states[i]);
assert.equal(new Set(states).size,570);assert(maxCamLeap<15);
console.log(JSON.stringify({frames:570,subframes:1140,unique:570,reverse:570,contacts,checks,minPeg,minPair,maxLeap,maxCamLeap,minSweepStep,duplicateRegression,counts:Array.from(counts),land:paths.at(-1).land,state_sha256:crypto.createHash('sha256').update(states.join('\n')).digest('hex'),trajectory_sha256:crypto.createHash('sha256').update(JSON.stringify(paths.map(p=>p.choices))).digest('hex') }));
