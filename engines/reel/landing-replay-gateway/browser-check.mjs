import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),rp='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(rp));
assert.equal(r.motor,'reel-skills-landing-replay');assert.equal(r.estado,'state_checked');assert.equal(r.frames,540);assert.equal(r.kit_checkout,true);
for(const [n,k] of [['request.json','sha256_envelope_canonico'],['config.json','config_sha256'],['brief.json','sha256_brief_canonica'],['story.js','sha256_fonte_adaptada'],['timeline.cjs','timeline_sha256'],['warmup.js','warmup_sha256'],['helpers.js','helpers_sha256']])assert.equal(sha(fs.readFileSync('landing-replay-stage/'+n)),r[k]);
for(const [n,k] of [['story.js','sha256_fonte_adaptada'],['warmup.js','warmup_sha256'],['index.html','index_sha256'],['brief.js','runtime_brief_sha256']])assert.equal(sha(fs.readFileSync('kit/nz/'+n)),r[k]);
const page=await openPage('./kit/nz/index.html',{size:[720,1280],query:'scale=1',timeout:180000});
try{
 assert.ok(await page.evaluate('window.__ready===true&&Math.abs(SHOWCASE.duration-9)<1e-9&&RS.story.fps===60&&SHOWCASE.cues.length===0&&typeof NZ_REPLAY.qa==="function"'));
 const historical=[0,1,120,240,360,374,411,539],indices=[0,1,90,120,240,360,374,411,500,539],selected=new Set(indices);
 const warm=await page.evaluate('window.NZ_REPLAY_PREWARM');assert.deepEqual(warm,{count:16,order:[...historical,...[...historical].reverse()],fps:60});
 await page.evaluate(`window.__rpRaw=new Map();window.__rpROI=document.createElement('canvas');window.__rpROI.width=180;window.__rpROI.height=320;
 window.__rpCtx=window.__rpROI.getContext('2d',{willReadFrequently:true});
 window.__rpCapture=(i,mode)=>{
  window.renderAt(i/60);const c=document.getElementById('c'),g=c.getContext('2d'),q=NZ_REPLAY.qa(i/60);
  if(c.width!==720||c.height!==1280||q.source.join(',')!=='720,1280'||q.contact<-.000001||q.contact>=.001||q.front!==true||q.minGhostGap<.15||q.box[0]<24||q.box[2]>696||q.box[1]<240||q.box[3]>960||q.box[2]-q.box[0]<100)throw Error('native physical contact/depth/framing '+i);
  const o=window.__rpCtx;o.setTransform(1,0,0,1,0,0);o.globalAlpha=1;o.globalCompositeOperation='copy';o.imageSmoothingEnabled=true;o.drawImage(c,0,0,180,320);
  const x=Math.max(0,Math.min(136,Math.floor(q.center[0]/4)-22)),y=Math.max(0,Math.min(276,Math.floor(q.center[1]/4)-22)),roi=o.getImageData(x,y,44,44).data;
  let luma='';for(let j=0;j<roi.length;j+=4)luma+=String.fromCharCode(Math.round(.299*roi[j]+.587*roi[j+1]+.114*roi[j+2]));
  let exact=null,png=null;if(mode!=='none'){const raw=g.getImageData(0,0,720,1280).data;png=c.toDataURL('image/png');
   if(mode==='save')window.__rpRaw.set(i,{raw,roi});else{const a=window.__rpRaw.get(i);exact={native:a.raw.every((v,j)=>v===raw[j]),roi:a.roi.every((v,j)=>v===roi[j])};}}
  return {jpeg:c.toDataURL('image/jpeg',.95),png,q,roi:btoa(luma),exact};
 };
 window.__rpControl=(i,p)=>{
  const c=document.getElementById('c'),g=c.getContext('2d'),patch=()=>Array.from(g.getImageData(p[0]-2,p[1]-2,5,5).data);
  window.renderAt(i/60);const baseline=c.toDataURL('image/jpeg',.95),before=patch();let hidden;
  try{NZ_REPLAY.setVisible(false);window.renderAt(i/60);hidden=patch();}finally{NZ_REPLAY.setVisible(true);window.renderAt(i/60);}
  const restored=c.toDataURL('image/jpeg',.95),after=patch();let pixels=0,peak=0,mean=[0,0,0];
  for(let k=0;k<before.length;k+=4){let delta=0;for(let j=0;j<3;j++){delta=Math.max(delta,Math.abs(before[k+j]-hidden[k+j]));mean[j]+=before[k+j]/25;}if(delta>=8)pixels++;peak=Math.max(peak,delta);}
  return {baseline,restored,before,hidden,after,pixels,peak,mean};
 };true`);
 if(r.operacao==='render')fs.mkdirSync('landing-replay-frames');
 const hashes=[],pngs=new Map(),states=[],rois=[],centers=[],controls=[];let changed=0,st=0,mx=0,maxGap=0,minWidth=Infinity,minGhost=9;
 for(let i=0;i<540;i++){
  const d=await page.evaluate(`window.__rpCapture(${i},'${selected.has(i)?'save':'none'}')`),jpg=Buffer.from(d.jpeg.split(',')[1],'base64');assert.ok(jpg.length>10000);
  hashes.push(sha(jpg));if(d.png)pngs.set(i,sha(Buffer.from(d.png.split(',')[1],'base64')));states.push(sha(JSON.stringify(d.q.state)));centers.push({i,center:d.q.center,control:d.q.control});maxGap=Math.max(maxGap,d.q.contact);minWidth=Math.min(minWidth,d.q.box[2]-d.q.box[0]);minGhost=Math.min(minGhost,d.q.minGhostGap);
  const h=sha(Buffer.from(d.roi,'base64'));if(i>0){if(h!==rois[i-1]){changed++;st=0}else{st++;mx=Math.max(mx,st)}}rois.push(h);
  if(r.operacao==='render')fs.writeFileSync('landing-replay-frames/f'+String(i).padStart(4,'0')+'.jpg',jpg);if(i%120===0)console.log(i+'/540');
 }
 fs.writeFileSync('gateway-out/native-hashes.txt',hashes.join('\n')+'\n');fs.writeFileSync('gateway-out/replay-centers.json',JSON.stringify(centers));
 const dupe=new Map();for(let i=0;i<hashes.length;i++){if(!dupe.has(hashes[i]))dupe.set(hashes[i],[]);dupe.get(hashes[i]).push(i);}
 fs.writeFileSync('gateway-out/replay-native-diagnostic.json',JSON.stringify({duplicates:[...dupe.values()].filter(a=>a.length>1),changed,maxStatic:mx,stateSha:sha(JSON.stringify(states)),maxGap,minWidth,minGhost}));
 assert.equal(new Set(hashes).size,540);assert.equal(new Set(states).size,540);assert.equal(sha(JSON.stringify(states)),r.check_nativo_estados.selected.state_sha256);assert.equal(new Set(historical.map(i=>pngs.get(i))).size,8);assert.ok(changed>=530&&mx<=12);
 for(let round=0;round<2;round++)for(const i of [...indices].reverse()){await page.evaluate('window.renderAt(0)');const d=await page.evaluate(`window.__rpCapture(${i},'compare')`);assert.deepEqual(d.exact,{native:true,roi:true},'same-context seek '+round+' '+i);assert.equal(sha(Buffer.from(d.png.split(',')[1],'base64')),pngs.get(i));assert.equal(sha(Buffer.from(d.jpeg.split(',')[1],'base64')),hashes[i]);assert.equal(sha(Buffer.from(d.roi,'base64')),rois[i]);assert.equal(sha(JSON.stringify(d.q.state)),states[i]);}
 let minPixels=25,minDelta=255;
 for(const i of indices){const p=centers[i].control,q=await page.evaluate(`window.__rpControl(${i},${JSON.stringify(p)})`);
  const baselineHash=sha(Buffer.from(q.baseline.split(',')[1],'base64')),restoredHash=sha(Buffer.from(q.restored.split(',')[1],'base64'));const row={i,x:p[0],y:p[1],baselineHash,restoredHash,before:q.before,hidden:q.hidden,after:q.after,pixels:q.pixels,peak:q.peak,mean:q.mean};controls.push(row);fs.writeFileSync('gateway-out/replay-controls.json',JSON.stringify(controls));
  assert.equal(baselineHash,hashes[i]);assert.equal(restoredHash,hashes[i]);assert.deepEqual(q.before,q.after);assert.ok(q.pixels>=12&&q.peak>=8,'actual solid/ground optical control '+i+' '+JSON.stringify({pixels:q.pixels,peak:q.peak,p}));minPixels=Math.min(minPixels,q.pixels);minDelta=Math.min(minDelta,q.peak);
 }
 r.check_nativo_browser={samples:540,unique:540,seek_pass:10,native_1to1_rgba_seek_exact:10,scaled_roi_rgba_seek_exact:10,exact_rounds:2,historical_unique_seeks:8,warmup_frames:16,actual_contacts:540,opaque_ray_checks:540,controls:10,restored_exact:10,max_contact_gap:maxGap,min_width:minWidth,min_ghost_gap:minGhost,min_control_pixels:minPixels,min_control_delta:minDelta,geometry_changed:changed,max_static_frames:mx,source_frame_list_sha256:sha(hashes.join('\n')),control_sha256:sha(JSON.stringify(controls)),centers_sha256:sha(JSON.stringify(centers)),state_sha256:sha(JSON.stringify(states)),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,origin_sha256:r.origem_sha256_declarado,timeline_sha256:r.timeline_sha256,warmup_sha256:r.warmup_sha256,helpers_sha256:r.helpers_sha256,index_sha256:r.index_sha256,runtime_brief_sha256:r.runtime_brief_sha256};
 fs.writeFileSync(rp,JSON.stringify(r,null,2)+'\n');console.log('Replay native 540 unique; contact, historical warmup, two exact rounds, ten restored physical depth controls PASS');
}finally{await page.close();}
