import assert from 'node:assert/strict';import {compile,state,check,N,topology} from './motion.mjs';
const q=compile({profile:'branch-contact-v1',fps:60,duration:5.5});
for(const b of [{...q,fps:30},{...q,profile:'other'},{...q,lines:['story']}])assert.throws(()=>compile(b));
for(const f of [-1,N,NaN,1.5])assert.throws(()=>state(q,f));
const a=check(q);assert.equal(a.frames,330);assert.equal(a.finalBranches,31);assert(a.maxGap<1e-9&&a.maxLengthError<1e-9&&a.crossings===0);assert.equal(a.unique,330);assert.equal(a.halfFrames,659);
assert.equal(topology.filter(s=>s.parent===null).length,1);for(const b of topology){const kids=topology.filter(x=>x.parent===b.id);assert.equal(kids.length,b.depth===4?0:2)}
// Geometry-only occupied-area proxy calibrated to actual V1 traces, no raster engine/pixels.
const GW=270,GH=480,step=4;
function occupancy(s){
 const m=new Uint8Array(GW*GH);
 for(const a of s.rows){
  const [x,y]=a.base,[u,v]=a.tip,rr=a.w/2,dx=u-x,dy=v-y,d=Math.max(1e-12,dx*dx+dy*dy);
  const l=Math.max(0,Math.floor((Math.min(x,u)-rr)/step)),r=Math.min(GW,Math.floor((Math.max(x,u)+rr)/step)+1),t=Math.max(0,Math.floor((Math.min(y,v)-rr)/step)),b=Math.min(GH,Math.floor((Math.max(y,v)+rr)/step)+1);
  for(let j=t;j<b;j++)for(let i=l;i<r;i++){const xx=i*step+2,yy=j*step+2,h=Math.max(0,Math.min(1,((xx-x)*dx+(yy-y)*dy)/d));if((xx-x-h*dx)**2+(yy-y-h*dy)**2<=rr*rr)m[j*GW+i]=1;}
 }
 return m
}
const occ=Array.from({length:N},(_,f)=>occupancy(state(q,f)));
const count=m=>m.reduce((s,v)=>s+v,0),lag=[];
for(let i=30;i<N;i++){let x=0;for(let j=0;j<occ[i].length;j++)x+=occ[i][j]!==occ[i-30][j];lag.push(190*x/(GW*GH));}
assert(count(occ[0])/(GW*GH)>.01,'opening substantial connected branch silhouette');
assert(Math.min(...lag)>1.25,'projected half-second branch-area change throughout old freezes');
console.log(JSON.stringify(a));
