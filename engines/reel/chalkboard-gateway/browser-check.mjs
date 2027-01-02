import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');assert.equal(process.env.RUNNER_OS,'Linux');assert.equal(process.env.GITHUB_REPOSITORY,'Nickgames09/nz-animation-render');
const hash=x=>createHash('sha256').update(x).digest('hex'),rp='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(rp,'utf8'));
assert.equal(r.motor,'reel-skills-chalkboard');assert.equal(r.estado,'state_checked');assert.equal(r.kit_checkout,true);assert.equal(r.frames,540);assert.ok(['check','render'].includes(r.operacao));
for(const [f,k] of [['config.json','config_sha256'],['story.js','sha256_fonte_adaptada'],['brief.json','sha256_brief_canonica'],['request.json','sha256_envelope_canonico'],['context.js','context_sha256']])assert.equal(hash(fs.readFileSync('chalkboard-stage/'+f)),r[k]);
for(const [f,k] of [['story.js','sha256_fonte_adaptada'],['context.js','context_sha256'],['index.html','index_sha256'],['brief.js','runtime_brief_sha256']])assert.equal(hash(fs.readFileSync('kit/nz/'+f)),r[k]);
const brief=JSON.parse(fs.readFileSync('chalkboard-stage/brief.json','utf8'));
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
if(r.operacao==='render')fs.mkdirSync('chalkboard-frames',{recursive:false});
else assert.ok(!fs.existsSync('chalkboard-frames'));
try{
 await page.goto('./kit/nz/index.html','scale=1');
 assert.ok(await page.evaluate('document.readyState==="complete"&&window.__ready===true&&RS.story.fps===60&&RS.story.beats.length===6&&Math.abs(window.SHOWCASE.duration-9)<1e-9&&typeof window.nzChalkboardState==="function"'));
 assert.deepEqual(await page.evaluate('RS.story.chalkboard'),brief.chalkboard);
 const ctx=await page.evaluate('document.getElementById("c").getContext("2d").getContextAttributes()');assert.equal(ctx.willReadFrequently,true);assert.equal(ctx.colorSpace,'srgb');
 const seeks=Array.from({length:10},(_,i)=>Math.round(539*i/9)).reverse(),set=new Set(seeks);
 await page.evaluate(`window.__chalkSmall=document.createElement('canvas');__chalkSmall.width=180;__chalkSmall.height=320;window.__chalkG=__chalkSmall.getContext('2d',{willReadFrequently:true});window.__chalkSaved=new Map();
 window.__chalkCapture=(i,mode)=>{
  window.renderAt(i/60);const c=document.getElementById('c');if(c.width!==720||c.height!==1280)throw Error('native size changed');
  const jpeg=c.toDataURL('image/jpeg',.95),state=window.nzChalkboardState(i/60);
  __chalkG.globalCompositeOperation='copy';__chalkG.imageSmoothingEnabled=true;__chalkG.drawImage(c,0,0,180,320);
  const roi=__chalkG.getImageData(15,49,150,237).data;let lum='';for(let j=0;j<roi.length;j+=4)lum+=String.fromCharCode(Math.round(.299*roi[j]+.587*roi[j+1]+.114*roi[j+2]));
  let exact=null;
  if(mode!=='none'){const raw=c.getContext('2d').getImageData(0,0,720,1280).data;const same=(a,b)=>a.length===b.length&&a.every((v,k)=>v===b[k]);
   if(mode==='save')__chalkSaved.set(i,{raw,roi});else{const prev=__chalkSaved.get(i);exact={native:same(prev.raw,raw),roi:same(prev.roi,roi)};}}
  return {jpeg,roi:btoa(lum),state,exact};
 };true`);
 const hashes=[],rois=[],states=[];let minInkStep=Infinity,maxCam=0;
 for(let i=0;i<540;i++){
  const a=await page.evaluate(`window.__chalkCapture(${i},'${set.has(i)?'save':'none'}')`);assert.ok(a.jpeg.startsWith('data:image/jpeg;base64,'));
  const jpg=Buffer.from(a.jpeg.split(',')[1],'base64');if(r.operacao==='render')fs.writeFileSync('chalkboard-frames/f'+String(i).padStart(4,'0')+'.jpg',jpg,{flag:'wx'});
  hashes.push(hash(jpg));rois.push(Buffer.from(a.roi,'base64'));states.push(a.state);
  const st=a.state,c=st.camera,local=r.check_nativo_estados.cases.find(q=>q.esquema===brief.chalkboard.esquema);
  assert.ok(local&&Number.isFinite(st.ink)&&st.bounds.every(Number.isFinite)&&st.bounds[0]>=0&&st.bounds[1]<=720&&st.bounds[2]>=0&&st.bounds[3]<=1280&&c.z<1.13);
  if(i){const old=states[i-1],cam=Math.hypot(c.x-old.camera.x,c.y-old.camera.y),v=st.ink-old.ink;assert.ok(v>0&&cam<2);minInkStep=Math.min(minInkStep,v);maxCam=Math.max(maxCam,cam);}
  if(set.has(i)){const q=local.seek_states.find(z=>z.f===i);assert.ok(q);assert.ok(Math.abs(q.state.ink-st.ink)<1e-8&&q.state.bounds.every((v,j)=>Math.abs(v-st.bounds[j])<1e-8)&&Object.keys(c).every(k=>Math.abs(c[k]-q.state.camera[k])<1e-8));}
  if(i%120===0)console.log(i+'/540');
 }
 assert.equal(new Set(hashes).size,540);assert.equal(new Set(states.map(s=>JSON.stringify(s))).size,540);
 const moving=rois.slice(1).filter((a,i)=>!a.equals(rois[i])).length;assert.ok(moving>=450);
 const mad=(a,b)=>a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length;
 const lag=rois.slice(30).map((a,i)=>mad(a,rois[i]));assert.equal(lag.length,510);assert.ok(Math.min(...lag)>.05);
 for(const i of seeks){await page.evaluate('window.renderAt(0)');const a=await page.evaluate(`window.__chalkCapture(${i},'compare')`);assert.deepEqual(a.exact,{native:true,roi:true});assert.equal(hash(Buffer.from(a.jpeg.split(',')[1],'base64')),hashes[i]);assert.ok(Buffer.from(a.roi,'base64').equals(rois[i]));assert.deepEqual(a.state,states[i]);}
 r.check_nativo_browser={samples:540,unique:540,seek_pass:10,geometry_changed:moving,physical_lag_samples:510,physical_lag_min:Math.min(...lag),physical_samples:539,minInkStep,maxCam,native_1to1_rgba_seek_exact:10,scaled_roi_rgba_seek_exact:10,canvas_readback_context:true,chrome_backend:chosen.gpu?'default-angle':'swiftshader',chrome_product:chosen.product,source_frame_list_sha256:hash(hashes.join('\n')),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,brief_sha256:r.sha256_brief_canonica,origin_sha256:r.origem_sha256_declarado,context_sha256:r.context_sha256,index_sha256:r.index_sha256,runtime_brief_sha256:r.runtime_brief_sha256};
 fs.writeFileSync('gateway-out/chalkboard-native-hashes.txt',hashes.join('\n')+'\n');fs.writeFileSync('gateway-out/chalkboard-native-states.json',JSON.stringify(states));fs.writeFileSync(rp,JSON.stringify(r,null,2)+'\n');console.log('Native 540 frames, 10 exact seeks, chalkboard ink ROI '+moving+'/539');
}finally{await page.close();}

