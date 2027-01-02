import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),rpath='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(rpath));
assert.equal(r.motor,'reel-skills-liquid-motion');assert.equal(r.estado,'state_checked');assert.equal(r.frames,540);
const stage='liquid-motion-stage/';
for(const [n,k] of [['request.json','sha256_envelope_canonico'],['config.json','config_sha256'],['brief.json','sha256_brief_canonica'],['story.js','sha256_fonte_adaptada'],['timeline.cjs','timeline_sha256'],['warmup.js','warmup_sha256']])assert.equal(sha(fs.readFileSync(stage+n)),r[k]);
for(const [n,k] of [['story.js','sha256_fonte_adaptada'],['warmup.js','warmup_sha256'],['index.html','index_sha256'],['brief.js','runtime_brief_sha256']])assert.equal(sha(fs.readFileSync('kit/nz/'+n)),r[k]);
const original=fs.readFileSync('engines/reel/liquid-motion-gateway/pinned/seek.js','utf8');assert.equal(sha(original),'e16f217a6c80118d496f8929b609a94e5642f37c62220291226ec3fb563cf8f9');
const page=await openPage('./kit/nz/index.html',{size:[720,1280],query:'scale=1',timeout:180000});
try{
 const q=await page.evaluate(original); // EXACT historical native guard: 540 poses, 16 prewarm + 2×8 reverse, physical/volume/camera gates.
 assert.equal(q.poses,540);assert.equal(q.unique_seeks,8);assert.equal(q.exact_rounds,2);assert.equal(q.warmup_frames,16);assert.equal(q.deterministic,true);
 const s=await page.evaluate(`(()=>{const quant=x=>JSON.stringify(x,(_,v)=>typeof v==='number'?Math.round(v*1e6)/1e6:v),states=[],geometry=[];
 for(let i=0;i<540;i++){const {uniformErr,camera,source,base,...p}=NZ_LIQUID.qa(i/60);states.push(quant(p));geometry.push(quant(p.blobs));}return{states,geometry}})()`);
 const local=r.check_nativo_estados.selected;assert.equal(new Set(s.geometry).size,540);assert.equal(sha(s.states.join('\n')),local.state_sha256);assert.equal(sha(s.geometry.join('\n')),local.geometry_sha256);
 const frames=[0,30,60,90,120,150,180,210,240,270,300,330,360,390,420,450,480,510,539],luma=[];
 for(const f of frames){const b=await page.evaluate(`(async()=>{await window.renderAt(${f}/60);const c=document.querySelector(SHOWCASE.canvas),o=document.createElement('canvas');o.width=180;o.height=320;const g=o.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0,180,320);const a=g.getImageData(12,40,156,232).data;let s='';for(let j=0;j<a.length;j+=4)s+=String.fromCharCode(Math.round(.299*a[j]+.587*a[j+1]+.114*a[j+2]));return btoa(s)})()`);luma.push(Buffer.from(b,'base64'));}
 let deltas=[];for(let i=1;i<luma.length;i++){let n=0;for(let j=0;j<luma[i].length;j++)n+=Math.abs(luma[i][j]-luma[i-1][j]);deltas.push(n/luma[i].length);}
 const med=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return n%2?s[n>>1]:(s[n/2-1]+s[n/2])/2;};const roi={roi:[12,40,156,232],samples:frames.length,deltas,median:med(deltas),tail_median:med(deltas.slice(-2))};
 assert(roi.median>=.25&&roi.tail_median>=.30);
 r.check_nativo_browser={samples:540,unique_seeks:8,exact_rounds:2,warmup_frames:16,deterministic:true,physical:q,roi,state_sha256:local.state_sha256,geometry_sha256:local.geometry_sha256,raw_evidence_sha256:sha(JSON.stringify({q,roi})),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,origin_sha256:r.origem_sha256_declarado,warmup_sha256:r.warmup_sha256,timeline_sha256:r.timeline_sha256,index_sha256:r.index_sha256,runtime_brief_sha256:r.runtime_brief_sha256};
 fs.writeFileSync(rpath,JSON.stringify(r,null,2)+'\n');console.log('Liquid Motion exact historical native seek and physical ROI PASS');
}finally{await page.close();}
