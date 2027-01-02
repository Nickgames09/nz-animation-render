import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex'),rp='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(rp,'utf8'));
assert.equal(r.motor,'reel-skills-pixel-16bit');assert.equal(r.estado,'state_checked');assert.equal(r.frames,660);
for(const [f,k] of [['config.json','config_sha256'],['story.js','sha256_fonte_adaptada'],['brief.json','sha256_brief_canonica'],['request.json','sha256_envelope_canonico'],['context.js','context_sha256']])assert.equal(hash(fs.readFileSync('pixel-16bit-stage/'+f)),r[k]);
for(const [f,k] of [['story.js','sha256_fonte_adaptada'],['context.js','context_sha256'],['index.html','index_sha256'],['brief.js','runtime_brief_sha256']])assert.equal(hash(fs.readFileSync('kit/nz/'+f)),r[k]);
const brief=JSON.parse(fs.readFileSync('pixel-16bit-stage/brief.json','utf8')),seeks=Array.from({length:10},(_,i)=>Math.round(659*i/9)).reverse(),set=new Set(seeks);
const probe=async(gpu)=>{
 const page=await openPage(null,{size:[720,1280],gpu});
 try{const version=await page.send('Browser.getVersion');const q=await page.evaluate(`(()=>{const c=document.createElement('canvas');c.width=720;c.height=1280;const g=c.getContext('2d',{willReadFrequently:true});if(!g)return null;g.fillStyle='rgb(17,31,47)';g.fillRect(0,0,720,1280);return {px:Array.from(g.getImageData(360,640,1,1).data),attr:g.getContextAttributes()};})()`);const result={gpu,product:version.product,probe:q};if(q&&q.attr.colorSpace==='srgb'&&JSON.stringify(q.px)==='[17,31,47,255]')return {page,result};await page.close();return {page:null,result};}catch(e){await page.close();return {page:null,result:{gpu,error:e.message}};}
};
let chosen=await probe(false),diag=[chosen.result];if(!chosen.page){chosen=await probe(true);diag.push(chosen.result);}fs.writeFileSync('gateway-out/chrome-context-probe.json',JSON.stringify(diag,null,2));assert.ok(chosen.page,'No native sRGB 2D context');const page=chosen.page;
if(r.operacao==='render')fs.mkdirSync('pixel16-frames',{recursive:false});
try{
 await page.goto('./kit/nz/index.html','scale=1');
 assert.ok(await page.evaluate('document.readyState==="complete"&&window.__ready===true&&RS.story.fps===60&&RS.story.beats.length===6&&Math.abs(window.SHOWCASE.duration-11)<1e-9&&typeof window.nzPixelState==="function"'));
 assert.deepEqual(await page.evaluate('RS.story.pixel'),brief.pixel);
 const context=await page.evaluate('document.getElementById("c").getContext("2d").getContextAttributes()');assert.equal(context.willReadFrequently,true);assert.equal(context.colorSpace,'srgb');
 await page.evaluate(`window.__pxSmall=document.createElement('canvas');window.__pxG=window.__pxSmall.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'});window.__pxFull=document.createElement('canvas');window.__pxF=window.__pxFull.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'});window.__pxSaved=new Map();
 const PALETTE=new Set(['#1a1c2c','#5d275d','#b13e53','#ef7d57','#ffcd75','#a7f070','#38b764','#257179','#29366f','#3b5dc9','#41a6f6','#73eff7','#f4f4f4','#94b0c2','#566c86','#333c57'].map(v=>parseInt(v.slice(1),16)));
 function copy(c,g,source,w,h){c.width=w;c.height=h;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.filter='none';g.globalCompositeOperation='source-over';g.clearRect(0,0,w,h);g.globalCompositeOperation='copy';g.imageSmoothingEnabled=false;g.drawImage(source,0,0,w,h);}
 function grid(raw){let blocks=0;for(let y=0;y<210;y++)for(let x=0;x<144;x++){let k=((5*y)*720+5*x)*4,cl=(raw[k]<<16)|(raw[k+1]<<8)|raw[k+2];if(!PALETTE.has(cl)||raw[k+3]!==255)throw Error('native palette mismatch '+x+','+y);for(let dy=0;dy<5;dy++)for(let dx=0;dx<5;dx++){const j=k+(dy*720+dx)*4;for(let c=0;c<4;c++)if(raw[j+c]!==raw[k+c])throw Error('native 5×5 pixel mismatch '+x+','+y);}blocks++;}return blocks;}
 const same=(a,b)=>a.length===b.length&&a.every((v,k)=>v===b[k]);
 window.__pxCapture=(i,mode)=>{
  window.renderAt(i/60);const c=document.getElementById('c');if(c.width!==720||c.height!==1280)throw Error('native size');
  const jpeg=c.toDataURL('image/jpeg',.95),state=window.nzPixelState(i/60);
  copy(window.__pxSmall,window.__pxG,c,144,256);const x=Math.max(0,Math.min(94,Math.round(state.hero.x-state.camera.x)-20)),y=Math.max(0,Math.min(180,Math.round(state.hero.baseY+state.camera.y)-68));
  const roi=window.__pxG.getImageData(x,y,50,76).data;let luma='';for(let j=0;j<roi.length;j+=4)luma+=String.fromCharCode(Math.round(.299*roi[j]+.587*roi[j+1]+.114*roi[j+2]));
  let exact=null,gridBlocks=0;
  if(mode!=='none'){copy(window.__pxFull,window.__pxF,c,720,1280);const raw=window.__pxF.getImageData(0,0,720,1280).data;gridBlocks=grid(raw);
   if(mode==='save')window.__pxSaved.set(i,{raw,roi});else {const old=window.__pxSaved.get(i);exact={native:same(old.raw,raw),roi:same(old.roi,roi)};}}
  return {jpeg,roi:btoa(luma),state,exact,gridBlocks};
 };
 window.__pxDuplicatePair=(i,j)=>{
  window.renderAt(0);const a=window.__pxCapture(i,'save'),left=window.__pxSaved.get(i);
  window.renderAt(0);const b=window.__pxCapture(j,'save'),right=window.__pxSaved.get(j);
  function diff(x,y,w){let pixels=0,maxChannel=0,minX=w,maxX=-1,minY=10000,maxY=-1;
   for(let k=0;k<x.length;k+=4){let d=0;for(let c=0;c<4;c++)d=Math.max(d,Math.abs(x[k+c]-y[k+c]));if(d){pixels++;maxChannel=Math.max(maxChannel,d);const ix=(k/4)%w,iy=Math.floor(k/4/w);minX=Math.min(minX,ix);maxX=Math.max(maxX,ix);minY=Math.min(minY,iy);maxY=Math.max(maxY,iy);}}
   return {pixels,maxChannel,bbox:pixels?[minX,minY,maxX,maxY]:null};}
  return {a,b,native:diff(left.raw,right.raw,720),heroROI:diff(left.roi,right.roi,50)};
 };true`);
 const hashes=[],rois=[],states=[];let gridBlocks=0;
 for(let i=0;i<660;i++){
  const q=await page.evaluate(`window.__pxCapture(${i},'${set.has(i)?'save':'none'}')`);assert.ok(q.jpeg.startsWith('data:image/jpeg;base64,'));
  const jpg=Buffer.from(q.jpeg.split(',')[1],'base64');if(r.operacao==='render')fs.writeFileSync('pixel16-frames/f'+String(i).padStart(4,'0')+'.jpg',jpg);
  hashes.push(hash(jpg));rois.push(hash(Buffer.from(q.roi,'base64')));states.push(q.state);gridBlocks+=q.gridBlocks;
  if(i%120===0)console.log(i+'/660');
 }
 // On strict rejection, preserve the actual duplicate indices and compare
 // re-seeks of those exact frames; no different state, artificial motion,
 // threshold relaxation, or MP4 encoding. Diagnostic does not mint a receipt.
 if(new Set(hashes).size!==660){
  const groups=new Map();for(let i=0;i<hashes.length;i++){if(!groups.has(hashes[i]))groups.set(hashes[i],[]);groups.get(hashes[i]).push(i);}
  const duplicates=[...groups.values()].filter(g=>g.length>1),diag={frames:hashes.length,unique:new Set(hashes).size,gridBlocks,duplicates,pairs:[]};
  fs.writeFileSync('gateway-out/native-hashes.txt',hashes.join('\n')+'\n');
  fs.writeFileSync('gateway-out/native-states.json',JSON.stringify(states));
  const save=()=>fs.writeFileSync('gateway-out/pixel16-duplicate-diagnostics.json',JSON.stringify(diag,null,2)+'\n');
  save();console.log('Duplicate native JPEG groups',JSON.stringify(duplicates));
  for(const group of duplicates)for(const j of group.slice(1)){
   const i=group[0],q=await page.evaluate(`window.__pxDuplicatePair(${i},${j})`);
   const ha=hash(Buffer.from(q.a.jpeg.split(',')[1],'base64')),hb=hash(Buffer.from(q.b.jpeg.split(',')[1],'base64'));
   const row={i,j,sourceHash:hashes[i],sourceROIEqual:rois[i]===rois[j],replayAExact:ha===hashes[i],replayBExact:hb===hashes[j],native:q.native,heroROI:q.heroROI,poseA:states[i],poseB:states[j]};
   diag.pairs.push(row);save();console.log('Duplicate comparison',JSON.stringify(row));
  }
 }
 assert.equal(new Set(hashes).size,660,'Strict native JPEG uniqueness, see duplicate diagnostic if rejected');assert.equal(new Set(states.map(x=>hash(JSON.stringify(x)))).size,660);
 assert.equal(hash(JSON.stringify(states.map(x=>hash(JSON.stringify(x))))),r.check_nativo_estados.selected.state_sha256,'actual browser state differs from Node preflight');
 assert.equal(gridBlocks,10*144*210);
 let moving=0,maxStatic=0,st=0;for(let i=1;i<660;i++){if(rois[i]!==rois[i-1]){moving++;st=0}else {st++;maxStatic=Math.max(maxStatic,st)}}
 assert.ok(moving>=300&&maxStatic<=30,'hero ROI stall: '+moving+'/'+maxStatic);
 for(const i of seeks){await page.evaluate('window.renderAt(0)');const q=await page.evaluate(`window.__pxCapture(${i},'compare')`);assert.deepEqual(q.exact,{native:true,roi:true},'RGBA seek '+i);assert.equal(q.gridBlocks,144*210);assert.equal(hash(Buffer.from(q.jpeg.split(',')[1],'base64')),hashes[i],'JPEG seek '+i);assert.equal(hash(Buffer.from(q.roi,'base64')),rois[i],'ROI seek '+i);assert.deepEqual(q.state,states[i],'state seek '+i);}
 r.check_nativo_browser={samples:660,unique:660,seek_pass:10,geometry_changed:moving,max_static_frames:maxStatic,pixel_grid_checks:10,pixel_grid_blocks:gridBlocks,native_1to1_rgba_seek_exact:10,scaled_roi_rgba_seek_exact:10,source_frame_list_sha256:hash(hashes.join('\n')),state_sha256:hash(JSON.stringify(states.map(x=>hash(JSON.stringify(x))))),native_states_sha256:hash(JSON.stringify(states)),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,origin_sha256:r.origem_sha256_declarado,context_sha256:r.context_sha256,index_sha256:r.index_sha256,runtime_brief_sha256:r.runtime_brief_sha256,canvas_readback_context:true,chrome_backend:chosen.result.gpu?'default-angle':'swiftshader',chrome_product:chosen.result.product};
 fs.writeFileSync('gateway-out/native-hashes.txt',hashes.join('\n')+'\n');fs.writeFileSync('gateway-out/native-states.json',JSON.stringify(states));fs.writeFileSync(rp,JSON.stringify(r,null,2)+'\n');console.log('Pixel16 native: 660/660, 10 exact RGBA and 5×5 grid seeks, hero ROI '+moving+'/659');
}finally{await page.close();}

