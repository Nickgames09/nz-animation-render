import fs from 'node:fs';import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex'),receipt='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(receipt,'utf8'));
assert.equal(r.motor,'reel-skills-map-route');assert.equal(r.estado,'state_checked');assert.equal(r.frames,576);
for(const [file,key] of [['config.json','config_sha256'],['story.js','sha256_fonte_adaptada'],['brief.json','sha256_brief_canonica'],['request.json','sha256_envelope_canonico']])assert.equal(hash(fs.readFileSync('map-route-stage/'+file)),r[key]);
assert.equal(hash(fs.readFileSync('kit/nz/story.js')),r.sha256_fonte_adaptada);
const brief=JSON.parse(fs.readFileSync('map-route-stage/brief.json','utf8'));
function resetReadback(canvas,g,source,w,h,smooth){
 // Only scratch measurement, never the source/renderAt canvas.
 canvas.width=w;canvas.height=h;
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.filter='none';g.shadowBlur=0;
 g.shadowOffsetX=0;g.shadowOffsetY=0;g.imageSmoothingEnabled=smooth;g.imageSmoothingQuality='low';
 g.globalCompositeOperation='source-over';g.clearRect(0,0,w,h);
 g.globalCompositeOperation='copy';g.drawImage(source,0,0,w,h);
}
function pixelDiff(before,after,width){
 if(before.length!==after.length||before.length%4!==0)throw Error('RGBA length mismatch');
 let changed_pixels=0,changed_channels=0,max_abs=0,first=null;
 const alpha_before={min:255,max:0,nonopaque:0},alpha_after={min:255,max:0,nonopaque:0};
 for(let p=0;p<before.length;p+=4){
  for(const [data,alpha] of [[before,alpha_before],[after,alpha_after]]){const a=data[p+3];alpha.min=Math.min(alpha.min,a);alpha.max=Math.max(alpha.max,a);alpha.nonopaque+=Number(a!==255);}
  let changed=false;for(let c=0;c<4;c++){let d=Math.abs(before[p+c]-after[p+c]);if(d){changed_channels++;changed=true;max_abs=Math.max(max_abs,d);}}
  if(changed){changed_pixels++;if(!first)first={x:(p/4)%width,y:Math.floor(p/4/width),before:Array.from(before.slice(p,p+4)),after:Array.from(after.slice(p,p+4))};}
 }
 return {changed_pixels,changed_channels,max_abs,alpha_before,alpha_after,first};
}
const page=await openPage('./kit/nz/index.html',{size:[720,1280],query:'scale=1'});
try{
 assert.ok(await page.evaluate('document.readyState==="complete"&&window.__ready===true&&typeof RS==="object"&&RS.story.beats.length===6&&RS.story.fps===60&&Math.abs(window.SHOWCASE.duration-9.6)<1e-9&&typeof window.nzRoutePose==="function"'));
 assert.deepEqual(await page.evaluate('RS.story.route'),brief.route);
 const seeks=Array.from({length:10},(_,i)=>Math.round(575*i/9)).reverse(),seekSet=new Set(seeks);
 await page.evaluate(`window.__nzReset=${resetReadback.toString()};window.__nzPixelDiff=${pixelDiff.toString()};
 window.__nzSmall=document.createElement('canvas');window.__nzSmall.width=180;window.__nzSmall.height=320;
 window.__nzG=window.__nzSmall.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'});
 window.__nzFull=document.createElement('canvas');window.__nzFull.width=720;window.__nzFull.height=1280;
 window.__nzFullG=window.__nzFull.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'});
 window.__nzSaved=new Map();
 window.__nzCapture=(i,mode)=>{
  window.renderAt(i/60);const c=document.getElementById('c');
  if(c.width!==720||c.height!==1280)throw Error('native canvas size changed');
  const jpeg=c.toDataURL('image/jpeg',.95);
  window.__nzReset(window.__nzSmall,window.__nzG,c,180,320,true);
  const d=window.__nzG.getImageData(18,70,144,136).data;let v='';
  for(let j=0;j<d.length;j+=4)v+=String.fromCharCode(Math.round(.299*d[j]+.587*d[j+1]+.114*d[j+2]));
  let diff=null;
  if(mode==='save'||mode==='compare'){
   // Native-sized 1:1 scratch copy for exact RGBA diagnosis (no downsampling).
   window.__nzReset(window.__nzFull,window.__nzFullG,c,720,1280,false);
   const raw=window.__nzFullG.getImageData(0,0,720,1280).data;
   if(mode==='save')window.__nzSaved.set(i,{raw,roi:d});
   else {const previous=window.__nzSaved.get(i);if(!previous)throw Error('seek baseline absent');diff={native_1to1:window.__nzPixelDiff(previous.raw,raw,720),scaled_roi:window.__nzPixelDiff(previous.roi,d,144)};}
  }
  return {jpeg,roi:btoa(v),pose:window.nzRoutePose(i/60),diff};
 };true`);
 console.log('Map Route diagnostic scratch context',JSON.stringify(await page.evaluate('({roi:window.__nzG.getContextAttributes(),native:window.__nzFullG.getContextAttributes()})')));
 const hashes=[],roiHashes=[],states=[];
 for(let i=0;i<576;i++){const x=await page.evaluate(`window.__nzCapture(${i},'${seekSet.has(i)?'save':'none'}')`);assert.ok(x.jpeg.startsWith('data:image/jpeg;base64,'));hashes.push(hash(Buffer.from(x.jpeg.split(',')[1],'base64')));roiHashes.push(hash(Buffer.from(x.roi,'base64')));states.push(x.pose);}
 assert.equal(new Set(hashes).size,576);
 const map_changed=roiHashes.slice(1).filter((h,i)=>h!==roiHashes[i]).length;assert.equal(map_changed,575);
 assert.deepEqual(states[0].pos,[140,brief.route.inicio_y]);assert.deepEqual(states.at(-1).pos,[560,brief.route.fim_y]);
 for(let i=1;i<576;i++){assert.ok(states[i].q>states[i-1].q);assert.ok(Math.hypot(states[i].pos[0]-states[i-1].pos[0],states[i].pos[1]-states[i-1].pos[1])>0);}
 for(const i of seeks){
  await page.evaluate('window.renderAt(0)');const x=await page.evaluate(`window.__nzCapture(${i},'compare')`);
  const jpegHash=hash(Buffer.from(x.jpeg.split(',')[1],'base64')),roiHash=hash(Buffer.from(x.roi,'base64')),poseEqual=JSON.stringify(x.pose)===JSON.stringify(states[i]);
  assert.ok(x.diff&&x.diff.native_1to1&&x.diff.scaled_roi,'seek RGBA diagnostic absent');
  const diag={frame:i,jpeg_equal:jpegHash===hashes[i],roi_equal:roiHash===roiHashes[i],pose_equal:poseEqual,roi_rect:[18,70,144,136],...x.diff};
  console.log('Map Route reverse seek',JSON.stringify(diag));
  assert.equal(jpegHash,hashes[i],`JPEG differs at seek frame ${i}`);
  assert.equal(roiHash,roiHashes[i],`ROI luma differs at seek frame ${i}`);
  assert.equal(x.diff.native_1to1.changed_pixels,0,`native RGBA copy differs at seek frame ${i}`);
  assert.equal(x.diff.scaled_roi.changed_pixels,0,`scaled ROI RGBA differs at seek frame ${i}`);
  assert.deepEqual(x.pose,states[i],`pose differs at seek frame ${i}`);
 }
 r.check_nativo_browser={samples:576,unique:576,seek_pass:10,map_changed,native_1to1_rgba_seek_exact:10,scaled_roi_rgba_seek_exact:10,source_frame_list_sha256:hash(hashes.join('\n')),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,origin_sha256:r.origem_sha256_declarado};
 fs.writeFileSync(receipt,JSON.stringify(r,null,2)+'\n');console.log('Map Route native browser: 576 unique samples, 575 map pairs, 10 reverse seeks');
}finally{await page.close()}

