import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),rpath='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(rpath));
assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');assert.equal(process.env.GITHUB_REPOSITORY,'Nickgames09/nz-animation-render');assert.equal(process.env.RUNNER_OS,'Linux');
assert.equal(r.motor,'reel-skills-stickman');assert.equal(r.estado,'state_checked');assert.equal(r.frames,540);assert.equal(r.kit_checkout,true);assert.ok(['check','render'].includes(r.operacao));
const stage='stickman-stage/';
for(const [n,k] of [['request.json','sha256_envelope_canonico'],['config.json','config_sha256'],['brief.json','sha256_brief_canonica'],['story.js','sha256_fonte_adaptada'],['timeline.cjs','timeline_sha256'],['warmup.js','warmup_sha256']])assert.equal(sha(fs.readFileSync(stage+n)),r[k]);
for(const [n,k] of [['story.js','sha256_fonte_adaptada'],['warmup.js','warmup_sha256'],['index.html','index_sha256'],['brief.js','runtime_brief_sha256']])assert.equal(sha(fs.readFileSync('kit/nz/'+n)),r[k]);
const original=fs.readFileSync('engines/reel/stickman-gateway/seek.js','utf8');assert.equal(sha(original),'707269f75602449b6b5bdaa4cb0ce14674190998d44962bd1e2d6e73a27bffe3');
const page=await openPage('./kit/nz/index.html',{size:[720,1280],query:'scale=1',timeout:180000});
try{
 const q=await page.evaluate(original); // exact historical screen/world contacts, knee, grip, trajectory, camera, warmup, reverse seek.
 assert.equal(q.poses,540);assert.equal(q.unique_seeks,8);assert.equal(q.exact_rounds,2);assert.equal(q.warmup_frames,16);assert.equal(q.deterministic,true);
 const states=await page.evaluate(`(()=>{const quant=x=>JSON.stringify(x,(_,v)=>typeof v==='number'?Math.round(v*1e9)/1e9:v),states=[];for(let i=0;i<540;i++)states.push(quant(NZ_STICK.qa(i/60).q));return states})()`);
 const local=r.check_nativo_estados.selected;assert.equal(new Set(states).size,540);assert.equal(sha(states.join('\n')),local.state_sha256);
 const hashes=[],luma=[],seeks=[0,1,120,216,280,365,420,539];const capture=async f=>page.evaluate(`(async()=>{await window.renderAt(${f}/60);const c=document.querySelector(SHOWCASE.canvas);if(c.width!==720||c.height!==1280)throw Error('native size changed');const o=document.createElement('canvas');o.width=180;o.height=320;const g=o.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0,180,320);const a=g.getImageData(6,60,168,180).data;let s='';for(let i=0;i<a.length;i+=4)s+=String.fromCharCode(Math.round(.299*a[i]+.587*a[i+1]+.114*a[i+2]));return{jpeg:c.toDataURL('image/jpeg',.95),roi:btoa(s)}})()`);
 if(r.operacao==='render')fs.mkdirSync('stickman-frames');
 for(let i=0;i<540;i++){let p=await capture(i),j=Buffer.from(p.jpeg.split(',')[1],'base64');assert.ok(j.length>1000);hashes.push(sha(j));luma.push(Buffer.from(p.roi,'base64'));if(r.operacao==='render')fs.writeFileSync('stickman-frames/f'+String(i).padStart(4,'0')+'.jpg',j,{flag:'wx'});}
 assert.equal(new Set(hashes).size,540);
 for(const i of [...seeks].reverse()){const p=await capture(i);assert.equal(sha(Buffer.from(p.jpeg.split(',')[1],'base64')),hashes[i]);assert.ok(Buffer.from(p.roi,'base64').equals(luma[i]));}
 const delta=(a,b)=>{let n=0;for(let i=0;i<a.length;i++)n+=Math.abs(a[i]-b[i]);return n/a.length;};
 const lags=luma.slice(30).map((a,i)=>delta(a,luma[i]));assert.equal(lags.length,510);assert.ok(Math.min(...lags)>.05);
 r.check_nativo_browser={samples:540,unique:540,native_seek_exact:8,physical:q,state_sha256:local.state_sha256,lag_samples:510,lag_min:Math.min(...lags),source_frame_list_sha256:sha(hashes.join('\n')),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,origin_sha256:r.origem_sha256_declarado,warmup_sha256:r.warmup_sha256,timeline_sha256:r.timeline_sha256,brief_sha256:r.sha256_brief_canonica,index_sha256:r.index_sha256,runtime_brief_sha256:r.runtime_brief_sha256};
 fs.writeFileSync(rpath,JSON.stringify(r,null,2)+'\n');console.log('Stickman exact native physical/seek/ROI gate PASS');
}finally{await page.close();}
