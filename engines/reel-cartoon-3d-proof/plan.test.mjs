import test from 'node:test';import assert from 'node:assert/strict';import './plan.js';
const p=globalThis.NZ_TOON_PLAN;
test('9s / 540 independent poses, 3 contiguous original beats, deterministic seek',()=>{assert.equal(p.duration*p.fps,540);assert.equal(p.beats.length,3);let end=0;for(const b of p.beats){assert.equal(b.t,end);end+=b.d;}assert.equal(end,9);for(let f=0;f<540;f++)assert.deepEqual(p.at(f/60),p.at(f/60));});
test('courier feet remain on ground or a swing arc, stance stationary',()=>{let prev;for(let f=0;f<540;f++){const q=p.at(f/60);for(let j=0;j<2;j++){const a=q.foot[j];assert.ok(a[1]>=.1499&&a[1]<=.301);if(prev&&a[1]<.1501&&prev.foot[j][1]<.1501)assert.ok(Math.abs(a[0]-prev.foot[j][0])<.001);}prev=q;}});
test('two-link arm/leg targets within fixed reach, pack contact and bell touch',()=>{for(let f=0;f<540;f++){const q=p.at(f/60);for(let j=0;j<2;j++){const hand=j?q.R:q.L;assert.ok(Math.hypot(...hand.map((n,i)=>n-q.shoulders[j][i]))<.86);const foot=q.foot[j];assert.ok(Math.hypot(...foot.map((n,i)=>n-q.hips[j][i]))<.87);}
 const l=Math.hypot(q.L[0]-q.parcel[0],q.L[2]-q.parcel[2]);if(q.t<7.1)assert.ok(Math.abs(l-.4)<.001);
 if(q.press>.999)assert.ok(Math.hypot(...q.R.map((v,i)=>v-p.BUTTON[i]))<.002);
 if(q.t>=7.1)assert.ok(Math.abs(q.parcel[1]-.335)<1e-8);
 assert.ok(q.parcel[1]>=.335-.00001);
 }});
test('door opens before pup moves, dog paw stance non-sliding and no intersection with parcel',()=>{let last;for(let f=0;f<540;f++){const q=p.at(f/60);if(q.t<4.68)assert.ok(Math.abs(q.dogRoot[2]+2.52)<.001);if(q.t>=4.70)assert.ok(q.door>.95);for(let j=0;j<4;j++){const a=q.dogPaws[j];assert.ok(a[1]>=.0949&&a[1]<.161);if(last&&a[1]<.0951&&last.dogPaws[j][1]<.0951)assert.ok(Math.abs(a[2]-last.dogPaws[j][2])<.001);}
 assert.ok(Math.hypot(q.dogRoot[0]-q.parcel[0],q.dogRoot[2]-q.parcel[2])>.90);last=q;}});
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const d=Math.hypot(...a);return a.map(x=>x/d)};
function project(v,q){const f=unit(sub(q.cam.target,q.cam.position)),r=unit(cross(f,[0,1,0])),up=cross(r,f),d=sub(v,q.cam.position),z=dot(d,f),k=Math.tan(q.cam.fov*Math.PI/360);return [360+360*dot(d,r)/(z*k*(720/1280)),640-640*dot(d,up)/(z*k)];}
test('courier, parcel, press target and puppy are inside frame on intended shots',()=>{for(let f=0;f<540;f++){const q=p.at(f/60);const pts=[q.L,q.R,...q.foot,[q.root[0]-.73,q.root[1]+2.65,q.root[2]],[q.root[0]+.73,q.root[1]+2.65,q.root[2]]];
 for(const x of [-.4,.4])for(const y of [-.335,.335])pts.push([q.parcel[0]+x,q.parcel[1]+y,q.parcel[2]]);
 if(q.i===1)pts.push(p.BUTTON);if(q.i===2)for(const x of [-.45,.45])for(const y of [-.42,.85])pts.push([q.dogRoot[0]+x,q.dogRoot[1]+y,q.dogRoot[2]+.3]);
 for(const a of pts){const [x,y]=project(a,q);assert.ok(x>13&&x<707&&y>50&&y<1230,JSON.stringify({f,a,x,y}));}}});
import fs from 'node:fs';import vm from 'node:vm';
test('native storyboard/mesh/outline and expressions initialize on pinned kit',()=>{const ctxt={document:{readyState:'loading'},addEventListener:()=>{},THREE:{},Path2D:class{constructor(){return new Proxy({}, {get:()=>()=>{}});}}};ctxt.window=ctxt;vm.createContext(ctxt);for(const f of ['plan.js','story-kit.js','r3-helpers.js','scene.js'])vm.runInContext(fs.readFileSync(new URL(f,import.meta.url),'utf8'),ctxt,{filename:f});assert.equal(ctxt.STORY.duration,9);assert.equal(ctxt.STORY.beats.length,3);assert.equal(typeof ctxt.R3.outline,'function');assert.equal(typeof ctxt.nzState,'function');});
