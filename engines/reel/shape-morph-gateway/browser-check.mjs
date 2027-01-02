import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex'),receipt='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(receipt,'utf8'));
assert.equal(r.motor,'reel-skills-shape-morph');assert.equal(r.estado,'state_checked');assert.equal(r.frames,576);
for(const [file,key] of [['config.json','config_sha256'],['story.js','sha256_fonte_adaptada'],['brief.json','sha256_brief_canonica'],['request.json','sha256_envelope_canonico'],['context.js','context_sha256']])assert.equal(hash(fs.readFileSync('shape-morph-stage/'+file)),r[key]);
assert.equal(hash(fs.readFileSync('kit/nz/story.js')),r.sha256_fonte_adaptada);
assert.equal(hash(fs.readFileSync('kit/nz/context.js')),r.context_sha256);assert.equal(hash(fs.readFileSync('kit/nz/index.html')),r.index_sha256);
const brief=JSON.parse(fs.readFileSync('shape-morph-stage/brief.json','utf8'));
function reset(canvas,g,source,w,h,smooth){
 canvas.width=w;canvas.height=h;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.filter='none';g.shadowBlur=0;g.shadowOffsetX=0;g.shadowOffsetY=0;
 g.imageSmoothingEnabled=smooth;g.imageSmoothingQuality='low';g.globalCompositeOperation='copy';g.drawImage(source,0,0,w,h);
}
function same(a,b){if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true;}
const page=await openPage('./kit/nz/index.html',{size:[720,1280],query:'scale=1'});
try{
 assert.ok(await page.evaluate('document.readyState==="complete"&&window.__ready===true&&RS.story.fps===60&&RS.story.beats.length===6&&Math.abs(window.SHOWCASE.duration-9.6)<1e-9&&typeof window.nzMorphState==="function"'));
 assert.deepEqual(await page.evaluate('RS.story.morph'),brief.morph);
 const context=await page.evaluate('({readback:document.getElementById("c").getContext("2d").getContextAttributes().willReadFrequently,created:window.__morphReadbackContexts})');assert.equal(context.readback,true);assert.ok(Number.isInteger(context.created)&&context.created>=1);
 const seeks=Array.from({length:10},(_,i)=>Math.round(575*i/9)).reverse(),set=new Set(seeks);
 await page.evaluate(`window.__morphReset=${reset.toString()};window.__morphSame=${same.toString()};
 window.__morphSmall=document.createElement('canvas');window.__morphG=window.__morphSmall.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'});
 window.__morphFull=document.createElement('canvas');window.__morphF=window.__morphFull.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'});
 window.__morphSaved=new Map();
 window.__morphCapture=(i,mode)=>{
  window.renderAt(i/60);const c=document.getElementById('c');
  if(c.width!==720||c.height!==1280)throw Error('native size changed');
  const jpeg=c.toDataURL('image/jpeg',.95);
  window.__morphReset(window.__morphSmall,window.__morphG,c,180,320,true);
  const roi=window.__morphG.getImageData(20,90,150,155).data;
  let luma='';for(let j=0;j<roi.length;j+=4)luma+=String.fromCharCode(Math.round(.299*roi[j]+.587*roi[j+1]+.114*roi[j+2]));
  let exact=null;
  if(mode!=='none'){
   window.__morphReset(window.__morphFull,window.__morphF,c,720,1280,false);const raw=window.__morphF.getImageData(0,0,720,1280).data;
   if(mode==='save')window.__morphSaved.set(i,{raw,roi});
   else {const a=window.__morphSaved.get(i);exact={native:window.__morphSame(a.raw,raw),roi:window.__morphSame(a.roi,roi)};}
  }
  return {jpeg,roi:btoa(luma),state:window.nzMorphState(i/60),exact};
 };true`);
 const hashes=[],roi=[],states=[];
 for(let i=0;i<576;i++){
  const c=await page.evaluate(`window.__morphCapture(${i},'${set.has(i)?'save':'none'}')`);
  assert.ok(c.jpeg.startsWith('data:image/jpeg;base64,'));hashes.push(hash(Buffer.from(c.jpeg.split(',')[1],'base64')));roi.push(hash(Buffer.from(c.roi,'base64')));states.push(c.state);
 }
 assert.equal(new Set(hashes).size,576);assert.equal(new Set(states.map(x=>JSON.stringify(x))).size,576);
 const moving=roi.slice(1).filter((x,i)=>x!==roi[i]).length;
 console.log('Shape Morph principal ROI changed pairs',moving,'/575');
 assert.ok(moving>=550,'insufficient movement in principal geometry ROI');
 assert.ok(states.every(s=>Array.isArray(s.p)&&s.p.length===160&&Number.isFinite(s.x)&&Number.isFinite(s.y)));
 for(const i of seeks){
  await page.evaluate('window.renderAt(0)');const c=await page.evaluate(`window.__morphCapture(${i},'compare')`);
  assert.deepEqual(c.exact,{native:true,roi:true});assert.equal(hash(Buffer.from(c.jpeg.split(',')[1],'base64')),hashes[i]);assert.equal(hash(Buffer.from(c.roi,'base64')),roi[i]);assert.deepEqual(c.state,states[i]);
 }
 r.check_nativo_browser={samples:576,unique:576,seek_pass:10,geometry_changed:moving,native_1to1_rgba_seek_exact:10,scaled_roi_rgba_seek_exact:10,source_frame_list_sha256:hash(hashes.join('\n')),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,origin_sha256:r.origem_sha256_declarado,context_sha256:r.context_sha256,index_sha256:r.index_sha256,canvas_readback_context:context.readback,canvas_contexts:context.created};
 fs.writeFileSync(receipt,JSON.stringify(r,null,2)+'\n');console.log('Shape Morph native check PASS: 576 JPEG unique, 10 exact seeks, geometry pairs',moving);
}finally{await page.close();}
