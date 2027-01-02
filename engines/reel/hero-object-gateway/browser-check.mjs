import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),rp='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(rp));
assert.equal(r.motor,'reel-skills-hero-object-doc');assert.equal(r.estado,'state_checked');assert.equal(r.frames,480);assert.equal(r.kit_checkout,true);
for(const [n,k] of [['request.json','sha256_envelope_canonico'],['config.json','config_sha256'],['brief.json','sha256_brief_canonica'],['story.js','sha256_fonte_adaptada'],['timeline.cjs','timeline_sha256'],['helpers.js','helpers_sha256']])assert.equal(sha(fs.readFileSync('hero-object-stage/'+n)),r[k]);
for(const [n,k] of [['story.js','sha256_fonte_adaptada'],['index.html','index_sha256'],['brief.js','runtime_brief_sha256'],['warmup.js','warmup_sha256']])assert.equal(sha(fs.readFileSync('kit/nz/'+n)),r[k]);
const page=await openPage('./kit/nz/index.html',{size:[720,1280],query:'scale=1',timeout:180000});
const indices=[0,1,80,236,237,350,478,479],order=[...indices,...[...indices].reverse()],selected=new Set(indices);
try{
 assert.ok(await page.evaluate('window.__ready===true&&SHOWCASE.duration===8&&SHOWCASE.fps===60&&SHOWCASE.cues.length===0&&RS.def.step===60&&THREE.REVISION==="160"&&typeof NZ_HERO_CAL.qa==="function"'));
 assert.deepEqual(await page.evaluate('window.NZ_HERO_PREWARM'),{count:16,order,fps:60});
 await page.evaluate(`window.__heroRaw=new Map();window.__heroROI=document.createElement('canvas');window.__heroROI.width=180;window.__heroROI.height=320;window.__heroCtx=window.__heroROI.getContext('2d',{willReadFrequently:true});
 window.__heroCapture=(i,mode)=>{
  window.renderAt(i/60);const c=document.getElementById('c'),g=c.getContext('2d'),q=NZ_HERO_CAL.qa(i/60);
  if(c.width!==720||c.height!==1280||q.source.join(',')!=='720,1280'||q.gap<-.000001||q.shaftLength<=0||q.shaftGap>=1e-6||q.traySupport>=1e-6||q.state.slide!==0&&q.state.height<.95||q.markVisible!==q.state.mark||q.bounds.length!==4||q.bounds.some(b=>b[0]<18||b[2]>702||b[1]<210||b[3]>1000))throw Error('native contact/crop '+i+' '+JSON.stringify(q));
  const o=window.__heroCtx;o.setTransform(1,0,0,1,0,0);o.globalAlpha=1;o.globalCompositeOperation='copy';o.imageSmoothingEnabled=true;o.drawImage(c,0,0,180,320);
  const roi=o.getImageData(8,52,164,198).data;let luma='';for(let j=0;j<roi.length;j+=4)luma+=String.fromCharCode(Math.round(.299*roi[j]+.587*roi[j+1]+.114*roi[j+2]));
  let exact=null;if(mode!=='none'){const raw=g.getImageData(0,0,720,1280).data;
   if(mode==='save')window.__heroRaw.set(i,{raw,roi});else{const a=window.__heroRaw.get(i);exact={native:a.raw.every((v,j)=>v===raw[j]),roi:a.roi.every((v,j)=>v===roi[j])};}}
  return {jpeg:c.toDataURL('image/jpeg',.95),q,roi:btoa(luma),exact};
 };true`);
 if(r.operacao==='render')fs.mkdirSync('hero-object-frames');
 const hashes=[],states=[],rois=[],metrics=[];let changed=0,st=0,mx=0,contacts=0,firstMark=null,minGap=Infinity,minShaft=Infinity,maxShaftGap=0,maxSupportGap=0;
 for(let i=0;i<480;i++){
  const d=await page.evaluate(`window.__heroCapture(${i},'${selected.has(i)?'save':'none'}')`),q=d.q;
  const jpg=Buffer.from(d.jpeg.split(',')[1],'base64');assert.ok(jpg.length>10000);hashes.push(sha(jpg));states.push(sha(JSON.stringify(q.state)));metrics.push(q);
  if(Math.abs(q.gap)<1e-8)contacts++;if(q.markVisible&&firstMark===null)firstMark=i;
  minGap=Math.min(minGap,q.gap);minShaft=Math.min(minShaft,q.shaftLength);maxShaftGap=Math.max(maxShaftGap,q.shaftGap);maxSupportGap=Math.max(maxSupportGap,q.traySupport);
  const h=sha(Buffer.from(d.roi,'base64'));if(i>0){if(h!==rois[i-1]){changed++;st=0}else{st++;mx=Math.max(mx,st)}}rois.push(h);
  if(r.operacao==='render')fs.writeFileSync('hero-object-frames/f'+String(i).padStart(4,'0')+'.jpg',jpg);if(i%120===0)console.log(i+'/480');
 }
 fs.writeFileSync('gateway-out/native-hashes.txt',hashes.join('\n')+'\n');
 fs.writeFileSync('gateway-out/hero-native-projection.json',JSON.stringify(metrics));
 fs.writeFileSync('gateway-out/hero-native-diagnostic.json',JSON.stringify({changed,maxStatic:mx,contacts,firstMark,minGap,minShaft,maxShaftGap,maxSupportGap,stateSha:sha(JSON.stringify(states))}));
 assert.equal(new Set(hashes).size,480);assert.equal(new Set(states).size,480);assert.equal(sha(JSON.stringify(states)),r.check_nativo_estados.selected.state_sha256);
 assert.equal(contacts,r.check_nativo_estados.selected.contacts);assert.equal(firstMark,r.check_nativo_estados.selected.firstMark);assert.ok(changed>=470&&mx<=12);
 for(let round=0;round<2;round++){
  for(const i of indices){const d=await page.evaluate(`window.__heroCapture(${i},'compare')`);assert.deepEqual(d.exact,{native:true,roi:true});assert.equal(sha(Buffer.from(d.jpeg.split(',')[1],'base64')),hashes[i]);}
  for(const i of [...indices].reverse()){await page.evaluate('window.renderAt(0)');const d=await page.evaluate(`window.__heroCapture(${i},'compare')`);assert.deepEqual(d.exact,{native:true,roi:true},'exact same-session seek '+i);assert.equal(sha(Buffer.from(d.jpeg.split(',')[1],'base64')),hashes[i]);assert.equal(sha(Buffer.from(d.roi,'base64')),rois[i]);assert.equal(sha(JSON.stringify(d.q.state)),states[i]);}
 }
 r.check_nativo_browser={samples:480,unique:480,seek_pass:16,native_1to1_rgba_seek_exact:16,scaled_roi_rgba_seek_exact:16,warmup_frames:16,projection_checks:480,contacts,firstMark,minGap,minShaft,maxShaftGap,maxSupportGap,geometry_changed:changed,max_static_frames:mx,source_frame_list_sha256:sha(hashes.join('\n')),projection_sha256:sha(JSON.stringify(metrics)),state_sha256:sha(JSON.stringify(states)),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,origin_sha256:r.origem_sha256_declarado,timeline_sha256:r.timeline_sha256,helpers_sha256:r.helpers_sha256,warmup_sha256:r.warmup_sha256,index_sha256:r.index_sha256,runtime_brief_sha256:r.runtime_brief_sha256};
 fs.writeFileSync(rp,JSON.stringify(r,null,2)+'\n');
}finally{await page.close();}
