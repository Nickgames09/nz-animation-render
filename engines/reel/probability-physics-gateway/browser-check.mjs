import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex'),receipt='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(receipt,'utf8'));
assert.equal(r.motor,'reel-skills-probability-physics');assert.equal(r.estado,'state_checked');assert.equal(r.frames,570);
for(const [file,key] of [['config.json','config_sha256'],['story.js','sha256_fonte_adaptada'],['brief.json','sha256_brief_canonica'],['request.json','sha256_envelope_canonico'],['context.js','context_sha256']])assert.equal(hash(fs.readFileSync('probability-physics-stage/'+file)),r[key]);
assert.equal(hash(fs.readFileSync('kit/nz/story.js')),r.sha256_fonte_adaptada);assert.equal(hash(fs.readFileSync('kit/nz/brief.js')),r.runtime_brief_sha256);
assert.equal(hash(fs.readFileSync('kit/nz/context.js')),r.context_sha256);assert.equal(hash(fs.readFileSync('kit/nz/index.html')),r.index_sha256);
const brief=JSON.parse(fs.readFileSync('probability-physics-stage/brief.json','utf8'));
function reset(canvas,g,source,w,h,smooth){
 canvas.width=w;canvas.height=h;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.filter='none';g.shadowBlur=0;g.shadowOffsetX=0;g.shadowOffsetY=0;
 g.imageSmoothingEnabled=smooth;g.imageSmoothingQuality='low';g.globalCompositeOperation='copy';g.drawImage(source,0,0,w,h);
}
function same(a,b){if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true;}
const page=await openPage('./kit/nz/index.html',{size:[720,1280],query:'scale=1'});
try{
 assert.ok(await page.evaluate('document.readyState==="complete"&&window.__ready===true&&RS.story.fps===60&&RS.story.beats.length===6&&Math.abs(window.SHOWCASE.duration-9.5)<1e-9&&typeof window.nzProbabilityState==="function"'));
 assert.deepEqual(await page.evaluate('RS.story.probability'),brief.probability);
 const context=await page.evaluate('({readback:document.getElementById("c").getContext("2d").getContextAttributes().willReadFrequently,created:window.__probReadbackContexts})');assert.equal(context.readback,true);assert.ok(Number.isInteger(context.created)&&context.created>=1);
 const seeks=Array.from({length:10},(_,i)=>Math.round(569*i/9)).reverse(),set=new Set(seeks);
 await page.evaluate(`window.__probabilityReset=${reset.toString()};window.__probabilitySame=${same.toString()};
 window.__probabilitySmall=document.createElement('canvas');window.__probabilityG=window.__probabilitySmall.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'});
 window.__probabilityFull=document.createElement('canvas');window.__probabilityF=window.__probabilityFull.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'});
 window.__probabilitySaved=new Map();
 window.__probabilityCapture=(i,mode)=>{
  window.renderAt(i/60);const c=document.getElementById('c');
  if(c.width!==720||c.height!==1280)throw Error('native size changed');
  const jpeg=c.toDataURL('image/jpeg',.95);
  window.__probabilityReset(window.__probabilitySmall,window.__probabilityG,c,180,320,true);
  const roi=window.__probabilityG.getImageData(18,44,144,185).data;
  let luma='';for(let j=0;j<roi.length;j+=4)luma+=String.fromCharCode(Math.round(.299*roi[j]+.587*roi[j+1]+.114*roi[j+2]));
  let exact=null;
  if(mode!=='none'){
   window.__probabilityReset(window.__probabilityFull,window.__probabilityF,c,720,1280,false);const raw=window.__probabilityF.getImageData(0,0,720,1280).data;
   if(mode==='save')window.__probabilitySaved.set(i,{raw,roi});
   else {const a=window.__probabilitySaved.get(i);exact={native:window.__probabilitySame(a.raw,raw),roi:window.__probabilitySame(a.roi,roi)};}
  }
  return {jpeg,roi:btoa(luma),state:window.nzProbabilityState(i/60),exact};
 };true`);
 const hashes=[],roi=[],lumas=[],states=[];
 for(let i=0;i<570;i++){
  const c=await page.evaluate(`window.__probabilityCapture(${i},'${set.has(i)?'save':'none'}')`);
  assert.ok(c.jpeg.startsWith('data:image/jpeg;base64,'));hashes.push(hash(Buffer.from(c.jpeg.split(',')[1],'base64')));const l=Buffer.from(c.roi,'base64');roi.push(hash(l));lumas.push(l);states.push(c.state);
 }
 const seen=new Map(),duplicates=[];for(let i=0;i<hashes.length;i++){if(seen.has(hashes[i]))duplicates.push({a:seen.get(hashes[i]),b:i,stateA:states[seen.get(hashes[i])],stateB:states[i]});else seen.set(hashes[i],i);} console.log('Actual repeated native JPEG pairs '+JSON.stringify(duplicates));
 assert.equal(new Set(hashes).size,570);assert.equal(new Set(states.map(x=>JSON.stringify(x))).size,570);
 const moving=roi.slice(1).filter((x,i)=>x!==roi[i]).length;
 console.log('Probability Physics principal ROI changed pairs',moving,'/569');
 assert.ok(moving>=500,'insufficient movement in physical board ROI');
 let streak=0,maxStatic=0;for(let i=1;i<roi.length;i++){streak=roi[i]===roi[i-1]?streak+1:0;maxStatic=Math.max(maxStatic,streak);}assert(maxStatic<39);
 let minRatio=1;for(let i=0;i+39<570;i+=24){const a=lumas[i],b=lumas[i+39];let changed=0;for(let j=0;j<a.length;j++)if(Math.abs(a[j]-b[j])>12)changed++;minRatio=Math.min(minRatio,changed/a.length);}assert(minRatio>.002,'0.65s board movement');
 assert.ok(states.every(s=>Array.isArray(s.positions)&&s.positions.length===20&&s.positions.every(p=>p===null||(p.length===2&&p.every(Number.isFinite)))&&s.bins.length===7&&Object.values(s.camera).every(Number.isFinite)));
 const quant=x=>JSON.stringify(x,(_,v)=>typeof v==='number'?Math.round(v*1e6)/1e6:v);const actualStateSha=hash(states.map(quant).join('\n'));assert.equal(actualStateSha,r.check_nativo_estados.selected.state_sha256,'browser and native trajectory state mismatch');
 for(const i of seeks){
  await page.evaluate('window.renderAt(0)');const c=await page.evaluate(`window.__probabilityCapture(${i},'compare')`);
  assert.deepEqual(c.exact,{native:true,roi:true});assert.equal(hash(Buffer.from(c.jpeg.split(',')[1],'base64')),hashes[i]);assert.equal(hash(Buffer.from(c.roi,'base64')),roi[i]);assert.deepEqual(c.state,states[i]);
 }
 r.check_nativo_browser={samples:570,unique:570,seek_pass:10,board_changed:moving,max_static_frames:maxStatic,board_lag_min_ratio:minRatio,state_sha256:actualStateSha,native_1to1_rgba_seek_exact:10,scaled_roi_rgba_seek_exact:10,source_frame_list_sha256:hash(hashes.join('\n')),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,origin_sha256:r.origem_sha256_declarado,context_sha256:r.context_sha256,index_sha256:r.index_sha256,runtime_brief_sha256:r.runtime_brief_sha256,canvas_readback_context:context.readback,canvas_contexts:context.created};
 fs.writeFileSync(receipt,JSON.stringify(r,null,2)+'\n');console.log('Probability Physics native check PASS: 570 JPEG unique, 10 exact seeks, board pairs',moving);
}finally{await page.close();}
