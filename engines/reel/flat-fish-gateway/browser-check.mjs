import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex'),rp='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(rp,'utf8'));
assert.equal(r.motor,'reel-skills-flat-vector');assert.equal(r.estado,'state_checked');assert.equal(r.frames,576);
for(const [f,k] of [['config.json','config_sha256'],['story.js','sha256_fonte_adaptada'],['brief.json','sha256_brief_canonica'],['request.json','sha256_envelope_canonico']])assert.equal(hash(fs.readFileSync('flat-fish-stage/'+f)),r[k]);
assert.equal(hash(fs.readFileSync('kit/nz/story.js')),r.sha256_fonte_adaptada);assert.equal(hash(fs.readFileSync('kit/nz/context.js')),r.context_sha256);assert.equal(hash(fs.readFileSync('kit/nz/index.html')),r.index_sha256);
const brief=JSON.parse(fs.readFileSync('flat-fish-stage/brief.json','utf8'));
const probeNativeCanvas=async(gpu)=>{
 const page=await openPage(null,{size:[720,1280],gpu});
 try{
  const version=await page.send('Browser.getVersion');
  const probe=await page.evaluate(`(()=>{
   const make=(options)=>{const c=document.createElement('canvas');c.width=720;c.height=1280;document.body.append(c);
    const g=c.getContext('2d',options);if(!g){c.remove();return {available:false};}
    g.fillStyle='rgb(17,31,47)';g.fillRect(0,0,720,1280);const px=Array.from(g.getImageData(360,640,1,1).data),attr=g.getContextAttributes();c.remove();return {available:true,px,attr};};
   return {plain:make({}),readback:make({willReadFrequently:true})};
  })()`);
  const result={gpu,product:version.product,probe};
  console.log('Canvas probe '+JSON.stringify(result));
  const ok=probe.readback.available&&probe.readback.attr.colorSpace==='srgb'&&JSON.stringify(probe.readback.px)==='[17,31,47,255]';
  if(ok)return {page,result};await page.close();return {page:null,result};
 }catch(e){await page.close();return {page:null,result:{gpu,error:e.message}};}
};
const diagnostics=[];let chosen=await probeNativeCanvas(false);diagnostics.push(chosen.result);
if(!chosen.page){chosen=await probeNativeCanvas(true);diagnostics.push(chosen.result);}
fs.writeFileSync('gateway-out/chrome-context-probe.json',JSON.stringify(diagnostics,null,2));
assert.ok(chosen.page,'No actual native sRGB 2D context in audited Chrome modes');
const page=chosen.page;

if(r.operacao==='render')fs.mkdirSync('fish-frames',{recursive:true});
try{
 await page.goto('./kit/nz/index.html','scale=1');
 assert.ok(await page.evaluate('document.readyState==="complete"&&window.__ready===true&&RS.story.fps===60&&RS.story.beats.length===6&&Math.abs(window.SHOWCASE.duration-9.6)<1e-9&&typeof window.nzFishState==="function"'));
 assert.deepEqual(await page.evaluate('RS.story.fish'),brief.fish);
 const context=await page.evaluate('document.getElementById("c").getContext("2d").getContextAttributes()');
 assert.equal(context.willReadFrequently,true);assert.equal(context.colorSpace,'srgb');
 const seeks=Array.from({length:10},(_,i)=>Math.round(575*i/9)).reverse(),set=new Set(seeks);
 await page.evaluate(`window.__fishSmall=document.createElement('canvas');window.__fishG=window.__fishSmall.getContext('2d',{willReadFrequently:true});
 window.__fishFull=document.createElement('canvas');window.__fishF=window.__fishFull.getContext('2d',{willReadFrequently:true});
 window.__fishSaved=new Map();
 window.__fishCapture=(i,mode)=>{
  window.renderAt(i/60);const c=document.getElementById('c');
  if(c.width!==720||c.height!==1280)throw Error('native size changed');
  const jpeg=c.toDataURL('image/jpeg',.95),state=window.nzFishState(i/60);
  const s=window.__fishSmall,g=window.__fishG;s.width=180;s.height=320;g.globalCompositeOperation='copy';g.imageSmoothingEnabled=true;g.drawImage(c,0,0,180,320);
  const roi=g.getImageData(5,170,170,80).data;
  let luma='';for(let j=0;j<roi.length;j+=4)luma+=String.fromCharCode(Math.round(.299*roi[j]+.587*roi[j+1]+.114*roi[j+2]));
  let exact=null;
  if(mode!=='none'){
   const a=window.__fishFull,h=window.__fishF;a.width=720;a.height=1280;h.globalCompositeOperation='copy';h.drawImage(c,0,0,720,1280);const raw=h.getImageData(0,0,720,1280).data;
   const same=(a,b)=>a.length===b.length&&a.every((v,k)=>v===b[k]);
   if(mode==='save')window.__fishSaved.set(i,{raw,roi});else {const prev=window.__fishSaved.get(i);exact={native:same(prev.raw,raw),roi:same(prev.roi,roi)};}
  }
  return {jpeg,roi:btoa(luma),state,exact};
 };true`);
 const hashes=[],roi=[],states=[];
 for(let i=0;i<576;i++){
  const q=await page.evaluate(`window.__fishCapture(${i},'${set.has(i)?'save':'none'}')`);
  assert.ok(q.jpeg.startsWith('data:image/jpeg;base64,'));
  const jpg=Buffer.from(q.jpeg.split(',')[1],'base64');if(r.operacao==='render')fs.writeFileSync('fish-frames/f'+String(i).padStart(4,'0')+'.jpg',jpg);
  hashes.push(hash(jpg));roi.push(hash(Buffer.from(q.roi,'base64')));states.push(q.state);
  if(i%120===0)console.log(i+'/576');
 }
 assert.equal(new Set(hashes).size,576);assert.equal(new Set(states.map(x=>JSON.stringify(x))).size,576);
 const moving=roi.slice(1).filter((x,i)=>x!==roi[i]).length;assert.ok(moving>=550);
 for(const i of seeks){
  await page.evaluate('window.renderAt(0)');const c=await page.evaluate(`window.__fishCapture(${i},'compare')`);
  assert.deepEqual(c.exact,{native:true,roi:true});assert.equal(hash(Buffer.from(c.jpeg.split(',')[1],'base64')),hashes[i]);assert.equal(hash(Buffer.from(c.roi,'base64')),roi[i]);assert.deepEqual(c.state,states[i]);
 }
 r.check_nativo_browser={samples:576,unique:576,seek_pass:10,geometry_changed:moving,native_1to1_rgba_seek_exact:10,scaled_roi_rgba_seek_exact:10,source_frame_list_sha256:hash(hashes.join('\n')),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,origin_sha256:r.origem_sha256_declarado,context_sha256:r.context_sha256,index_sha256:r.index_sha256,canvas_readback_context:true,chrome_backend:chosen.result.gpu?'default-angle':'swiftshader',chrome_product:chosen.result.product};
 fs.writeFileSync('gateway-out/native-hashes.txt',hashes.join('\n')+'\n');
 fs.writeFileSync('gateway-out/native-states.json',JSON.stringify(states));
 fs.writeFileSync(rp,JSON.stringify(r,null,2)+'\n');console.log('Native 576 JPEGs, 10 exact seeks and ROI '+moving+'/575');
}finally{await page.close();}
