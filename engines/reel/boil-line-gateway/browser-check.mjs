import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');assert.equal(process.env.RUNNER_OS,'Linux');assert.equal(process.env.GITHUB_REPOSITORY,'Nickgames09/nz-animation-render');
const hash=x=>createHash('sha256').update(x).digest('hex'),rp='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(rp,'utf8'));
assert.equal(r.motor,'reel-skills-boil-line');assert.equal(r.estado,'state_checked');assert.equal(r.kit_checkout,true);assert.equal(r.frames,576);assert.ok(['check','render'].includes(r.operacao));
for(const [f,k] of [['config.json','config_sha256'],['story.js','sha256_fonte_adaptada'],['brief.json','sha256_brief_canonica'],['request.json','sha256_envelope_canonico'],['context.js','context_sha256']])assert.equal(hash(fs.readFileSync('boil-line-stage/'+f)),r[k]);
for(const [f,k] of [['story.js','sha256_fonte_adaptada'],['context.js','context_sha256'],['index.html','index_sha256'],['brief.js','runtime_brief_sha256']])assert.equal(hash(fs.readFileSync('kit/nz/'+f)),r[k]);
const brief=JSON.parse(fs.readFileSync('boil-line-stage/brief.json','utf8'));
async function probe(gpu){
 const page=await openPage(null,{size:[720,1280],gpu});
 try{
  const v=await page.send('Browser.getVersion');
  const q=await page.evaluate(`(()=>{let c=document.createElement('canvas');c.width=720;c.height=1280;let g=c.getContext('2d',{willReadFrequently:true});if(!g)return null;g.fillStyle='rgb(17,31,47)';g.fillRect(0,0,720,1280);return{px:Array.from(g.getImageData(360,640,1,1).data),attr:g.getContextAttributes()};})()`);
  if(q&&q.attr.colorSpace==='srgb'&&JSON.stringify(q.px)==='[17,31,47,255]')return {page,product:v.product,gpu};
 }catch(e){console.log('Canvas probe '+String(e.message||e))}
 await page.close();return null;
}
let chosen=await probe(false);if(!chosen)chosen=await probe(true);assert.ok(chosen,'No actual native sRGB Canvas');
const page=chosen.page;
if(r.operacao==='render'){fs.mkdirSync('boil-line-frames',{recursive:false});fs.mkdirSync('boil-line-control-frames',{recursive:false});}
else assert.ok(!fs.existsSync('boil-line-frames')&&!fs.existsSync('boil-line-control-frames'));
try{
 await page.goto('./kit/nz/index.html','scale=1');
 assert.ok(await page.evaluate('document.readyState==="complete"&&window.__ready===true&&RS.story.fps===60&&RS.story.beats.length===6&&Math.abs(window.SHOWCASE.duration-9.6)<1e-9&&typeof window.nzBoilLineState==="function"'));
 assert.deepEqual(await page.evaluate('RS.story.boilLine'),brief.boilLine);
 const ctx=await page.evaluate('document.getElementById("c").getContext("2d").getContextAttributes()');assert.equal(ctx.willReadFrequently,true);assert.equal(ctx.colorSpace,'srgb');
 const seeks=Array.from({length:10},(_,i)=>Math.round(575*i/9)).reverse(),set=new Set(seeks);
 await page.evaluate(`window.__blSmall=document.createElement('canvas');__blSmall.width=180;__blSmall.height=320;window.__blG=__blSmall.getContext('2d',{willReadFrequently:true});window.__blSaved=new Map();
 window.__blCapture=(i,mode,off)=>{
  window.NZ_BOIL_OFF=off;window.renderAt(i/60);const c=document.getElementById('c');if(c.width!==720||c.height!==1280)throw Error('native size changed');
  const jpeg=c.toDataURL('image/jpeg',.95),state=window.nzBoilLineState(i/60);
  __blG.globalCompositeOperation='copy';__blG.imageSmoothingEnabled=true;__blG.drawImage(c,0,0,180,320);
  const roi=__blG.getImageData(0,80,180,136).data;let lum='';for(let j=0;j<roi.length;j+=4)lum+=String.fromCharCode(Math.round(.299*roi[j]+.587*roi[j+1]+.114*roi[j+2]));
  let exact=null;
  if(mode!=='none'){const raw=c.getContext('2d').getImageData(0,0,720,1280).data;const same=(a,b)=>a.length===b.length&&a.every((v,k)=>v===b[k]);
   if(mode==='save')__blSaved.set(i+":"+off,{raw,roi});else{const prev=__blSaved.get(i+":"+off);exact={native:same(prev.raw,raw),roi:same(prev.roi,roi)};}}
  return {jpeg,roi:btoa(lum),state,exact};
 };true`);
 const hashes=[],rois=[],states=[],offHashes=[],offRois=[],offStates=[];let maxGroundError=0,minCenterStep=1e9,maxStep=0,rollSamples=0;
 for(let i=0;i<576;i++){
  const mode=set.has(i)?'save':'none',a=await page.evaluate(`window.__blCapture(${i},'${mode}',false)`),b=await page.evaluate(`window.__blCapture(${i},'${mode}',true)`);
  assert.ok(a.jpeg.startsWith('data:image/jpeg;base64,')&&b.jpeg.startsWith('data:image/jpeg;base64,'));
  const jpg=Buffer.from(a.jpeg.split(',')[1],'base64'),ctrl=Buffer.from(b.jpeg.split(',')[1],'base64');
  if(r.operacao==='render'){fs.writeFileSync('boil-line-frames/f'+String(i).padStart(4,'0')+'.jpg',jpg,{flag:'wx'});fs.writeFileSync('boil-line-control-frames/f'+String(i).padStart(4,'0')+'.jpg',ctrl,{flag:'wx'});}
  hashes.push(hash(jpg));offHashes.push(hash(ctrl));rois.push(Buffer.from(a.roi,'base64'));offRois.push(Buffer.from(b.roi,'base64'));states.push(a.state);offStates.push(b.state);
  const p=a.state,local=r.check_nativo_estados;assert.equal(b.state.texture,0);assert.deepEqual({...b.state,texture:p.texture},p);assert.equal(p.texture,Math.floor(i/60*8));
  assert.ok(Number.isFinite(p.t)&&Math.abs(p.t-i/60)<1e-9&&p.h>=0&&p.x-p.rx>0&&p.x+p.rx<720&&p.y-p.ry>320&&p.G===local.G&&p.R===local.R&&p.impacts.length===6&&Math.abs(p.end-local.end)<1e-9);
  maxGroundError=Math.max(maxGroundError,Math.abs(p.y+p.ry+p.h-p.ground));assert.ok(maxGroundError<1e-8&&Math.abs(p.rot-(p.x-105)/p.R)<1e-8);
  if(p.t>=p.end){rollSamples++;assert.ok(p.h===0&&Math.abs(p.y+p.ry-p.ground)<1e-8);}
  if(i){const old=states[i-1],step=Math.hypot(p.x-old.x,p.y-old.y);assert.ok(p.x>=old.x&&step>0&&step<8);minCenterStep=Math.min(minCenterStep,step);maxStep=Math.max(maxStep,step);}
  if(i%120===0)console.log(i+'/576 (normal/control)');
 }
 assert.equal(new Set(hashes).size,576);assert.equal(new Set(offHashes).size,576);assert.equal(new Set(states.map(s=>JSON.stringify(s))).size,576);assert.equal(new Set(offStates.map(s=>JSON.stringify(s))).size,576);assert.equal(rollSamples,r.check_nativo_estados.rollSamples);
 const moving=rois.slice(1).filter((a,i)=>!a.equals(rois[i])).length,offMoving=offRois.slice(1).filter((a,i)=>!a.equals(offRois[i])).length;assert.ok(moving>=550&&offMoving>=550);
 const mad=(a,b)=>a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length;
 const lag=rois.slice(30).map((a,i)=>mad(a,rois[i])),offLag=offRois.slice(30).map((a,i)=>mad(a,offRois[i]));assert.equal(lag.length,546);assert.equal(offLag.length,546);assert.ok(Math.min(...lag)>.05&&Math.min(...offLag)>.05);
 for(const i of seeks){for(const off of [false,true]){await page.evaluate('window.renderAt(0)');const a=await page.evaluate(`window.__blCapture(${i},'compare',${off})`);assert.deepEqual(a.exact,{native:true,roi:true});assert.equal(hash(Buffer.from(a.jpeg.split(',')[1],'base64')),(off?offHashes:hashes)[i]);assert.ok(Buffer.from(a.roi,'base64').equals((off?offRois:rois)[i]));assert.deepEqual(a.state,(off?offStates:states)[i]);}}
 r.check_nativo_browser={samples:576,unique:576,seek_pass:10,geometry_changed:moving,physical_lag_samples:546,physical_lag_min:Math.min(...lag),no_boil_unique:576,no_boil_seek_pass:10,no_boil_native_rgba_exact:10,no_boil_roi_rgba_exact:10,texture_independent_states:576,no_boil_geometry_changed:offMoving,no_boil_lag_samples:546,no_boil_lag_min:Math.min(...offLag),no_boil_frame_list_sha256:hash(offHashes.join('\n')),contacts:6,rollSamples,maxGroundError,minCenterStep,maxStep,native_1to1_rgba_seek_exact:10,scaled_roi_rgba_seek_exact:10,canvas_readback_context:true,chrome_backend:chosen.gpu?'default-angle':'swiftshader',chrome_product:chosen.product,source_frame_list_sha256:hash(hashes.join('\n')),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,brief_sha256:r.sha256_brief_canonica,origin_sha256:r.origem_sha256_declarado,context_sha256:r.context_sha256,index_sha256:r.index_sha256,runtime_brief_sha256:r.runtime_brief_sha256};
 fs.writeFileSync('gateway-out/boil-line-native-hashes.txt',hashes.join('\n')+'\n');fs.writeFileSync('gateway-out/boil-line-control-hashes.txt',offHashes.join('\n')+'\n');fs.writeFileSync('gateway-out/boil-line-native-states.json',JSON.stringify(states));fs.writeFileSync(rp,JSON.stringify(r,null,2)+'\n');console.log('Native 576 normal and B=0 captures, 10 exact seeks each; physical ROI '+moving+'/'+offMoving+'/575');
}finally{await page.close();}
