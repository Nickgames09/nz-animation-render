import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');assert.equal(process.env.RUNNER_OS,'Linux');assert.equal(process.env.GITHUB_REPOSITORY,'Nickgames09/nz-animation-render');
const hash=x=>createHash('sha256').update(x).digest('hex'),rp='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(rp,'utf8'));
assert.equal(r.motor,'reel-skills-collage-annotated');assert.equal(r.estado,'state_checked');assert.equal(r.kit_checkout,true);assert.equal(r.frames,576);assert.ok(['check','render'].includes(r.operacao));
for(const [f,k] of [['config.json','config_sha256'],['story.js','sha256_fonte_adaptada'],['brief.json','sha256_brief_canonica'],['request.json','sha256_envelope_canonico'],['context.js','context_sha256']])assert.equal(hash(fs.readFileSync('collage-annotated-stage/'+f)),r[k]);
for(const [f,k] of [['story.js','sha256_fonte_adaptada'],['context.js','context_sha256'],['index.html','index_sha256'],['brief.js','runtime_brief_sha256']])assert.equal(hash(fs.readFileSync('kit/nz/'+f)),r[k]);
const brief=JSON.parse(fs.readFileSync('collage-annotated-stage/brief.json','utf8'));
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
if(r.operacao==='render')fs.mkdirSync('collage-annotated-frames',{recursive:false});
else assert.ok(!fs.existsSync('collage-annotated-frames'));
try{
 await page.goto('./kit/nz/index.html','scale=1');
 assert.ok(await page.evaluate('document.readyState==="complete"&&window.__ready===true&&RS.story.fps===60&&RS.story.beats.length===6&&Math.abs(window.SHOWCASE.duration-9.6)<1e-9&&typeof window.nzCollageState==="function"'));
 assert.deepEqual(await page.evaluate('RS.story.collage'),brief.collage);
 const ctx=await page.evaluate('document.getElementById("c").getContext("2d").getContextAttributes()');assert.equal(ctx.willReadFrequently,true);assert.equal(ctx.colorSpace,'srgb');
 const seeks=Array.from({length:10},(_,i)=>Math.round(575*i/9)).reverse(),set=new Set(seeks);
 await page.evaluate(`window.__collageSmall=document.createElement('canvas');__collageSmall.width=180;__collageSmall.height=320;window.__collageG=__collageSmall.getContext('2d',{willReadFrequently:true});window.__collageSaved=new Map();
 window.__collageCapture=(i,mode)=>{
  window.renderAt(i/60);const c=document.getElementById('c');if(c.width!==720||c.height!==1280)throw Error('native size changed');
  const jpeg=c.toDataURL('image/jpeg',.95),state=window.nzCollageState(i/60);
  __collageG.globalCompositeOperation='copy';__collageG.imageSmoothingEnabled=true;__collageG.drawImage(c,0,0,180,320);
  const roi=__collageG.getImageData(8,58,164,182).data;let lum='';for(let j=0;j<roi.length;j+=4)lum+=String.fromCharCode(Math.round(.299*roi[j]+.587*roi[j+1]+.114*roi[j+2]));
  let exact=null;
  if(mode!=='none'){const raw=c.getContext('2d').getImageData(0,0,720,1280).data;const same=(a,b)=>a.length===b.length&&a.every((v,k)=>v===b[k]);
   if(mode==='save')__collageSaved.set(i,{raw,roi});else{const prev=__collageSaved.get(i);exact={native:same(prev.raw,raw),roi:same(prev.roi,roi)};}}
  const m=window.nzCollageMeasure(),[x,y,x2,y2]=m.chip,cg=c.getContext('2d'),a=cg.getImageData(Math.ceil(x+2),Math.ceil(y+2),Math.floor(x2-x-4),Math.floor(y2-y-4)).data;
  let dark=0,bright=0;for(let j=0;j<a.length;j+=4){const l=.299*a[j]+.587*a[j+1]+.114*a[j+2];dark+=l<80;bright+=l>180;}
  return {jpeg,roi:btoa(lum),state,measure:m,contrast:{dark:dark/(a.length/4),bright:bright/(a.length/4)},exact};
 };true`);
 const hashes=[],rois=[],states=[],measurements=[];let minStep=Infinity,maxStep=0,contacts=0,minBright=1,minDark=1,minSeparation=Infinity,minMargin=Infinity;
 for(let i=0;i<576;i++){
  const a=await page.evaluate(`window.__collageCapture(${i},'${set.has(i)?'save':'none'}')`);assert.ok(a.jpeg.startsWith('data:image/jpeg;base64,'));
  const jpg=Buffer.from(a.jpeg.split(',')[1],'base64');if(r.operacao==='render')fs.writeFileSync('collage-annotated-frames/f'+String(i).padStart(4,'0')+'.jpg',jpg,{flag:'wx'});
  hashes.push(hash(jpg));rois.push(Buffer.from(a.roi,'base64'));states.push(a.state);
  const st=a.state,local=r.check_nativo_estados.cases.find(q=>q.perfil===brief.collage.perfil),b=st.detector,m=a.measure;
  assert.ok(local&&st.speed>0&&Math.abs(st.speed-(st.V0+st.ACC*i/60))<1e-9&&Math.abs(st.rot-(st.s-st.S0)/st.R)<1e-8&&st.center[0]-135>=0&&st.center[0]+135<=720);
  assert.ok(b[0]>=7&&b[1]>=49&&b[2]<=713&&b[3]<=1273&&m.label===st.label&&m.width>20&&m.width<=280&&m.chip[0]>=16&&m.chip[2]<=704&&m.chip[1]>=0&&m.chip[3]<=b[1]-8+1e-8);
  assert.ok(a.contrast.dark>.5&&a.contrast.bright>.01);minDark=Math.min(minDark,a.contrast.dark);minBright=Math.min(minBright,a.contrast.bright);
  for(const w of st.wheels){const [cx,cy]=w.c,[x,y]=w.contact;assert.ok(Math.abs(Math.hypot(cx-x,cy-y)-st.R)<1e-8&&Math.abs((cx-x)*st.ux+(cy-y)*st.uy)<1e-8&&Math.abs((x-st.start[0])*st.uy-(y-st.start[1])*st.ux)<1e-8&&w.s>=0&&w.s<=st.len);contacts++;const margin=Math.min(cx-st.R-b[0],cy-st.R-b[1],b[2]-cx-st.R,b[3]-cy-st.R);assert.ok(margin>=9);minMargin=Math.min(minMargin,margin);}
  const sep=Math.hypot(st.wheels[0].c[0]-st.wheels[1].c[0],st.wheels[0].c[1]-st.wheels[1].c[1])-2*st.R;assert.ok(sep>=20);minSeparation=Math.min(minSeparation,sep);
  if(i){const old=states[i-1],d=Math.hypot(st.base[0]-old.base[0],st.base[1]-old.base[1]);assert.ok(d>0&&d<1.5&&Math.abs(d-(st.rot-old.rot)*st.R)<1e-8);minStep=Math.min(minStep,d);maxStep=Math.max(maxStep,d);}
  function equalLocal(a,b){if(typeof a==='number')return typeof b==='number'&&Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-8;if(typeof a==='string')return a===b;if(Array.isArray(a))return Array.isArray(b)&&a.length===b.length&&a.every((v,j)=>equalLocal(v,b[j]));return a&&b&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>equalLocal(a[k],b[k]));}
  if(set.has(i)){const q=local.seek_states.find(z=>z.f===i);assert.ok(q&&equalLocal(q.state,st));}
  measurements.push(m);
  if(i%120===0)console.log(i+'/576');
 }
 assert.equal(new Set(hashes).size,576);assert.equal(new Set(states.map(s=>JSON.stringify(s))).size,576);
 const moving=rois.slice(1).filter((a,i)=>!a.equals(rois[i])).length;assert.ok(moving>=550);
 const mad=(a,b)=>a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length;
 const lag=rois.slice(30).map((a,i)=>mad(a,rois[i]));assert.equal(lag.length,546);assert.ok(Math.min(...lag)>.05);
 for(const i of seeks){await page.evaluate('window.renderAt(0)');const a=await page.evaluate(`window.__collageCapture(${i},'compare')`);assert.deepEqual(a.exact,{native:true,roi:true});assert.equal(hash(Buffer.from(a.jpeg.split(',')[1],'base64')),hashes[i]);assert.ok(Buffer.from(a.roi,'base64').equals(rois[i]));assert.deepEqual(a.state,states[i]);assert.deepEqual(a.measure,measurements[i]);}
 r.check_nativo_browser={samples:576,unique:576,seek_pass:10,geometry_changed:moving,physical_lag_samples:546,physical_lag_min:Math.min(...lag),physical_samples:575,minStep,maxStep,contacts,minSeparation,minMargin,annotation_checks:576,minBright,minDark,native_1to1_rgba_seek_exact:10,scaled_roi_rgba_seek_exact:10,canvas_readback_context:true,chrome_backend:chosen.gpu?'default-angle':'swiftshader',chrome_product:chosen.product,source_frame_list_sha256:hash(hashes.join('\n')),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,brief_sha256:r.sha256_brief_canonica,origin_sha256:r.origem_sha256_declarado,context_sha256:r.context_sha256,index_sha256:r.index_sha256,runtime_brief_sha256:r.runtime_brief_sha256};
 fs.writeFileSync('gateway-out/collage-annotated-native-hashes.txt',hashes.join('\n')+'\n');fs.writeFileSync('gateway-out/collage-annotated-native-states.json',JSON.stringify(states));fs.writeFileSync(rp,JSON.stringify(r,null,2)+'\n');console.log('Native 576 frames, 10 exact seeks, collage detector ROI '+moving+'/575');
}finally{await page.close();}

