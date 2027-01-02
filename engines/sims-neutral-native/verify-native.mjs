// Recheck native captured geometry/state hashes and actual grayscale ROI bytes independently.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {compile,state} from './motion.mjs';
const root=process.argv[2];assert(root);
const n=JSON.parse(fs.readFileSync(path.join(root,'native.json'))),raw=fs.readFileSync(path.join(root,'roi-gray.bin')),N=270,L=148*192;
const digest=b=>createHash('sha256').update(b).digest('hex'),canonical=s=>JSON.stringify(s,(_,v)=>typeof v==='number'?Math.round(v*1e7)/1e7:v);
const cfg=compile({profile:'anchored-gesture-v1',fps:30,duration:9});
assert.equal(raw.length,N*L);
const f=i=>raw.subarray(i*L,(i+1)*L),diff=(a,b)=>{let d=0;for(let i=0;i<a.length;i++)d+=Math.abs(a[i]-b[i]);return d/L};
for(let i=0;i<N;i++){
 assert.equal(n.poseHashes[i],digest(canonical(state(cfg,i))),'analytic pose hash mismatch');
 assert.equal(n.actualHashes[i],digest(canonical(n.geometry[i])),'actual measured geometry hash mismatch');
 assert.equal(n.roi[i].f,i);assert.equal(n.roi[i].sha256,digest(f(i)),'actual gray readback hash mismatch');
 assert.equal(n.roi[i].adjacent,i?diff(f(i),f(i-1)):null);
 assert.equal(n.roi[i].lag15,i>=15?diff(f(i),f(i-15)):null);
}
console.log(JSON.stringify({states:N,geometry:N,roi_bytes:raw.length,roi_sha256:digest(raw)}));
