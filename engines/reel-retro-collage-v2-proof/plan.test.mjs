import test from 'node:test';import assert from 'node:assert/strict';import './plan.js';const p=NZ_COLLAGE_PLAN;
test('9s/540 source samples, contiguous three beats',()=>{assert.equal(p.duration*p.fps,540);let end=0;for(const b of p.beats){assert.equal(b.t,end);end+=b.d;}assert.equal(end,9);});
test('wheels maintain contact with paper road and physically coherent rotation direction',()=>{let prev=p.at(0);for(let f=0;f<540;f++){const q=p.at(f/60);assert.equal(q.y+p.wheelY+p.r,p.roadY);assert.ok(q.roll>=prev.roll&&q.x>=prev.x);assert.ok(Math.abs(q.roll-(q.x-p.x0+q.scroll)/p.r)<1e-8);prev=q;}});
test('pedals and knees pose continuously, each foot locked to its own pedal',()=>{for(let f=0;f<540;f++){const q=p.at(f/60);for(let i=0;i<2;i++){const a=q.legs[i];assert.ok(Math.abs(Math.hypot(a.foot[0],a.foot[1]-30)-p.crank)<1e-7);assert.ok(Math.abs(Math.hypot(a.knee[0]-p.hip[0],a.knee[1]-p.hip[1])-p.leg1)<1e-7);assert.ok(Math.abs(Math.hypot(a.foot[0]-a.knee[0],a.foot[1]-a.knee[1])-p.leg2)<1e-7);}}});
test('reverse seek exact; hero and wheel margins preserved throughout',()=>{const a=Array.from({length:540},(_,i)=>p.at(i/60));for(let i=539;i>=0;i--){const q=a[i];assert.deepEqual(q,p.at(i/60));assert.ok(q.x-p.halfWidth>16&&q.x+p.halfWidth<704);if(i)assert.ok(q.x-a[i-1].x<2);}});
import fs from 'node:fs';import vm from 'node:vm';test('native RS collage contract accepts original scene',()=>{const c={document:{readyState:'loading'},addEventListener:()=>{},Path2D:class{constructor(){return new Proxy({}, {get:()=>()=>{}});}}};c.window=c;vm.createContext(c);for(const f of ['plan.js','story-kit.js','scene.js'])vm.runInContext(fs.readFileSync(new URL(f,import.meta.url),'utf8'),c,{filename:f});assert.equal(c.STORY.duration,9);assert.equal(c.STORY.beats.length,3);assert.equal(typeof c.nzState,'function');});
test('initialization actually builds and renders every native cutout, all three beats',async()=>{
 const calls={};const tick=n=>{calls[n]=(calls[n]||0)+1;};
 const path=class{constructor(){return new Proxy({}, {get:()=>()=>{}});}};
 function mk(){const canvas={width:1,height:1};const gradient={addColorStop:()=>{}};
  const ctx=new Proxy({canvas,measureText(s){return{width:String(s).length*9}},createLinearGradient(){return gradient},createRadialGradient(){return gradient},createImageData(w,h){return{width:w,height:h,data:new Uint8ClampedArray(w*h*4)}},getImageData(x,y,w,h){tick('getImageData');return{width:w,height:h,data:new Uint8ClampedArray(w*h*4)}}},{get(o,k){if(k in o)return o[k];return(...a)=>{tick(String(k));};}});canvas.getContext=()=>ctx;return canvas;}
 const out=mk(),c={document:{readyState:'complete',createElement:()=>mk(),getElementById:()=>out},addEventListener:()=>{},Path2D:path,console:{error:()=>{}}};c.window=c;vm.createContext(c);
 for(const f of ['plan.js','story-kit.js','scene.js'])vm.runInContext(fs.readFileSync(new URL(f,import.meta.url),'utf8'),c,{filename:f});
 await new Promise(r=>setImmediate(r));assert.equal(c.__ready,true);assert.equal(c.__error,undefined);
 assert.ok(calls.getImageData>=9,'all halftone cutouts exercised');assert.ok(calls.ellipse>=2,'head and natural cutouts drawn');
 for(const t of [0,1,3.2,5.5,7.5,8.99]){c.renderAt(t);assert.ok(Math.abs(c.nzState().t-t)<.0001);}
 assert.ok(calls.drawImage>100&&calls.fillText>10);
});