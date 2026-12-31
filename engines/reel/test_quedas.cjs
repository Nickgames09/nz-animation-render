const assert=require('node:assert/strict');
const vm=require('node:vm');
const source=process.argv[2]?require('node:fs').readFileSync(process.argv[2],'utf8'):null;
globalThis.NZ_PROB_TEST={};
globalThis.RS={story:{beats:['pergunta','queda','desvio','trajetos','acumulo','distribuicao'].map(id=>({id}))},rng:s=>()=>{s|=0;s=(s+0x6d2b79f5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296},clamp:(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp:(a,b,t)=>a+(b-a)*t,define:d=>{globalThis.def=d},seg:(t,a,b,e='lin')=>{let u=Math.min(1,Math.max(0,(t-a)/(b-a)));return e==='io3'?(u<.5?4*u*u*u:1-(-2*u+2)**3/2):u},text:()=>{},disc:()=>{},hash:x=>(Math.sin(x*127.1)*43758.5453)%1,rr:()=>{},line:()=>{}};
if(source){vm.runInThisContext(source)}else{throw Error('missing source')}
def.init();
const {N,R,P,pegs,paths,pos,histogram,counts,ROWS,binX,BOTTOM}=NZ_PROB_TEST;
assert.equal(paths.length,N);assert.equal(counts.reduce((a,b)=>a+b,0),N);assert.equal(pegs.length,21);assert.equal(def.step,60);assert.equal(def.scenes.length,6);
let minPeg=Infinity,minPair=Infinity,maxLeap=0,frames=0,last=0,overlaps=[];
for(let i=0;i<570;i++){const t=i/60,active=paths.filter(p=>p.t0<=t).map(p=>({p,q:pos(p,t)}));let n=histogram(t).reduce((a,b)=>a+b,0);assert(n>=last);last=n;assert(n<=active.length);frames++;
 for(let j=0;j<active.length;j++){const {p,q}=active[j];assert(q.every(Number.isFinite));assert(q[0]>=80&&q[0]<=640&&q[1]>=175&&q[1]+R<=BOTTOM+1e-6);for(const peg of pegs) minPeg=Math.min(minPeg,Math.hypot(q[0]-peg[0],q[1]-peg[1]));const prev=pos(p,t-1/60);if(prev)maxLeap=Math.max(maxLeap,Math.hypot(q[0]-prev[0],q[1]-prev[1]));for(let k=0;k<j;k++){const o=active[k],distance=Math.hypot(q[0]-o.q[0],q[1]-o.q[1]);minPair=Math.min(minPair,distance);if(distance<2*R-.1)overlaps.push([i,p.i,o.p.i,distance]);}}
}
assert.equal(last,N);assert(paths.every(p=>p.land<8&&p.endY>688));
const g=new Proxy({},{get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});for(let i=0;i<570;i++)def.scenes[0](g,{t:i/60});
const cam=NZ_PROB_TEST.camera;let maxCamLeap=0,minZ=Infinity,maxZ=0;for(let i=0;i<570;i++){const t=i/60,a=cam(t),b=cam(Math.max(0,t-1/60));assert(Object.values(a).every(Number.isFinite));assert(a.z>=1&&a.z<=2.65);assert(a.x-288/a.z>=71.999&&a.x+288/a.z<=648.001&&a.y-371/a.z>=175.999&&a.y+371/a.z<=918.001);minZ=Math.min(minZ,a.z);maxZ=Math.max(maxZ,a.z);maxCamLeap=Math.max(maxCamLeap,Math.hypot(a.x-b.x,a.y-b.y));}console.log({maxCamLeap,minZ,maxZ});
console.log(JSON.stringify({frames,counts,minPeg,minPair,maxLeap,overlaps:overlaps.slice(0,8),land:paths.at(-1).land}));assert(minPeg>=R+P-.05,'peg penetration');assert(minPair>=2*R-.1,'balls overlap');