import test from 'node:test';import assert from 'node:assert/strict';import './plan.js';
const p=globalThis.NZ_LIMINAL_PLAN;
test('10.2 seconds and 306 frames, all three beats contiguous',()=>{assert.equal(Math.round(p.duration*p.fps),306);assert.equal(p.beats.length,3);let end=0;for(const b of p.beats){assert.equal(b.t,end);end=b.t+b.d;}assert.ok(Math.abs(end-p.duration)<1e-9);});
test('one causal change: 03 initially, then 00 before door reveal, no violent content',()=>{assert.equal(p.at(0).number,'03');assert.equal(p.at(5.0).number,'03');assert.equal(p.at(5.4).number,'00');assert.equal(p.at(6.86).door,false);assert.equal(p.at(6.9).door,true);assert.equal(p.at(10.1).number,'00');});
test('finite deterministic camera, eye height and corridor clearance',()=>{for(let f=0;f<306;f++){const t=f/30,q=p.at(t);assert.deepEqual(q,p.at(t));assert.ok(q.position.every(Number.isFinite)&&q.target.every(Number.isFinite));assert.ok(Math.abs(q.position[0])<1.5&&q.position[1]>1.6&&q.position[1]<2&&q.position[2]>0&&q.position[2]<12);assert.ok(q.light>=.5);}});
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const d=Math.hypot(...a);return a.map(x=>x/d)};
function project(v,q){const f=unit(sub(q.target,q.position)),r=unit(cross(f,[0,1,0])),up=cross(r,f),d=sub(v,q.position),z=dot(d,f),k=Math.tan((q.i===1?58:52)*Math.PI/360);return [360+360*dot(d,r)/(z*k*(720/1280)),640-640*dot(d,up)/(z*k)];}
test('critical sign and drum framed for entire close; final door number stays inside screen',()=>{for(let f=102;f<306;f+=2){const q=p.at(f/30);const corners=q.i===1?[[-1.79,1.51,.50],[-1.79,1.77,1.23],[-1.63,.42,.69],[-1.63,1.5,1.61]]:[[-.5,2.17,12.62],[.5,2.65,12.62],[-.85,.1,12.62],[.85,2.9,12.62]];for(const c of corners){const [x,y]=project(c,q);assert.ok(x>20&&x<700&&y>30&&y<1210,JSON.stringify({f,c,x,y}));}}});

import fs from 'node:fs';import vm from 'node:vm';
test('actual native compositor accepts STORY and initializes timing before document load',()=>{
 const ctxt={document:{readyState:'loading'},addEventListener:()=>{},THREE:{},Path2D:class{constructor(){return new Proxy({}, {get:()=>()=>{}});}}};ctxt.window=ctxt;vm.createContext(ctxt);
 for(const f of ['plan.js','story-kit.js','r3-helpers.js','scene.js'])vm.runInContext(fs.readFileSync(new URL(f,import.meta.url),'utf8'),ctxt,{filename:f});
 assert.equal(ctxt.STORY.duration,10.2);assert.equal(JSON.stringify(ctxt.STORY.beats.map(b=>[b.t,b.d])),JSON.stringify([[0,3.4],[3.4,3.5],[6.9,3.3]]));assert.equal(typeof ctxt.RS.define,'function');assert.equal(typeof ctxt.R3.tex,'function');assert.equal(typeof ctxt.nzState,'function');
});
