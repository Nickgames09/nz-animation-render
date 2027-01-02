import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');assert.equal(process.env.RUNNER_OS,'Linux');assert.equal(process.env.GITHUB_REPOSITORY,'Nickgames09/nz-animation-render');
const hash=x=>createHash('sha256').update(x).digest('hex'),rp='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(rp,'utf8'));
assert.equal(r.motor,'reel-skills-blueprint');assert.equal(r.estado,'state_checked');assert.equal(r.kit_checkout,true);assert.equal(r.frames,576);assert.ok(['check','render'].includes(r.operacao));
for(const [f,k] of [['config.json','config_sha256'],['story.js','sha256_fonte_adaptada'],['brief.json','sha256_brief_canonica'],['request.json','sha256_envelope_canonico'],['context.js','context_sha256']])assert.equal(hash(fs.readFileSync('blueprint-stage/'+f)),r[k]);
for(const [f,k] of [['story.js','sha256_fonte_adaptada'],['context.js','context_sha256'],['index.html','index_sha256'],['brief.js','runtime_brief_sha256']])assert.equal(hash(fs.readFileSync('kit/nz/'+f)),r[k]);
const brief=JSON.parse(fs.readFileSync('blueprint-stage/brief.json','utf8'));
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
if(r.operacao==='render')fs.mkdirSync('blueprint-frames',{recursive:false});
else assert.ok(!fs.existsSync('blueprint-frames'));
try{
 await page.goto('./kit/nz/index.html','scale=1');
 assert.ok(await page.evaluate('document.readyState==="complete"&&window.__ready===true&&RS.story.fps===60&&RS.story.beats.length===6&&Math.abs(window.SHOWCASE.duration-9.6)<1e-9&&typeof window.nzBlueprintState==="function"'));
 assert.deepEqual(await page.evaluate('RS.story.blueprint'),brief.blueprint);
 const ctx=await page.evaluate('document.getElementById("c").getContext("2d").getContextAttributes()');assert.equal(ctx.willReadFrequently,true);assert.equal(ctx.colorSpace,'srgb');
 const seeks=Array.from({length:10},(_,i)=>Math.round(575*i/9)).reverse(),set=new Set(seeks);
 await page.evaluate(`window.__bpSmall=document.createElement('canvas');__bpSmall.width=180;__bpSmall.height=320;window.__bpG=__bpSmall.getContext('2d',{willReadFrequently:true});window.__bpSaved=new Map();
 window.__bpCapture=(i,mode)=>{
  window.renderAt(i/60);const c=document.getElementById('c');if(c.width!==720||c.height!==1280)throw Error('native size changed');
  const jpeg=c.toDataURL('image/jpeg',.95),state=window.nzBlueprintState(i/60);
  __bpG.globalCompositeOperation='copy';__bpG.imageSmoothingEnabled=true;__bpG.drawImage(c,0,0,180,320);
  const roi=__bpG.getImageData(8,62,164,168).data;let lum='';for(let j=0;j<roi.length;j+=4)lum+=String.fromCharCode(Math.round(.299*roi[j]+.587*roi[j+1]+.114*roi[j+2]));
  let exact=null;
  if(mode!=='none'){const raw=c.getContext('2d').getImageData(0,0,720,1280).data;const same=(a,b)=>a.length===b.length&&a.every((v,k)=>v===b[k]);
   if(mode==='save')__bpSaved.set(i,{raw,roi});else{const prev=__bpSaved.get(i);exact={native:same(prev.raw,raw),roi:same(prev.roi,roi)};}}
  return {jpeg,roi:btoa(lum),state,exact};
 };true`);
 const hashes=[],rois=[],states=[];let maxCoupling=0,maxContactViolation=0;
 for(let i=0;i<576;i++){
  const a=await page.evaluate(`window.__bpCapture(${i},'${set.has(i)?'save':'none'}')`);assert.ok(a.jpeg.startsWith('data:image/jpeg;base64,'));
  const jpg=Buffer.from(a.jpeg.split(',')[1],'base64');if(r.operacao==='render')fs.writeFileSync('blueprint-frames/f'+String(i).padStart(4,'0')+'.jpg',jpg,{flag:'wx'});
  hashes.push(hash(jpg));rois.push(Buffer.from(a.roi,'base64'));states.push(a.state);
  const st=a.state,c=st.camera,local=r.check_nativo_estados;
  assert.ok(Number.isFinite(st.t)&&Math.abs(st.t-i/60)<1e-9&&st.small===local.small&&st.large===local.large&&st.links.length===local.links&&st.omega>0&&st.omega<5&&Object.values(c).every(Number.isFinite));
  maxCoupling=Math.max(maxCoupling,Math.abs(st.rear*st.small-st.chain),Math.abs(st.crank*st.large-st.chain));assert.ok(maxCoupling<1e-8);
  for(const p of st.links){assert.ok(p.length===2&&p.every(Number.isFinite));maxContactViolation=Math.max(maxContactViolation,st.small-Math.hypot(p[0],p[1]),st.large-Math.hypot(p[0]-st.dd,p[1]));}
  assert.ok(maxContactViolation<1e-6);
  if(i){const old=states[i-1],cam=Math.hypot(c.x-old.camera.x,c.y-old.camera.y),v=(st.chain-old.chain)*60;assert.ok(st.chain>old.chain&&cam<5&&Math.abs(v-st.large*(st.omega+old.omega)/2)<1e-8);}
  if(i%120===0)console.log(i+'/576');
 }
 assert.equal(new Set(hashes).size,576);assert.equal(new Set(states.map(s=>JSON.stringify(s))).size,576);
 const moving=rois.slice(1).filter((a,i)=>!a.equals(rois[i])).length;assert.ok(moving>=550);
 const mad=(a,b)=>a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length;
 const lag=rois.slice(30).map((a,i)=>mad(a,rois[i]));assert.equal(lag.length,546);assert.ok(Math.min(...lag)>.05);
 for(const i of seeks){await page.evaluate('window.renderAt(0)');const a=await page.evaluate(`window.__bpCapture(${i},'compare')`);assert.deepEqual(a.exact,{native:true,roi:true});assert.equal(hash(Buffer.from(a.jpeg.split(',')[1],'base64')),hashes[i]);assert.ok(Buffer.from(a.roi,'base64').equals(rois[i]));assert.deepEqual(a.state,states[i]);}
 r.check_nativo_browser={samples:576,unique:576,seek_pass:10,geometry_changed:moving,physical_lag_samples:546,physical_lag_min:Math.min(...lag),links:states[0].links.length,ratio:states[0].large/states[0].small,maxCoupling,maxContactViolation,native_1to1_rgba_seek_exact:10,scaled_roi_rgba_seek_exact:10,canvas_readback_context:true,chrome_backend:chosen.gpu?'default-angle':'swiftshader',chrome_product:chosen.product,source_frame_list_sha256:hash(hashes.join('\n')),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,brief_sha256:r.sha256_brief_canonica,origin_sha256:r.origem_sha256_declarado,context_sha256:r.context_sha256,index_sha256:r.index_sha256,runtime_brief_sha256:r.runtime_brief_sha256};
 fs.writeFileSync('gateway-out/blueprint-native-hashes.txt',hashes.join('\n')+'\n');fs.writeFileSync('gateway-out/blueprint-native-states.json',JSON.stringify(states));fs.writeFileSync(rp,JSON.stringify(r,null,2)+'\n');console.log('Native 576 frames, 10 exact seeks, blueprint drivetrain ROI '+moving+'/575');
}finally{await page.close();}
