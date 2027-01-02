import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {modelAt} from './hud-model.mjs';
const raw=fs.readFileSync(new URL('./plan.js',import.meta.url));
const context={};vm.createContext(context);vm.runInContext(raw.toString(),context);
const Q=context.NZ_CYBER_PLAN;
test('original Cyber HUD plan stays intact',()=>assert.equal(createHash('sha256').update(raw).digest('hex'),'01528c03d4f56b95d56812f0c120d4538458e7e72250c4a0f8a6cf22a61e2026'));
test('frame 0 produces six original panel addresses',()=>{const m=modelAt(0,Q);assert.ok(m);assert.deepEqual(m.panels.map(p=>p.id),[0,1,2,3,4,5]);assert.equal(m.panels[0].label,'P1');assert.equal(m.progressWidth,0);assert.equal(m.phase,'ABRIR PARES');});
test('all 540 samples follow unchanged engine formula and reverse seek is deterministic',()=>{
 const seq=Array.from({length:540},(_,f)=>modelAt(f,Q));
 for(let f=0;f<540;f++){
  const m=seq[f],q=Q.at(f/60);
  assert.equal(m.frame,f);assert.equal(m.progressWidth,440*q.progress);
  assert.equal(m.phase,['ABRIR PARES','DESDOBRAR','ACOMODAR'][Math.floor(f/180)]);
  m.panels.forEach((p,i)=>{let s=q.panels[i];assert.equal(p.x,78+i*94);assert.equal(p.text,Math.round(s.angle*180/Math.PI)+'°');assert.equal(p.active,s.open>0&&s.open<1||s.settle>0&&s.settle<1);assert.ok(p.x>=0&&p.x+82<=720);if(i)assert.ok(m.panels[i-1].x+82<p.x);});
 }
 for(let f=539;f>=0;f--)assert.deepEqual(seq[f],modelAt(f,Q));
});
test('rejects invalid frame and corrupt plan states',()=>{
 for(const f of [-1,540,0.5,NaN,Infinity,'1',true])assert.throws(()=>modelAt(f,Q));
 for(const q of [null,{duration:10,fps:60,at:Q.at},{duration:9,fps:60,at:()=>({panels:[],progress:0})},{duration:9,fps:60,at:()=>({...Q.at(0),progress:Infinity})},{duration:9,fps:60,at:()=>({...Q.at(0),panels:Q.at(0).panels.map(p=>({...p,angle:Math.PI}))})}])assert.throws(()=>modelAt(0,q));
});
