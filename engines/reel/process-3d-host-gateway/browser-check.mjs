import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');assert.equal(process.env.RUNNER_OS,'Linux');assert.equal(process.env.GITHUB_REPOSITORY,'Nickgames09/nz-animation-render');assert.equal(process.env.GITHUB_REF,'refs/heads/test/dot-process-3d-host-office-proof-v4-20270102');
const hash=x=>createHash('sha256').update(x).digest('hex'),rp='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(rp,'utf8'));
assert.equal(r.motor,'reel-skills-process-3d-host');assert.equal(r.estado,'state_checked');assert.equal(r.kit_checkout,true);assert.equal(r.frames,540);assert.equal(r.operacao,'render');assert.equal(r.duration,9);
for(const [f,k] of [['config.json','config_sha256'],['story.js','sha256_fonte_adaptada'],['brief.json','sha256_brief_canonica'],['request.json','sha256_envelope_canonico'],['context.js','context_sha256'],['warmup.js','warmup_sha256']])assert.equal(hash(fs.readFileSync('process-3d-host-stage/'+f)),r[k]);
for(const [f,k] of [['story.js','sha256_fonte_adaptada'],['context.js','context_sha256'],['warmup.js','warmup_sha256'],['index.html','index_sha256'],['brief.js','runtime_brief_sha256']])assert.equal(hash(fs.readFileSync('kit/nz/'+f)),r[k]);
const brief=JSON.parse(fs.readFileSync('process-3d-host-stage/brief.json','utf8'));
async function probe(gpu){const p=await openPage(null,{size:[720,1280],gpu});try{const v=await p.send('Browser.getVersion');const ok=await p.evaluate(`(()=>{const c=document.createElement('canvas'),g=c.getContext('webgl2',{preserveDrawingBuffer:true});return !!g&&g.getParameter(g.VERSION).includes('WebGL')})()`);if(ok)return {page:p,product:v.product,gpu};}catch(e){console.log('WebGL probe failed:',String(e.message||e));}await p.close();return null;}
let chosen=await probe(false);if(!chosen)chosen=await probe(true);assert.ok(chosen,'no native WebGL');
const page=chosen.page;fs.mkdirSync('process3d-frames',{recursive:false});
const frames=[0,1,95,199,291,300,420,539],order=[...frames,...[...frames].reverse()],set=new Set(frames);
try{
 await page.goto('./kit/nz/index.html','scale=1');
 assert.ok(await page.evaluate('document.readyState==="complete"&&window.__ready===true&&RS.story.fps===60&&RS.story.beats.length===3&&window.SHOWCASE.duration===9&&window.SHOWCASE.cues.length===0&&RS.def.step===60&&typeof NZ_PROCESS.qa==="function"'));
 assert.deepEqual(await page.evaluate('RS.story.process'),brief.process);
 assert.deepEqual(await page.evaluate('window.NZ_PROCESS_PREWARM'),{count:16,order,fps:60});
 const ctx=await page.evaluate('document.getElementById("c").getContext("2d").getContextAttributes()');assert.equal(ctx.willReadFrequently,true);assert.equal(ctx.colorSpace,'srgb');
 // Retain historical two complete exact forward/reverse PNG seek rounds.
 for(let round=0;round<2;round++){const first=new Map();for(const f of frames){const p=await page.evaluate('window.renderAt('+f+'/60);document.getElementById("c").toDataURL("image/png")');first.set(f,hash(Buffer.from(p.split(',')[1],'base64')));}assert.equal(new Set(first.values()).size,8);for(const f of [...frames].reverse()){const p=await page.evaluate('window.renderAt('+f+'/60);document.getElementById("c").toDataURL("image/png")');assert.equal(hash(Buffer.from(p.split(',')[1],'base64')),first.get(f));}}
 await page.evaluate(`window.__procSmall=document.createElement('canvas');__procSmall.width=180;__procSmall.height=320;window.__procG=__procSmall.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'});window.__procSaved=new Map();
 window.__procCapture=(i,mode)=>{window.renderAt(i/60);const c=document.getElementById('c');if(c.width!==720||c.height!==1280)throw Error('native size changed');
 const jpg=c.toDataURL('image/jpeg',.95),state=NZ_PROCESS.qa(i/60);
 __procG.globalCompositeOperation='copy';__procG.imageSmoothingEnabled=true;__procG.drawImage(c,0,0,180,320);const roi=__procG.getImageData(10,65,160,195).data;let lum='';for(let j=0;j<roi.length;j+=4)lum+=String.fromCharCode(Math.round(.299*roi[j]+.587*roi[j+1]+.114*roi[j+2]));
 let exact=null;if(mode!=='none'){const raw=c.getContext('2d').getImageData(0,0,720,1280).data;const eq=(a,b)=>a.length===b.length&&a.every((v,k)=>v===b[k]);if(mode==='save')__procSaved.set(i,{raw,roi});else{const old=__procSaved.get(i);exact={native:eq(old.raw,raw),roi:eq(old.roi,roi)}}}
 return{jpg,roi:btoa(lum),state,exact};};true`);
 const hh=[],roi=[],states=[];let maxR=0,minGap=Infinity,maxGapError=0,maxArm=0,minBlockPairGap=Infinity,maxCapLateralError=0,minAlignmentClearance=Infinity,dock=null,clamp=null,spin=null,contacts=0,bounds=[Infinity,Infinity,-Infinity,-Infinity];
 const local=r.check_nativo_estados.cases.find(c=>c.perfil===brief.process.perfil);assert.ok(local);
 function equalNum(a,b){if(typeof a==='number')return typeof b==='number'&&Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-8;if(typeof a==='string')return a===b;if(Array.isArray(a))return Array.isArray(b)&&a.length===b.length&&a.every((p,j)=>equalNum(p,b[j]));return a&&b&&Object.keys(a).every(k=>equalNum(a[k],b[k]));}
 for(let i=0;i<540;i++){
  const a=await page.evaluate(`window.__procCapture(${i},'${set.has(i)?'save':'none'}')`);assert.ok(a.jpg.startsWith('data:image/jpeg;base64,'));const jpg=Buffer.from(a.jpg.split(',')[1],'base64');
  fs.writeFileSync('process3d-frames/f'+String(i).padStart(4,'0')+'.jpg',jpg,{flag:'wx'});hh.push(hash(jpg));roi.push(Buffer.from(a.roi,'base64'));states.push(a.state);
  const st=a.state;assert.ok(st.modelRadius<3.05&&st.capGap>=-1e-6&&st.hostOverlap===false&&st.armError<1e-8);maxR=Math.max(maxR,st.modelRadius);minGap=Math.min(minGap,st.capGap);maxArm=Math.max(maxArm,st.armError);
  for(const b of [st.glassBox,st.modelBox,st.hostBox]){assert.ok(b.every(Number.isFinite)&&b[0]>=14&&b[2]<=706&&b[1]>=265&&b[3]<=1035);bounds=[Math.min(bounds[0],b[0]),Math.min(bounds[1],b[1]),Math.max(bounds[2],b[2]),Math.max(bounds[3],b[3])];}
  assert.equal(st.gaps.length,4);for(let j=0;j<4;j++){const g=st.gaps[j],e=Math.max(Math.abs(g.gap-st.offsets[j]),Math.abs(g.normal),Math.abs(g.z));assert.ok(e<1e-8&&g.gap>=-1e-8);contacts++;maxGapError=Math.max(maxGapError,e);}
  assert.ok(Math.abs(st.capGap-(st.capZ-.195))<1e-8&&st.capLateralError<1e-8&&st.minBlockPairGap>=.19-1e-8);minBlockPairGap=Math.min(minBlockPairGap,st.minBlockPairGap);maxCapLateralError=Math.max(maxCapLateralError,st.capLateralError);if(st.capLateral>1e-9){assert.ok(st.capGap>=.20);minAlignmentClearance=Math.min(minAlignmentClearance,st.capGap);}if(st.capGap<=.05)assert.ok(st.capLateral<1e-8);
  if(st.offsets.every(v=>v===0)&&dock===null)dock=i;if(Math.abs(st.capGap)<1e-9&&clamp===null)clamp=i;
  if(st.angle>1e-8){if(spin===null)spin=i;assert.ok(st.offsets.every(v=>v===0)&&Math.abs(st.capGap)<1e-9&&st.capLateral<1e-8);}
  if(i){const old=states[i-1];assert.ok(st.angle>=old.angle-1e-9&&st.offsets.every((v,j)=>v<=old.offsets[j]+1e-9)&&st.capZ<=old.capZ+1e-9&&Math.abs(st.capX)<=Math.abs(old.capX)+1e-9&&Math.abs(st.capY)<=Math.abs(old.capY)+1e-9);}
  if(set.has(i)){const q=local.seek_states.find(z=>z.f===i);assert.ok(q&&equalNum(q.state,st));}
  if(i%120===0)console.log(i+'/540');
 }
 assert.equal(new Set(hh).size,540);assert.equal(new Set(states.map(s=>JSON.stringify(s))).size,540);assert.equal(contacts,2160);assert.ok(dock<clamp&&clamp<spin&&states.at(-1).angle>10);assert.equal(dock,local.dock);assert.equal(clamp,local.clamp);assert.equal(spin,local.spin);
 const moving=roi.slice(1).filter((a,i)=>!a.equals(roi[i])).length;assert.ok(moving>=450);const lag=roi.slice(30).map((a,i)=>a.reduce((s,v,j)=>s+Math.abs(v-roi[i][j]),0)/a.length);assert.equal(lag.length,510);assert.ok(Math.min(...lag)>.05);
 // Additional actual source sequence same-browser reverse exact raw/ROI/JPEG/state.
 for(const f of [...frames].reverse()){await page.evaluate('window.renderAt(0)');const a=await page.evaluate(`window.__procCapture(${f},'compare')`);assert.deepEqual(a.exact,{native:true,roi:true});assert.equal(hash(Buffer.from(a.jpg.split(',')[1],'base64')),hh[f]);assert.ok(Buffer.from(a.roi,'base64').equals(roi[f]));assert.deepEqual(a.state,states[f]);}
 r.check_nativo_browser={samples:540,unique:540,exact_rounds:2,warmup_frames:16,unique_seeks:8,reverse_rgba_exact:8,reverse_roi_exact:8,geometry_contacts:2160,host_overlap:0,max_model_radius:maxR,glass_radius:3.05,min_cap_gap:minGap,max_gap_error:maxGapError,max_arm_error:maxArm,min_block_pair_gap:minBlockPairGap,max_cap_lateral_error:maxCapLateralError,min_alignment_clearance:minAlignmentClearance,cap_alignment_checks:540,first_docked:dock,first_cap:clamp,first_spin:spin,final_angle:states.at(-1).angle,screen_bounds:bounds,geometry_changed:moving,physical_lag_samples:510,physical_lag_min:Math.min(...lag),canvas_readback_context:true,chrome_backend:chosen.gpu?'default-angle':'swiftshader',chrome_product:chosen.product,source_frame_list_sha256:hash(hh.join('\n')),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,brief_sha256:r.sha256_brief_canonica,origin_sha256:r.origem_sha256_declarado,context_sha256:r.context_sha256,warmup_sha256:r.warmup_sha256,index_sha256:r.index_sha256,runtime_brief_sha256:r.runtime_brief_sha256};
 fs.writeFileSync('gateway-out/process3d-native-hashes.txt',hh.join('\n')+'\n');fs.writeFileSync(rp,JSON.stringify(r,null,2)+'\n');console.log('Process3D actual native 540 unique, 16 historical reverse PNG seeks, 8 exact source RGBA seeks');
}finally{await page.close();}
