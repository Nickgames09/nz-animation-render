import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {openPage} from '../../../kit/scripts/lib/chrome.mjs';import physical from './measure.cjs';
const {measure}=physical,sha=b=>createHash('sha256').update(b).digest('hex'),rp='standalone-out/receipt.json',r=JSON.parse(fs.readFileSync(rp));
assert.equal(r.motor,'reel-skills-tool-reel-host');assert.equal(r.estado,'state_checked');assert.equal(r.frames,540);assert.equal(r.proof_only,true);assert.equal(r.gateway_ready,false);assert.equal(r.publicacao,false);
for(const [n,k] of [['story.js','story_sha256'],['index.html','index_sha256'],['brief.js','runtime_brief_sha256'],['warmup.js','warmup_sha256']])assert.equal(sha(fs.readFileSync('kit/nz/'+n)),r[k]);
const page=await openPage('./kit/nz/index.html',{size:[720,1280],query:'scale=1',timeout:180000});
const indices=[0,1,70,175,250,355,430,539],order=[...indices,...[...indices].reverse()],selected=new Set(indices);
try{
 assert.ok(await page.evaluate('window.__ready===true&&SHOWCASE.duration===9&&SHOWCASE.fps===60&&SHOWCASE.cues.length===0&&RS.def.step===60&&typeof NZ_TOOL.qa==="function"'));
 assert.deepEqual(await page.evaluate('window.NZ_TOOL_PREWARM'),{count:16,order,fps:60});
 await page.evaluate(`window.__hostRaw=new Map();window.__hostROI=document.createElement('canvas');window.__hostROI.width=125;window.__hostROI.height=75;window.__hostCtx=window.__hostROI.getContext('2d',{willReadFrequently:true});
 window.__hostCapture=(i,mode)=>{
  window.renderAt(i/60);const c=document.querySelector(SHOWCASE.canvas),g=c.getContext('2d'),q=NZ_TOOL.qa(i/60);
  if(c.width!==720||c.height!==1280)throw Error('native canvas');
  const o=window.__hostCtx;o.setTransform(1,0,0,1,0,0);o.globalAlpha=1;o.globalCompositeOperation='copy';o.imageSmoothingEnabled=true;o.drawImage(c,20,710,500,300,0,0,125,75);
  const roi=o.getImageData(0,0,125,75).data;let luma='';for(let j=0;j<roi.length;j+=4)luma+=String.fromCharCode(Math.round(.299*roi[j]+.587*roi[j+1]+.114*roi[j+2]));
  let exact=null;if(mode!=='none'){const raw=g.getImageData(0,0,720,1280).data,png=c.toDataURL('image/png');if(mode==='save')window.__hostRaw.set(i,{raw,roi,png});else{const a=window.__hostRaw.get(i);exact={native:a.raw.every((v,j)=>v===raw[j]),roi:a.roi.every((v,j)=>v===roi[j]),png:a.png===png};}}
  return {jpeg:c.toDataURL('image/jpeg',.95),q,roi:btoa(luma),exact};
 };true`);
 fs.mkdirSync('tool-host-frames');
 const hashes=[],states=[],rois=[],metrics=[];
 for(let i=0;i<540;i++){
  const d=await page.evaluate(`window.__hostCapture(${i},'${selected.has(i)?'save':'none'}')`),q=d.q;
  const jpg=Buffer.from(d.jpeg.split(',')[1],'base64');assert.ok(jpg.length>10000);hashes.push(sha(jpg));states.push(sha(JSON.stringify(q.q)));metrics.push(q);rois.push(Buffer.from(d.roi,'base64'));
  fs.writeFileSync('tool-host-frames/f'+String(i).padStart(4,'0')+'.jpg',jpg);if(i%120===0)console.log(i+'/540');
 }
 fs.writeFileSync('standalone-out/source-hashes.txt',hashes.join('\n')+'\n');
 fs.writeFileSync('standalone-out/physical-samples.json',JSON.stringify(metrics));
 const roiHashes=rois.map(sha);fs.writeFileSync('standalone-out/host-roi-hashes.txt',roiHashes.join('\n')+'\n');
 const actual=measure(metrics);assert.equal(new Set(hashes).size,540);assert.equal(new Set(states).size,540);assert.equal(sha(JSON.stringify(states)),r.selected.state_sha256);
 const hostROI=[];for(let card=0;card<3;card++){const ds=[];for(let i=2;i<540;i+=2){if(Math.floor(i/180)!==card)continue;const u=(i%180)/60;if(!(.53<=u&&u<=1.24||1.65<=u&&u<=2.43))continue;let sum=0;for(let j=0;j<rois[i].length;j++)sum+=Math.abs(rois[i][j]-rois[i-2][j]);ds.push(sum/rois[i].length);}ds.sort((a,b)=>a-b);const median=ds[Math.floor((ds.length-1)/2)]/2+ds[Math.floor(ds.length/2)]/2,near=ds.filter(x=>x<.25).length/ds.length;hostROI.push({median,near_fraction:near,pairs:ds.length});}
 fs.writeFileSync('standalone-out/native-diagnostic.json',JSON.stringify({unique:new Set(hashes).size,stateSha:sha(JSON.stringify(states)),physical:actual,hostROI}));assert.ok(hostROI.every(q=>q.pairs===45&&q.median>=.25&&q.near_fraction<=.70));
 for(let round=0;round<2;round++){
  for(const i of indices){const d=await page.evaluate(`window.__hostCapture(${i},'compare')`);assert.deepEqual(d.exact,{native:true,roi:true,png:true});assert.equal(sha(Buffer.from(d.jpeg.split(',')[1],'base64')),hashes[i]);}
  for(const i of [...indices].reverse()){await page.evaluate('window.renderAt(0)');const d=await page.evaluate(`window.__hostCapture(${i},'compare')`);assert.deepEqual(d.exact,{native:true,roi:true,png:true},'exact same-session reverse '+i);assert.equal(sha(Buffer.from(d.jpeg.split(',')[1],'base64')),hashes[i]);assert.equal(sha(Buffer.from(d.roi,'base64')),roiHashes[i]);assert.equal(sha(JSON.stringify(d.q.q)),states[i]);}
 }
 r.native={frames:540,unique:540,seek_pass:16,reverse_png:16,native_1to1_rgba_seek_exact:16,scaled_roi_rgba_seek_exact:16,warmup_frames:16,physical:actual,host_roi_motion:hostROI,source_frame_list_sha256:sha(hashes.join('\n')),host_roi_frame_list_sha256:sha(roiHashes.join('\n')),physical_samples_sha256:sha(JSON.stringify(metrics)),state_sha256:sha(JSON.stringify(states)),source_hashes:r.source_hashes,origin_sha256:r.origin_sha256,request_sha256:r.request_sha256,git_commit:r.git_commit,story_sha256:r.story_sha256,index_sha256:r.index_sha256,runtime_brief_sha256:r.runtime_brief_sha256,warmup_sha256:r.warmup_sha256};
 r.estado='checked';fs.writeFileSync(rp,JSON.stringify(r,null,2)+'\n');
}finally{await page.close();}
