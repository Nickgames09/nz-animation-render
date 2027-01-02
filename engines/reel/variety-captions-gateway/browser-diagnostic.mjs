// DIAGNOSTIC ONLY. Never produce frames, checked receipts, or MP4.
import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {openPage} from '../../../kit/scripts/lib/chrome.mjs';import {compare} from './seek-diff.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex'),rp='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(rp));
assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');assert.equal(process.env.RUNNER_OS,'Linux');assert.equal(process.env.GITHUB_REPOSITORY,'Nickgames09/nz-animation-render');
assert.equal(r.motor,'reel-skills-variety-captions');assert.equal(r.estado,'state_checked');assert.equal(r.frames,576);assert.equal(r.kit_checkout,true);assert.ok(['check','render'].includes(r.operacao));
for(const [n,k] of [['request.json','sha256_envelope_canonico'],['config.json','config_sha256'],['brief.json','sha256_brief_canonica'],['story.js','sha256_fonte_adaptada'],['manual-variety.js','manual_sha256']])assert.equal(sha(fs.readFileSync('variety-captions-stage/'+n)),r[k]);
for(const [n,k] of [['render-scene.js','runtime_script_sha256'],['index.html','index_sha256']])assert.equal(sha(fs.readFileSync('kit/nz/'+n)),r[k]);
const page=await openPage('./kit/nz/index.html',{size:[720,1280],query:'scale=1',timeout:180000});
const report={diagnostic_only:true,publication:false,output_media:false,known_prior_failure:{actual:'42c85a831f07531972352062ad05912efbe094f70962bede2c2143ba05e6ce2e',expected:'5fef8f72d8583a7423b594a3849c4d2ace04032255cea8470393d92d978b4ea6',frame_unlogged:true},forward:null,comparisons:[],restoration:[],failure:null};
const save=()=>fs.writeFileSync('gateway-out/variety-seek-diagnostic.json',JSON.stringify(report,null,2)+'\n');
try{
 assert.equal(await page.evaluate("typeof window.nzManualDraw==='function'&&typeof window.renderAt==='undefined'"),true);
 const hashes=[],poses=[],roi=[],forward=new Map(),keys=[0,71,95,96,192,288,384,480,552,575];let contacts=0;
 const capture=async(f,inspect)=>{
  const p=await page.evaluate(`(()=>{
   const c=document.getElementById('c'),g=${inspect}?c.getContext('2d'):null;
   const snap=()=>{const t=g.getTransform();const a=g.getContextAttributes?.();const style=s=>typeof s==='string'?s:Object.prototype.toString.call(s);return{transform:[t.a,t.b,t.c,t.d,t.e,t.f],lineCap:g.lineCap,lineJoin:g.lineJoin,lineWidth:g.lineWidth,miterLimit:g.miterLimit,lineDash:g.getLineDash(),lineDashOffset:g.lineDashOffset,font:g.font,textAlign:g.textAlign,textBaseline:g.textBaseline,direction:g.direction,globalAlpha:g.globalAlpha,globalCompositeOperation:g.globalCompositeOperation,shadowColor:g.shadowColor,shadowBlur:g.shadowBlur,shadowOffsetX:g.shadowOffsetX,shadowOffsetY:g.shadowOffsetY,filter:g.filter,imageSmoothingEnabled:g.imageSmoothingEnabled,imageSmoothingQuality:g.imageSmoothingQuality,fillStyle:style(g.fillStyle),strokeStyle:style(g.strokeStyle),contextAttributes:a??null};};
   const before=${inspect}?snap():null;
   window.nzManualDraw(${f});const s=window.nzStateAt(${f}/60);if(c.width!==720||c.height!==1280||!s.caption)throw Error('manual frame geometry');
   const after=${inspect}?snap():null;
   const o=document.createElement('canvas');o.width=180;o.height=320;const x=o.getContext('2d',{willReadFrequently:true});x.drawImage(c,0,0,180,320);const a=x.getImageData(18,60,153,165).data;let z='';for(let i=0;i<a.length;i+=4)z+=String.fromCharCode(Math.round(.299*a[i]+.587*a[i+1]+.114*a[i+2]));
   let qa=null,rgba=null;if(${inspect}){const d=g.getImageData(0,0,720,1280).data;let sum=0,min=255,max=0,bright=0;for(let i=0;i<d.length;i+=4){const y=.299*d[i]+.587*d[i+1]+.114*d[i+2];sum+=y;min=Math.min(min,y);max=Math.max(max,y);if(y>40)bright++;}qa={f:${f},mean:sum/(720*1280),min,max,bright:bright/(720*1280)};
   // Reuse original requested luma readback, no additional canvas readback.
   let bytes='';for(let i=0;i<d.length;i+=16384)bytes+=String.fromCharCode(...d.subarray(i,i+16384));rgba=btoa(bytes);}
   return{jpg:c.toDataURL('image/jpeg',.93),state:s,roi:btoa(z),qa,rgba,before,after}
  })()`);
  return {jpeg:sha(Buffer.from(p.jpg.split(',')[1],'base64')),state:JSON.stringify(p.state),pose:p.state.pose,caption:p.state.caption,roi:Buffer.from(p.roi,'base64'),rgba:p.rgba?Buffer.from(p.rgba,'base64'):null,qa:p.qa,before:p.before,after:p.after};
 };
 for(let f=0;f<576;f++){const p=await capture(f,keys.includes(f));hashes.push(p.jpeg);poses.push(JSON.stringify(p.pose));roi.push(p.roi);const c=p.caption;assert.ok(c.left>=36&&c.right<=684&&c.top>=930&&c.bottom<=1230);if(p.pose.contact){contacts++;assert.ok(Math.hypot(p.pose.tip[0]-p.pose.v.p[0],p.pose.tip[1]-p.pose.v.p[1])<=1e-8);}
  if(p.qa){assert.ok(p.qa.mean>=20&&p.qa.max-p.qa.min>=60&&p.qa.bright>=.15);forward.set(f,p);}
 }
 assert.equal(contacts,482);assert.equal(new Set(hashes).size,576);assert.equal(sha(poses.join('\n')),r.check_nativo_estados.selected.state_sha256);
 report.forward={unique:576,contact_checks:contacts,state_sha256:sha(poses.join('\n')),source_frame_list_sha256:sha(hashes.join('\n')),prior_expected_hash_frames:hashes.map((h,i)=>h===report.known_prior_failure.expected?i:-1).filter(i=>i>=0)};save();
 for(const f of [...keys].reverse()){
  await capture(0,false);const p=await capture(f,true),q=compare(forward.get(f),p);report.comparisons.push({frame:f,predecessor:0,result:q});save();
  console.log('diagnostic reverse target',f,'jpeg_equal',q.jpeg_equal,'state_equal',q.state_equal,'roi_equal',q.roi.equal,'rgba_equal',q.rgba.equal,'changed_pixels',q.rgba.changed_pixels);
  if(!q.strict_equal){report.failure={first_frame:f,comparison_index:report.comparisons.length-1};
   // These trials diagnose state/ordering; none may substitute for the failed gate.
   const trial=async(label,prepare)=>{try{await prepare();const p1=await capture(f,true);report.restoration.push({name:label,frame:f,result:compare(forward.get(f),p1)});}catch(e){report.restoration.push({name:label,frame:f,error:String(e?.message||'diagnostic trial failed').slice(0,180)});}save();};
   await trial('same_target_again',async()=>{});
   await trial('forward_predecessor_then_target',async()=>{await capture(f>0?f-1:0,false);});
   await trial('native_context_reset_then_target',()=>page.evaluate("(()=>{const g=document.getElementById('c').getContext('2d');if(typeof g.reset!=='function')throw Error('Canvas reset unsupported');g.reset();return true})()"));
   break;
  }
 }
 const lag=roi.slice(30).map((x,i)=>x.reduce((a,v,j)=>a+Math.abs(v-roi[i][j]),0)/x.length);report.source_roi_lag={samples:lag.length,min:Math.min(...lag),original_gate_pass:lag.length===546&&Math.min(...lag)>=1};save();
}finally{await page.close();}
save();throw Error('DIAGNOSTIC_ONLY: no checked receipt, frames or export; review variety-seek-diagnostic.json');
