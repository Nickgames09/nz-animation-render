import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),rp='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(rp));
assert.equal(r.motor,'reel-skills-glossy-space');assert.equal(r.estado,'state_checked');assert.equal(r.frames,540);assert.equal(r.kit_checkout,true);
for(const [n,k] of [['request.json','sha256_envelope_canonico'],['config.json','config_sha256'],['brief.json','sha256_brief_canonica'],['story.js','sha256_fonte_adaptada'],['timeline.cjs','timeline_sha256'],['ray.cjs','ray_sha256'],['helpers.js','helpers_sha256']])assert.equal(sha(fs.readFileSync('glossy-space-stage/'+n)),r[k]);
for(const [n,k] of [['story.js','sha256_fonte_adaptada'],['index.html','index_sha256'],['brief.js','runtime_brief_sha256']])assert.equal(sha(fs.readFileSync('kit/nz/'+n)),r[k]);
const page=await openPage('./kit/nz/index.html',{size:[720,1280],query:'scale=1',timeout:180000});
try{
 assert.ok(await page.evaluate('window.__ready===true&&Math.abs(SHOWCASE.duration-9)<1e-9&&RS.story.fps===60&&typeof NZ_GLOSSY.qa==="function"'));
 const indices=Array.from({length:10},(_,i)=>Math.round(539*i/9)),selected=new Set(indices);
 await page.evaluate(`window.__optRaw=new Map();window.__optROI=document.createElement('canvas');window.__optROI.width=180;window.__optROI.height=320;
 window.__optCtx=window.__optROI.getContext('2d',{willReadFrequently:true});
 window.__optCapture=(i,mode)=>{
  window.renderAt(i/60);const c=document.getElementById('c'),g=c.getContext('2d'),q=NZ_GLOSSY.qa(i/60);
  if(c.width!==720||c.height!==1280||q.source.join(',')!=='720,1280'||q.delta>1e-8||q.clearance<=.1||q.bounds.length!==4||q.bounds.some(b=>Math.max(Math.abs(b.minX),Math.abs(b.maxX),Math.abs(b.minY),Math.abs(b.maxY))>=.98)||JSON.stringify(q.materials)!=='[1,1,true,false]'||q.probes.some(p=>p.meshFront!==p.front||p.meshBack!==p.back))throw Error('native geometry/material/depth');
  const o=window.__optCtx;o.setTransform(1,0,0,1,0,0);o.globalAlpha=1;o.globalCompositeOperation='copy';o.imageSmoothingEnabled=true;o.drawImage(c,0,0,180,320);
  const roi=o.getImageData(8,36,164,258).data;let luma='';for(let j=0;j<roi.length;j+=4)luma+=String.fromCharCode(Math.round(.299*roi[j]+.587*roi[j+1]+.114*roi[j+2]));
  let exact=null;if(mode!=='none'){const raw=g.getImageData(0,0,720,1280).data;
   if(mode==='save')window.__optRaw.set(i,{raw,roi});else{const a=window.__optRaw.get(i);exact={native:a.raw.every((v,j)=>v===raw[j]),roi:a.roi.every((v,j)=>v===roi[j])};}}
  return {jpeg:c.toDataURL('image/jpeg',.95),q,roi:btoa(luma),exact};
 };
 window.__optControl=(i,p)=>{
  const c=document.getElementById('c'),g=c.getContext('2d'),patch=()=>Array.from(g.getImageData(p.x-2,p.y-2,5,5).data);
  window.renderAt(i/60);const baseline=c.toDataURL('image/jpeg',.95),before=patch();let hidden;
  try{NZ_GLOSSY.setVisible(p.front,false);window.renderAt(i/60);hidden=patch();}finally{NZ_GLOSSY.setVisible(p.front,true);window.renderAt(i/60);}
  const restored=c.toDataURL('image/jpeg',.95),after=patch();
  let pixels=0,peak=0,mean=[0,0,0];for(let k=0;k<before.length;k+=4){let delta=0;for(let j=0;j<3;j++){delta=Math.max(delta,Math.abs(before[k+j]-hidden[k+j]));mean[j]+=before[k+j]/25;}if(delta>=8)pixels++;peak=Math.max(peak,delta);}
  return {baseline,restored,before,hidden,after,pixels,peak,mean};
 };true`);
 for(const i of indices)await page.evaluate(`window.renderAt(${i}/60)`);
 for(const i of [...indices].reverse())await page.evaluate(`window.renderAt(${i}/60)`);
 if(r.operacao==='render')fs.mkdirSync('glossy-space-frames');
 const hashes=[],states=[],rois=[],groups=[[],[]];let changed=0,st=0,mx=0,opaqueRays=0;
 for(let i=0;i<540;i++){
  const d=await page.evaluate(`window.__optCapture(${i},'${selected.has(i)?'save':'none'}')`);
  const jpg=Buffer.from(d.jpeg.split(',')[1],'base64');assert.ok(jpg.length>10000);hashes.push(sha(jpg));states.push(sha(JSON.stringify(d.q.state)));
  for(const p of d.q.probes){groups[p.front===1?0:1].push({i,p});opaqueRays++}
  const h=sha(Buffer.from(d.roi,'base64'));if(i>0){if(h!==rois[i-1]){changed++;st=0}else{st++;mx=Math.max(mx,st)}}rois.push(h);
  if(r.operacao==='render')fs.writeFileSync('glossy-space-frames/f'+String(i).padStart(4,'0')+'.jpg',jpg);if(i%120===0)console.log(i+'/540');
 }
 fs.writeFileSync('gateway-out/native-hashes.txt',hashes.join('\n')+'\n');
 const dupe=new Map();for(let i=0;i<hashes.length;i++){if(!dupe.has(hashes[i]))dupe.set(hashes[i],[]);dupe.get(hashes[i]).push(i);}
 fs.writeFileSync('gateway-out/glossy-native-diagnostic.json',JSON.stringify({duplicates:[...dupe.values()].filter(a=>a.length>1),changed,maxStatic:mx,stateSha:sha(JSON.stringify(states)),rayGroups:groups.map(g=>g.length)}));
 assert.equal(new Set(hashes).size,540);assert.equal(new Set(states).size,540);assert.equal(sha(JSON.stringify(states)),r.check_nativo_estados.selected.state_sha256);assert.ok(changed>=530&&mx<=12&&opaqueRays>120&&groups.every(g=>g.length>60));
 for(const i of [...indices].reverse()){await page.evaluate('window.renderAt(0)');const d=await page.evaluate(`window.__optCapture(${i},'compare')`);assert.deepEqual(d.exact,{native:true,roi:true},'same-context seek '+i);assert.equal(sha(Buffer.from(d.jpeg.split(',')[1],'base64')),hashes[i]);assert.equal(sha(Buffer.from(d.roi,'base64')),rois[i]);assert.equal(sha(JSON.stringify(d.q.state)),states[i]);}
 const controls=[];let minPixels=25,minDelta=255;for(const g of groups){
  // Choose uniformly spread exact measured depth overlap frames, not a visually cherry-picked point.
  for(let j=0;j<8;j++){
   const {i,p}=g[Math.round((g.length-1)*(j+1)/9)],q=await page.evaluate(`window.__optControl(${i},${JSON.stringify(p)})`);
   const baselineHash=sha(Buffer.from(q.baseline.split(',')[1],'base64')),restoredHash=sha(Buffer.from(q.restored.split(',')[1],'base64'));
   const row={i,...p,baselineHash,restoredHash,before:q.before,hidden:q.hidden,after:q.after,pixels:q.pixels,peak:q.peak,mean:q.mean};controls.push(row);
   fs.writeFileSync('gateway-out/glossy-controls.json',JSON.stringify(controls));
   assert.equal(baselineHash,hashes[i],'control baseline '+i);assert.equal(restoredHash,hashes[i],'control restored '+i);assert.deepEqual(q.before,q.after);assert.ok(q.pixels>=12&&q.peak>=8,'actual optical occlusion control '+i+' '+JSON.stringify({pixels:q.pixels,peak:q.peak,p}));
   minPixels=Math.min(minPixels,q.pixels);minDelta=Math.min(minDelta,q.peak);
  }
 }
 r.check_nativo_browser={samples:540,unique:540,seek_pass:10,native_1to1_rgba_seek_exact:10,scaled_roi_rgba_seek_exact:10,geometry_changed:changed,max_static_frames:mx,projection_checks:2160,opaque_ray_checks:opaqueRays,controls:16,restored_exact:16,control_groups:[8,8],min_control_pixels:minPixels,min_control_delta:minDelta,source_frame_list_sha256:sha(hashes.join('\n')),control_sha256:sha(JSON.stringify(controls)),state_sha256:sha(JSON.stringify(states)),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,origin_sha256:r.origem_sha256_declarado,timeline_sha256:r.timeline_sha256,ray_sha256:r.ray_sha256,helpers_sha256:r.helpers_sha256,index_sha256:r.index_sha256,runtime_brief_sha256:r.runtime_brief_sha256};
 fs.writeFileSync(rp,JSON.stringify(r,null,2)+'\n');console.log('Glossy true native 540 unique, 16 exact restored optical controls and reverse seek PASS');
}finally{await page.close();}
