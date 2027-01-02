import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex'),rp='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(rp,'utf8'));
assert.equal(r.motor,'reel-skills-single-line-art');assert.equal(r.estado,'state_checked');assert.equal(r.kit_checkout,true);assert.equal(r.frames,576);assert.ok(['check','render'].includes(r.operacao));
for(const [f,k] of [['config.json','config_sha256'],['story.js','sha256_fonte_adaptada'],['brief.json','sha256_brief_canonica'],['request.json','sha256_envelope_canonico'],['context.js','context_sha256']])assert.equal(hash(fs.readFileSync('single-line-stage/'+f)),r[k]);
for(const [f,k] of [['story.js','sha256_fonte_adaptada'],['context.js','context_sha256'],['index.html','index_sha256'],['brief.js','runtime_brief_sha256']])assert.equal(hash(fs.readFileSync('kit/nz/'+f)),r[k]);
const brief=JSON.parse(fs.readFileSync('single-line-stage/brief.json','utf8'));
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
if(r.operacao==='render')fs.mkdirSync('single-line-frames',{recursive:false});
else assert.ok(!fs.existsSync('single-line-frames'));
try{
 await page.goto('./kit/nz/index.html','scale=1');
 assert.ok(await page.evaluate('document.readyState==="complete"&&window.__ready===true&&RS.story.fps===60&&RS.story.beats.length===6&&Math.abs(window.SHOWCASE.duration-9.6)<1e-9&&typeof window.nzSingleLineState==="function"'));
 assert.deepEqual(await page.evaluate('RS.story.singleLine'),brief.singleLine);
 const ctx=await page.evaluate('document.getElementById("c").getContext("2d").getContextAttributes()');assert.equal(ctx.willReadFrequently,true);assert.equal(ctx.colorSpace,'srgb');
 const seeks=Array.from({length:10},(_,i)=>Math.round(575*i/9)).reverse(),set=new Set(seeks);
 await page.evaluate(`window.__slSmall=document.createElement('canvas');__slSmall.width=180;__slSmall.height=320;window.__slG=__slSmall.getContext('2d',{willReadFrequently:true});window.__slSaved=new Map();
 window.__slCapture=(i,mode)=>{
  window.renderAt(i/60);const c=document.getElementById('c');if(c.width!==720||c.height!==1280)throw Error('native size changed');
  const jpeg=c.toDataURL('image/jpeg',.95),state=window.nzSingleLineState(i/60);
  __slG.globalCompositeOperation='copy';__slG.imageSmoothingEnabled=true;__slG.drawImage(c,0,0,180,320);
  const roi=__slG.getImageData(0,45,180,180).data;let lum='';for(let j=0;j<roi.length;j+=4)lum+=String.fromCharCode(Math.round(.299*roi[j]+.587*roi[j+1]+.114*roi[j+2]));
  let exact=null;
  if(mode!=='none'){const raw=c.getContext('2d').getImageData(0,0,720,1280).data;const same=(a,b)=>a.length===b.length&&a.every((v,k)=>v===b[k]);
   if(mode==='save')__slSaved.set(i,{raw,roi});else{const prev=__slSaved.get(i);exact={native:same(prev.raw,raw),roi:same(prev.roi,roi)};}}
  return {jpeg,roi:btoa(lum),state,exact};
 };true`);
 const hashes=[],rois=[],states=[];
 for(let i=0;i<576;i++){
  const a=await page.evaluate(`window.__slCapture(${i},'${set.has(i)?'save':'none'}')`);assert.ok(a.jpeg.startsWith('data:image/jpeg;base64,'));
  const jpg=Buffer.from(a.jpeg.split(',')[1],'base64');if(r.operacao==='render')fs.writeFileSync('single-line-frames/f'+String(i).padStart(4,'0')+'.jpg',jpg,{flag:'wx'});
  hashes.push(hash(jpg));rois.push(Buffer.from(a.roi,'base64'));states.push(a.state);
  const {q,p,c,length,breaks,count}=a.state;assert.ok(Number.isFinite(q)&&Number.isFinite(length)&&p.length===2&&breaks.length===6&&count>=150&&count<=1000);
  assert.ok(Math.abs(length-r.check_nativo_estados.length)<1e-6&&breaks.every((x,k)=>Math.abs(x-r.check_nativo_estados.breaks[k])<1e-6));
  const sx=360+(p[0]-c.x)*c.z,sy=555+(p[1]-c.y)*c.z;
  assert.ok(sx>30&&sx<690&&sy>160&&sy<900);
  if(i){const old=states[i-1],step=Math.hypot(p[0]-old.p[0],p[1]-old.p[1]),cam=Math.hypot(c.x-old.c.x,c.y-old.c.y);assert.ok(q>old.q&&step>.05&&step<12&&cam<15);}
  if(i%120===0)console.log(i+'/576');
 }
 assert.equal(new Set(hashes).size,576);assert.equal(new Set(states.map(s=>JSON.stringify(s))).size,576);
 const moving=rois.slice(1).filter((a,i)=>!a.equals(rois[i])).length;assert.ok(moving>=550);
 const mad=(a,b)=>a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length;
 const lag=rois.slice(30).map((a,i)=>mad(a,rois[i]));assert.equal(lag.length,546);assert.ok(Math.min(...lag)>.05);
 for(const i of seeks){await page.evaluate('window.renderAt(0)');const a=await page.evaluate(`window.__slCapture(${i},'compare')`);assert.deepEqual(a.exact,{native:true,roi:true});assert.equal(hash(Buffer.from(a.jpeg.split(',')[1],'base64')),hashes[i]);assert.ok(Buffer.from(a.roi,'base64').equals(rois[i]));assert.deepEqual(a.state,states[i]);}
 r.check_nativo_browser={samples:576,unique:576,seek_pass:10,geometry_changed:moving,physical_lag_samples:546,physical_lag_min:Math.min(...lag),length:states[0].length,native_1to1_rgba_seek_exact:10,scaled_roi_rgba_seek_exact:10,canvas_readback_context:true,chrome_backend:chosen.gpu?'default-angle':'swiftshader',chrome_product:chosen.product,source_frame_list_sha256:hash(hashes.join('\n')),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,brief_sha256:r.sha256_brief_canonica,origin_sha256:r.origem_sha256_declarado,context_sha256:r.context_sha256,index_sha256:r.index_sha256,runtime_brief_sha256:r.runtime_brief_sha256};
 fs.writeFileSync('gateway-out/single-line-native-hashes.txt',hashes.join('\n')+'\n');fs.writeFileSync('gateway-out/single-line-native-states.json',JSON.stringify(states));fs.writeFileSync(rp,JSON.stringify(r,null,2)+'\n');console.log('Native 576 frames, 10 exact seeks, line ROI '+moving+'/575');
}finally{await page.close();}
