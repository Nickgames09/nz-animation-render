import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),rp='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(rp));
assert.equal(r.motor,'reel-skills-lego-brick');assert.equal(r.estado,'state_checked');assert.equal(r.frames,540);assert.equal(r.kit_checkout,true);
for(const [n,k] of [['request.json','sha256_envelope_canonico'],['config.json','config_sha256'],['brief.json','sha256_brief_canonica'],['story.js','sha256_fonte_adaptada'],['timeline.cjs','timeline_sha256'],['helpers.js','helpers_sha256']])assert.equal(sha(fs.readFileSync('lego-brick-stage/'+n)),r[k]);
for(const [n,k] of [['story.js','sha256_fonte_adaptada'],['index.html','index_sha256'],['brief.js','runtime_brief_sha256']])assert.equal(sha(fs.readFileSync('kit/nz/'+n)),r[k]);
const page=await openPage('./kit/nz/index.html',{size:[720,1280],query:'scale=1',timeout:180000});
try{
 assert.ok(await page.evaluate('window.__ready===true&&Math.abs(SHOWCASE.duration-9)<1e-9&&RS.story.fps===60&&typeof NZ_BRICK.qa==="function"'));
 const indices=Array.from({length:10},(_,i)=>Math.round(539*i/9)),selected=new Set(indices);
 await page.evaluate(`window.__brickRaw=new Map();window.__brickROI=document.createElement('canvas');window.__brickROI.width=180;window.__brickROI.height=320;
 window.__brickCtx=window.__brickROI.getContext('2d',{willReadFrequently:true});
 window.__brickCapture=(i,mode)=>{
  window.renderAt(i/60);const c=document.getElementById('c'),g=c.getContext('2d'),q=NZ_BRICK.qa(i/60);
  if(c.width!==720||c.height!==1280||q.source.join(',')!=='720,1280'||q.delta!==0||!q.bounds.length||q.bounds.some(b=>q.state.parts[b.i].settled?Math.max(Math.abs(b.minX),Math.abs(b.maxX),Math.abs(b.minY),Math.abs(b.maxY))>=.96:b.minY<=-.96||b.inViewX>=.96))throw Error('native projection/state');
  const o=window.__brickCtx;o.setTransform(1,0,0,1,0,0);o.globalAlpha=1;o.globalCompositeOperation='copy';o.imageSmoothingEnabled=true;o.drawImage(c,0,0,180,320);
  const roi=o.getImageData(8,36,164,258).data;let luma='';for(let j=0;j<roi.length;j+=4)luma+=String.fromCharCode(Math.round(.299*roi[j]+.587*roi[j+1]+.114*roi[j+2]));
  let exact=null;if(mode!=='none'){const raw=g.getImageData(0,0,720,1280).data;
   if(mode==='save')window.__brickRaw.set(i,{raw,roi});else{const a=window.__brickRaw.get(i);exact={native:a.raw.every((v,j)=>v===raw[j]),roi:a.roi.every((v,j)=>v===roi[j])};}}
  return {jpeg:c.toDataURL('image/jpeg',.95),q,roi:btoa(luma),exact};
 };true`);
 // Warm shader/texture paths at the same measured native seeks; no extra context or renderer.
 for(const i of indices)await page.evaluate(`window.renderAt(${i}/60)`);
 for(const i of [...indices].reverse())await page.evaluate(`window.renderAt(${i}/60)`);
 if(r.operacao==='render')fs.mkdirSync('lego-brick-frames');
 const hashes=[],states=[],rois=[],bounds=[];let changed=0,st=0,mx=0;
 for(let i=0;i<540;i++){
  const d=await page.evaluate(`window.__brickCapture(${i},'${selected.has(i)?'save':'none'}')`);
  const jpg=Buffer.from(d.jpeg.split(',')[1],'base64');assert.ok(jpg.length>10000);hashes.push(sha(jpg));states.push(sha(JSON.stringify(d.q.state)));bounds.push(d.q.bounds);
  const h=sha(Buffer.from(d.roi,'base64'));if(i>0){if(h!==rois[i-1]){changed++;st=0}else{st++;mx=Math.max(mx,st)}}rois.push(h);
  if(r.operacao==='render')fs.writeFileSync('lego-brick-frames/f'+String(i).padStart(4,'0')+'.jpg',jpg);if(i%120===0)console.log(i+'/540');
 }
 fs.writeFileSync('gateway-out/native-hashes.txt',hashes.join('\n')+'\n');
 fs.writeFileSync('gateway-out/brick-native-projection.json',JSON.stringify(bounds));
 const groups=new Map();for(let i=0;i<hashes.length;i++){if(!groups.has(hashes[i]))groups.set(hashes[i],[]);groups.get(hashes[i]).push(i);}
 fs.writeFileSync('gateway-out/brick-native-diagnostic.json',JSON.stringify({duplicates:[...groups.values()].filter(a=>a.length>1),changed,maxStatic:mx,stateSha:sha(JSON.stringify(states))}));
 assert.equal(new Set(hashes).size,540);assert.equal(new Set(states).size,540);assert.equal(sha(JSON.stringify(states)),r.check_nativo_estados.selected.state_sha256);
 assert.ok(changed>=530&&mx<=12);
 for(const i of [...indices].reverse()){await page.evaluate('window.renderAt(0)');const d=await page.evaluate(`window.__brickCapture(${i},'compare')`);assert.deepEqual(d.exact,{native:true,roi:true},'exact same-session seek '+i);assert.equal(sha(Buffer.from(d.jpeg.split(',')[1],'base64')),hashes[i]);assert.equal(sha(Buffer.from(d.roi,'base64')),rois[i]);assert.equal(sha(JSON.stringify(d.q.state)),states[i]);}
 r.check_nativo_browser={samples:540,unique:540,seek_pass:10,native_1to1_rgba_seek_exact:10,scaled_roi_rgba_seek_exact:10,geometry_changed:changed,max_static_frames:mx,projection_checks:540,source_frame_list_sha256:sha(hashes.join('\n')),projection_sha256:sha(JSON.stringify(bounds)),state_sha256:sha(JSON.stringify(states)),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,origin_sha256:r.origem_sha256_declarado,timeline_sha256:r.timeline_sha256,helpers_sha256:r.helpers_sha256,index_sha256:r.index_sha256,runtime_brief_sha256:r.runtime_brief_sha256};
 fs.writeFileSync(rp,JSON.stringify(r,null,2)+'\n');console.log('Brick native 540 exact unique/10 reverse; projection and ROI PASS');
}finally{await page.close();}
