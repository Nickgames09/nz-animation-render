import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex'),receipt='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(receipt,'utf8'));
assert.equal(r.motor,'reel-skills-math-manim');assert.equal(r.estado,'state_checked');assert.equal(r.frames,576);
for(const [file,key] of [['config.json','config_sha256'],['story.js','sha256_fonte_adaptada'],['brief.json','sha256_brief_canonica'],['request.json','sha256_envelope_canonico']])assert.equal(hash(fs.readFileSync('math-manim-stage/'+file)),r[key]);
assert.equal(hash(fs.readFileSync('kit/nz/story.js')),r.sha256_fonte_adaptada);
const brief=JSON.parse(fs.readFileSync('math-manim-stage/brief.json','utf8'));
function reset(canvas,g,source,w,h,smooth){
 canvas.width=w;canvas.height=h;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.filter='none';g.shadowBlur=0;g.shadowOffsetX=0;g.shadowOffsetY=0;
 g.imageSmoothingEnabled=smooth;g.imageSmoothingQuality='low';g.globalCompositeOperation='copy';g.drawImage(source,0,0,w,h);
}
function same(a,b){if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true;}
function diff(a,b,w,h){if(a.length!==b.length)throw Error('shape mismatch');let pixels=0,channels=0,maximum=0,sum=0,minX=w,minY=h,maxX=-1,maxY=-1,first=null;for(let i=0;i<a.length;i+=4){let changed=false;for(let k=0;k<4;k++){const d=Math.abs(a[i+k]-b[i+k]);if(d){changed=true;channels++;sum+=d;maximum=Math.max(maximum,d)}}if(changed){pixels++;const x=(i/4)%w,y=Math.floor(i/4/w);minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);if(first===null)first={x,y,previous:Array.from(a.slice(i,i+4)),current:Array.from(b.slice(i,i+4))}}}return {pixels,channels,maximum,mae:sum/a.length,bbox:pixels?[minX,minY,maxX,maxY]:null,first};}
function preferReadbackContexts(){
 const native=HTMLCanvasElement.prototype.getContext;
 const seen=new WeakSet();window.__mathReadbackContexts=0;
 HTMLCanvasElement.prototype.getContext=function(type,options){
  const result=native.call(this,type,type==='2d'?{...(options||{}),willReadFrequently:true}:options);
  if(type==='2d'&&result&&!seen.has(result)){seen.add(result);window.__mathReadbackContexts++;}
  return result;
 };
}
async function exercise(variant){
const page=await openPage(null,{size:[720,1280]});
try{
 if(variant)await page.send('Page.addScriptToEvaluateOnNewDocument',{source:'('+preferReadbackContexts.toString()+')()'});
 await page.goto('./kit/nz/index.html','scale=1');
 assert.ok(await page.evaluate('document.readyState==="complete"&&window.__ready===true&&RS.story.fps===60&&RS.story.beats.length===6&&Math.abs(window.SHOWCASE.duration-9.6)<1e-9&&typeof window.nzAreaState==="function"'));
 assert.deepEqual(await page.evaluate('RS.story.area'),brief.area);
 const attrs=await page.evaluate(`({willReadFrequently:document.getElementById('c').getContext('2d').getContextAttributes().willReadFrequently,created:window.__mathReadbackContexts||0})`);
 if(variant)assert.equal(attrs.willReadFrequently,true);else assert.notEqual(attrs.willReadFrequently,true);
 const seeks=Array.from({length:10},(_,i)=>Math.round(575*i/9)).reverse(),set=new Set(seeks);
 await page.evaluate(`window.__mathReset=${reset.toString()};window.__mathSame=${same.toString()};window.__mathDiff=${diff.toString()};
 window.__mathSmall=document.createElement('canvas');window.__mathG=window.__mathSmall.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'});
 window.__mathFull=document.createElement('canvas');window.__mathF=window.__mathFull.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'});
 window.__mathSaved=new Map();
 window.__mathCapture=(i,mode)=>{
  window.renderAt(i/60);const c=document.getElementById('c');
  if(c.width!==720||c.height!==1280)throw Error('native size changed');
  const jpeg=c.toDataURL('image/jpeg',.95);
  window.__mathReset(window.__mathSmall,window.__mathG,c,180,320,true);
  const roi=window.__mathG.getImageData(20,90,150,155).data;
  let luma='';for(let j=0;j<roi.length;j+=4)luma+=String.fromCharCode(Math.round(.299*roi[j]+.587*roi[j+1]+.114*roi[j+2]));
  let exact=null;
  if(mode!=='none'){
   window.__mathReset(window.__mathFull,window.__mathF,c,720,1280,false);const raw=window.__mathF.getImageData(0,0,720,1280).data;
   if(mode==='save')window.__mathSaved.set(i,{raw,roi});
   else {const a=window.__mathSaved.get(i);exact={native:window.__mathSame(a.raw,raw),roi:window.__mathSame(a.roi,roi),nativeDiff:window.__mathDiff(a.raw,raw,720,1280),roiDiff:window.__mathDiff(a.roi,roi,150,155)};}
  }
  return {jpeg,roi:btoa(luma),state:window.nzAreaState(i/60),exact};
 };true`);
 const hashes=[],roi=[],states=[];
 for(let i=0;i<576;i++){
  const c=await page.evaluate(`window.__mathCapture(${i},'${set.has(i)?'save':'none'}')`);
  assert.ok(c.jpeg.startsWith('data:image/jpeg;base64,'));hashes.push(hash(Buffer.from(c.jpeg.split(',')[1],'base64')));roi.push(hash(Buffer.from(c.roi,'base64')));states.push(c.state);
 }
 assert.equal(new Set(hashes).size,576);assert.equal(new Set(states.map(x=>JSON.stringify(x))).size,576);
 const moving=roi.slice(166,466).filter((x,i)=>x!==roi[165+i]).length;
 console.log('Math principal ROI changed pairs during wedge motion',moving,'/300');
 assert.ok(moving>=240,'insufficient movement in principal geometry ROI');
 assert.equal(states[0].pose.x,0);assert.equal(states.at(-1).pose.x,brief.area.base);assert.equal(states.at(-1).pose.y,0);
 const diagnostic={schema:1,motor:r.motor,variant:variant?'cpu-readback':'native-control',contextAttrs:attrs,kind:'context-hypothesis-only',stateHash:hash(JSON.stringify(states)),geometryChanged:moving,frames:576,uniqueJpeg:new Set(hashes).size,seek:[],direct:null,publication:false,render:false};
 const pack=(i,c)=>({exact:c.exact,jpegEqual:hash(Buffer.from(c.jpeg.split(',')[1],'base64'))===hashes[i],roiLumaEqual:hash(Buffer.from(c.roi,'base64'))===roi[i],stateEqual:JSON.stringify(c.state)===JSON.stringify(states[i])});
 // Reproduce the original reset/seek sequence before reading source pixels directly.
 for(const i of seeks){
  await page.evaluate('window.renderAt(0)');const c=await page.evaluate(`window.__mathCapture(${i},'compare')`);
  diagnostic.seek.push({frame:i,first:pack(i,c)});
 }
 const failing=diagnostic.seek.filter(z=>!z.first.exact.native||!z.first.exact.roi||!z.first.jpegEqual||!z.first.roiLumaEqual||!z.first.stateEqual);
 const target=[];for(let rep=0;rep<5;rep++){for(const j of [575,511]){await page.evaluate('window.renderAt(0)');await page.evaluate(`window.__mathCapture(${j},'compare')`);}await page.evaluate('window.renderAt(0)');const c=await page.evaluate(`window.__mathCapture(447,'compare')`);target.push({rep,...pack(447,c)});}diagnostic.target=target;
 // A separate trace after the unchanged sequence distinguishes repeated capture from reset/seek.
 if(failing.length){
  const i=failing[0].frame;
  await page.evaluate('window.renderAt(0)');
  const repeat1=await page.evaluate(`window.__mathCapture(${i},'compare')`);
  const repeat2=await page.evaluate(`window.__mathCapture(${i},'compare')`);
  await page.evaluate('window.renderAt(0)');
  const resetRepeat=await page.evaluate(`window.__mathCapture(${i},'compare')`);
  diagnostic.repetition={frame:i,first:pack(i,repeat1),immediate:pack(i,repeat2),reset:pack(i,resetRepeat)};
  diagnostic.direct=await page.evaluate(`(()=>{
   const i=${i},c=document.getElementById('c'),g=c.getContext('2d');
   const capture=()=>{window.renderAt(i/60);return g.getImageData(0,0,720,1280).data};
   window.renderAt(0);const a=capture();const b=capture();window.renderAt(0);const d=capture();
   window.__mathReset(window.__mathFull,window.__mathF,c,720,1280,false);
   const scratch=window.__mathF.getImageData(0,0,720,1280).data;
   return {frame:i,immediate:window.__mathDiff(a,b,720,1280),reset:window.__mathDiff(a,d,720,1280),scratchVsDirect:window.__mathDiff(scratch,d,720,1280),baselineVsDirect:window.__mathDiff(window.__mathSaved.get(i).raw,d,720,1280)};
  })()`);
 }
 diagnostic.strictSeekPass=failing.length===0;diagnostic.failureFrames=failing.map(z=>z.frame);
 diagnostic.targetPass=target.every(z=>z.exact.native&&z.exact.roi&&z.jpegEqual&&z.roiLumaEqual&&z.stateEqual);
 const snapshots=await page.evaluate(`(()=>{
  function base64(bytes){let chunks=[];for(let i=0;i<bytes.length;i+=32768)chunks.push(String.fromCharCode(...bytes.subarray(i,i+32768)));return btoa(chunks.join(''));}
  return [...window.__mathSaved.entries()].map(([i,b])=>({i,roi:base64(b.roi),native:i===447?base64(b.raw):null}));
 })()`);
 return {diagnostic,snapshots};
}finally{await page.close();}}
const control=await exercise(false);fs.writeFileSync('gateway-out/math-context-control.json',JSON.stringify(control.diagnostic,null,2)+'\n');
const variant=await exercise(true);fs.writeFileSync('gateway-out/math-context-variant.json',JSON.stringify(variant.diagnostic,null,2)+'\n');
const vs=new Map(variant.snapshots.map(x=>[x.i,x]));
const visual=control.snapshots.map(x=>{const y=vs.get(x.i);return {i:x.i,roi:diff(Buffer.from(x.roi,'base64'),Buffer.from(y.roi,'base64'),150,155),native:x.native?diff(Buffer.from(x.native,'base64'),Buffer.from(y.native,'base64'),720,1280):null};});
const summary={diagnosticOnly:true,render:false,publication:false,control:{failureFrames:control.diagnostic.failureFrames,targetPass:control.diagnostic.targetPass,contextAttrs:control.diagnostic.contextAttrs},variant:{failureFrames:variant.diagnostic.failureFrames,targetPass:variant.diagnostic.targetPass,contextAttrs:variant.diagnostic.contextAttrs},statesEqual:control.diagnostic.stateHash===variant.diagnostic.stateHash,visualComparison:visual};
fs.writeFileSync('gateway-out/math-context-hypothesis.json',JSON.stringify(summary,null,2)+'\n');console.log('Math context hypothesis',JSON.stringify(summary));
