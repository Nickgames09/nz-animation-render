import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),rp='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(rp));
assert.equal(r.motor,'reel-skills-billboard-2-5d');assert.equal(r.estado,'state_checked');assert.equal(r.frames,540);assert.equal(r.kit_checkout,true);
for(const [n,k] of [['request.json','sha256_envelope_canonico'],['config.json','config_sha256'],['brief.json','sha256_brief_canonica'],['story.js','sha256_fonte_adaptada'],['timeline.cjs','timeline_sha256'],['helpers.js','helpers_sha256']])assert.equal(sha(fs.readFileSync('billboard-stage/'+n)),r[k]);
for(const [n,k] of [['story.js','sha256_fonte_adaptada'],['index.html','index_sha256'],['brief.js','runtime_brief_sha256']])assert.equal(sha(fs.readFileSync('kit/nz/'+n)),r[k]);
const page=await openPage('./kit/nz/index.html',{size:[720,1280],query:'scale=1',timeout:180000});
try{
 assert.ok(await page.evaluate('window.__ready===true&&Math.abs(SHOWCASE.duration-9)<1e-9&&RS.story.fps===60&&typeof NZ_BILLBOARD.qa==="function"'));
 const indices=Array.from({length:10},(_,i)=>Math.round(539*i/9)),selected=new Set(indices);
 await page.evaluate(`window.__boardRaw=new Map();window.__boardROI=document.createElement('canvas');window.__boardROI.width=180;window.__boardROI.height=320;
 window.__boardCtx=window.__boardROI.getContext('2d',{willReadFrequently:true});
 window.__boardCapture=(i,mode)=>{
  window.renderAt(i/60);const c=document.getElementById('c'),g=c.getContext('2d'),q=NZ_BILLBOARD.qa(i/60);
  if(c.width!==720||c.height!==1280||q.source.join(',')!=='720,1280'||q.delta>1e-8||q.checks.length!==4||q.checks.some(b=>b.alphaTest!==.5||b.baseOpaque!==true||Math.max(Math.abs(b.minX),Math.abs(b.maxX),Math.abs(b.minY),Math.abs(b.maxY))>=.98)||Math.hypot(q.direction[0],q.direction[1],q.direction[2]+1)>1e-8)throw Error('native geometry/camera');
  const p=q.probes;if(p.layers.length!==4||!p.over||!p.aperture)throw Error('missing distinct alpha/occlusion probes');
  const colors=[...p.layers.map(z=>({...z,kind:'layer'})),{...p.over,kind:'occlusion'},{...p.aperture,kind:'aperture'}].map(z=>{
   const rgba=Array.from(g.getImageData(z.px,z.py,1,1).data),expected=[1,3,5].map(j=>parseInt(z.color.slice(j,j+2),16));let error=Math.max(...expected.map((v,j)=>Math.abs(v-rgba[j])));return {...z,rgba,expected,error};});
  const o=window.__boardCtx;o.setTransform(1,0,0,1,0,0);o.globalAlpha=1;o.globalCompositeOperation='copy';o.imageSmoothingEnabled=true;o.drawImage(c,0,0,180,320);
  const roi=o.getImageData(8,36,164,258).data;let luma='';for(let j=0;j<roi.length;j+=4)luma+=String.fromCharCode(Math.round(.299*roi[j]+.587*roi[j+1]+.114*roi[j+2]));
  let exact=null;if(mode!=='none'){const raw=g.getImageData(0,0,720,1280).data;
   if(mode==='save')window.__boardRaw.set(i,{raw,roi});else{const a=window.__boardRaw.get(i);exact={native:a.raw.every((v,j)=>v===raw[j]),roi:a.roi.every((v,j)=>v===roi[j])};}}
  return {jpeg:c.toDataURL('image/jpeg',.95),q,roi:btoa(luma),colors,exact};
 };true`);
 for(const i of indices)await page.evaluate(`window.renderAt(${i}/60)`);
 for(const i of [...indices].reverse())await page.evaluate(`window.renderAt(${i}/60)`);
 if(r.operacao==='render')fs.mkdirSync('billboard-frames');
 const hashes=[],states=[],rois=[],evidence=[];let changed=0,st=0,mx=0,maxError=0;
 for(let i=0;i<540;i++){
  const d=await page.evaluate(`window.__boardCapture(${i},'${selected.has(i)?'save':'none'}')`);
  const jpg=Buffer.from(d.jpeg.split(',')[1],'base64');assert.ok(jpg.length>10000);hashes.push(sha(jpg));states.push(sha(JSON.stringify(d.q.state)));
  const bad=d.colors.find(z=>z.error>6||z.rgba[3]!==255);if(bad){fs.writeFileSync('gateway-out/billboard-probe-failure.json',JSON.stringify({i,bad,colors:d.colors},null,2));throw Error('Actual alpha/depth pixel mismatch frame '+i+' '+JSON.stringify(bad));}
  maxError=Math.max(maxError,...d.colors.map(z=>z.error));evidence.push({i,colors:d.colors});
  const h=sha(Buffer.from(d.roi,'base64'));if(i>0){if(h!==rois[i-1]){changed++;st=0}else{st++;mx=Math.max(mx,st)}}rois.push(h);
  if(r.operacao==='render')fs.writeFileSync('billboard-frames/f'+String(i).padStart(4,'0')+'.jpg',jpg);if(i%120===0)console.log(i+'/540');
 }
 fs.writeFileSync('gateway-out/native-hashes.txt',hashes.join('\n')+'\n');
 fs.writeFileSync('gateway-out/billboard-probes.json',JSON.stringify(evidence));
 const groups=new Map();for(let i=0;i<hashes.length;i++){if(!groups.has(hashes[i]))groups.set(hashes[i],[]);groups.get(hashes[i]).push(i);}
 fs.writeFileSync('gateway-out/billboard-native-diagnostic.json',JSON.stringify({duplicates:[...groups.values()].filter(a=>a.length>1),changed,maxStatic:mx,stateSha:sha(JSON.stringify(states)),maxError}));
 assert.equal(new Set(hashes).size,540);assert.equal(new Set(states).size,540);assert.equal(sha(JSON.stringify(states)),r.check_nativo_estados.selected.state_sha256);assert.ok(changed>=530&&mx<=12);
 for(const i of [...indices].reverse()){await page.evaluate('window.renderAt(0)');const d=await page.evaluate(`window.__boardCapture(${i},'compare')`);assert.deepEqual(d.exact,{native:true,roi:true},'exact same-session seek '+i);assert.deepEqual(d.colors,evidence[i].colors);assert.equal(sha(Buffer.from(d.jpeg.split(',')[1],'base64')),hashes[i]);assert.equal(sha(Buffer.from(d.roi,'base64')),rois[i]);assert.equal(sha(JSON.stringify(d.q.state)),states[i]);}
 r.check_nativo_browser={samples:540,unique:540,seek_pass:10,native_1to1_rgba_seek_exact:10,scaled_roi_rgba_seek_exact:10,geometry_changed:changed,max_static_frames:mx,projection_checks:2160,actual_base_contacts:2160,actual_alpha_checks:3240,actual_occlusion_checks:540,actual_aperture_checks:540,max_rgb_error:maxError,source_frame_list_sha256:sha(hashes.join('\n')),probe_sha256:sha(JSON.stringify(evidence)),state_sha256:sha(JSON.stringify(states)),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,origin_sha256:r.origem_sha256_declarado,timeline_sha256:r.timeline_sha256,helpers_sha256:r.helpers_sha256,index_sha256:r.index_sha256,runtime_brief_sha256:r.runtime_brief_sha256};
 fs.writeFileSync(rp,JSON.stringify(r,null,2)+'\n');console.log('Native Billboard 540 unique, actual occlusion/aperture/color and exact reverse PASS');
}finally{await page.close();}
