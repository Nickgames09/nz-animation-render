const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const story=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
globalThis.RS={story,clamp:x=>Math.min(1,Math.max(0,x)),lerp:(a,b,t)=>a+(b-a)*t,define:()=>{}};globalThis.NZ_GRAPH_TEST=true;
vm.runInThisContext(fs.readFileSync(process.argv[2],'utf8'));
const {pose,interpolate,P,A,B,X0,X1,Y0,Y1,END}=NZ_GRAPH_TEST;
let prev=pose(0),cross=0,checks=0,changed=0;
for(let i=0;i<576;i++){let t=i/60,p=pose(t),h=p.q*24,j=Math.min(7,Math.floor(h/3));assert(p.q>=0&&p.q<=1&&p.x>=X0&&p.x<=X1);
 assert(p.x>=prev.x&&p.ay>=Y1&&p.ay<=Y0&&p.by>=Y1&&p.by<=Y0);
 for(const [v,V] of [[p.a,A],[p.b,B]]){assert(v>=Math.min(V[j],V[j+1])-1e-8&&v<=Math.max(V[j],V[j+1])+1e-8);checks++;}
 assert(Math.abs(p.ay-(Y0+(Y1-Y0)*p.a/40))<1e-8&&Math.abs(p.by-(Y0+(Y1-Y0)*p.b/40))<1e-8);
 assert.equal(p.la,p.a.toFixed(1).replace('.',',')+' °C');assert.equal(p.lb,p.b.toFixed(1).replace('.',',')+' °C');
 if(i>0){assert(p.x>prev.x);changed++;if((p.a>p.b)!=(prev.a>prev.b))cross++;}
 prev=p;
}
assert.deepEqual(A,story.dataset.A);assert.deepEqual(B,story.dataset.B);
for(let j=0;j<9;j++)for(const V of [A,B])assert.equal(interpolate(P[j],V),V[j]);
assert(prev.q===1&&prev.a===A.at(-1)&&prev.b===B.at(-1)&&prev.hour==='24:00'&&changed===575);
console.log(JSON.stringify({samples:576,verified_values:checks,knots:18,changed,crossings:cross,final:[prev.a,prev.b],hour:prev.hour}));