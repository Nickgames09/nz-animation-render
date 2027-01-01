'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const brief=JSON.parse(fs.readFileSync(process.argv[3],'utf8')),G=brief.area;
const ctx={RS:{story:brief,clamp:x=>Math.max(0,Math.min(1,x)),lerp:(a,b,t)=>a+(b-a)*t,define:d=>{}},NZ_AREA_TEST:true};
ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),ctx,{timeout:5000});
const {pose,state,B,W,P}=ctx.NZ_AREA_TEST;function area(p){return Math.abs(p.reduce((s,a,i)=>{let b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0)/2)}
function overlaps(a,b){for(const p of [a,b])for(let i=0;i<p.length;i++){let x=p[i][0]-p[(i+1)%p.length][0],y=p[i][1]-p[(i+1)%p.length][1];let axis=[y,-x],A=a.map(v=>axis[0]*v[0]+axis[1]*v[1]),B=b.map(v=>axis[0]*v[0]+axis[1]*v[1]);if(Math.max(...A)<=Math.min(...B)+1e-6||Math.max(...B)<=Math.min(...A)+1e-6)return false;}return true;}
assert.equal(area(P),G.base*G.altura);assert.equal(area(B)+area(W),area(P));
let prev=pose(0),states=[],maxStep=0;
let priorLift=state(0).introLift,maxIntroStep=0,introFrames=0;assert.equal(priorLift,120);
for(let i=0;i<576;i++){let t=i/60,p=pose(t),lift=state(t).introLift;assert(Number.isFinite(lift)&&lift>=0&&lift<=120);if(i>0&&i<=165){const d=priorLift-lift;assert(d>0&&d<1);maxIntroStep=Math.max(maxIntroStep,d);introFrames++;}if(i>=165)assert.equal(lift,0);priorLift=lift;assert(Math.abs(area(p.p)-area(W))<1e-6);assert(!overlaps(p.p,B),'interior collision at '+t);assert(p.p.every(([x,y])=>x>=100-1e-8&&x<=635+1e-8&&y>=402-1e-8&&y<=952+1e-8));let step=Math.hypot(p.x-prev.x,p.y-prev.y);assert(step<8);maxStep=Math.max(step,maxStep);prev=p;states.push(JSON.stringify(state(t)));}
for(let i=575;i>=0;i--)assert.equal(JSON.stringify(state(i/60)),states[i]);
assert.equal(prev.x,G.base);assert.equal(prev.y,0);assert.equal(Math.max(...prev.p.map(v=>v[0])),245+G.base);assert.equal(new Set(states).size,576);
console.log(JSON.stringify({samples:576,areaChecks:576,reverseChecks:576,state_unique:new Set(states).size,area:area(P),wedge:area(W),maxStep,collision:0,endpoint:true,introFrames,introDisplacement:120,maxIntroStep,pixel_qa:false}));
