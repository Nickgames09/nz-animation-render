// Keep the serial timeline. Check both independent-context reference hashes before frame 0.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {bundle} from '@remotion/bundler';
import {selectComposition,renderFrames,openBrowser,makeCancelSignal} from '@remotion/renderer';
import {decodeRGBA,groundWhite} from './pixel-diff.mjs';
import {validatePaving} from './verify-paving.mjs';
import {sleeve} from './arm-samples.mjs';
const flooring=[], arm=[];
import {production,prePairs,postPairs,episodeOffset,needsGpu,keepPng} from './production-map.mjs';
if(process.env.NZ_ACCEPT_SINGLE_CONTEXT!=='1')throw Error('Single-context contract not approved; no capture');
const out=path.resolve(process.argv[2]),browserExecutable=process.env.NZ_CHROME;
if(!browserExecutable||!fs.existsSync(browserExecutable))throw Error('Provisioned Chrome required');
const frames=path.join(out,'frames'),seek=path.join(out,'seek');fs.mkdirSync(frames,{recursive:true});fs.mkdirSync(seek,{recursive:true});
const start=Date.now(),chromiumOptions={gl:'swangle',disableWebSecurity:false};
const serveUrl=await bundle({entryPoint:path.resolve('src/production-root.tsx')});
const browser=await openBrowser('chrome',{browserExecutable,chromiumOptions});
const {cancelSignal,cancel}=makeCancelSignal();
const errors=[],byOuter=new Map(),evidence={},traces=[],source={},checks=[];let contextId=null,next=0,preflight=false,postflight=false,maxWhite=0;
const fail=s=>{cancel();throw Error(s)};
const onBrowserLog=l=>{const msg=String(l.text),i=msg.indexOf('NZ_GPU_TRACE:');
 const k=msg.indexOf('NZ_PAVING:');
 if(k>=0) {try {flooring.push(JSON.parse(msg.slice(k+'NZ_PAVING:'.length)))}catch{errors.push('Paving trace parse failure')}}
 if(i>=0){try{const t=JSON.parse(msg.slice(i+'NZ_GPU_TRACE:'.length));traces.push(t);const old=byOuter.get(t.outer);
 if(old&&(old.ctx!==t.ctx||old.target!==t.target||old.gpu_sha256!==t.gpu_sha256))errors.push('Repeated trace mismatch at '+t.outer);byOuter.set(t.outer,t);}catch(e){errors.push('Trace parse '+msg.slice(0,500))}}
 if(l.type==='error')errors.push(msg.slice(0,1200));};
const common={serveUrl,puppeteerInstance:browser,browserExecutable,chromiumOptions,inputProps:{},onBrowserLog,timeoutInMilliseconds:180000};
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function compare(a,b,label,target){const x=evidence[a],y=evidence[b];if(!x||!y)fail('Missing seek evidence');
 const ok=x.rgba_sha256===y.rgba_sha256&&x.gpu_sha256&&x.gpu_sha256===y.gpu_sha256;
 checks.push({label,target,outerA:a,outerB:b,exact:!!ok,rgbaA:x.rgba_sha256,rgbaB:y.rgba_sha256,gpuA:x.gpu_sha256,gpuB:y.gpu_sha256,ctx:x.ctx});
 if(!ok)fail('Exact same-context '+label+' mismatch target '+target);
}
function checkPreflight(){for(const p of prePairs)compare(p.forward,p.reverse,'pre-flight',p.target);if(errors.length)fail('Native browser preflight errors');const report=validatePaving(flooring,evidence);
 fs.writeFileSync(path.join(out,'paving-match.json'),JSON.stringify(report,null,2));
 preflight=true;console.log('PASS independent GPU and RGBA references for 8 controls in both directions; beginning episode');}
function checkPostflight(){
 for(const p of postPairs){const pre=prePairs.find(r=>r.target===p.target);compare(p.forward,p.reverse,'post-flight',p.target);compare(pre.forward,p.forward,'pre-post',p.target);compare(pre.forward,episodeOffset+p.target,'pre-source',p.target);compare(p.forward,episodeOffset+p.target,'post-source',p.target);}
 if(errors.length)fail('Native browser errors');postflight=true;
}
try{
 const composition=await selectComposition({...common,id:'NzCartoonSerialCandidate'});
 if(composition.durationInFrames!==594||composition.fps!==60||composition.width!==720||composition.height!==1280)fail('Composition grid');
 traces.length=0;byOuter.clear();flooring.length=0;
 await renderFrames({...common,cancelSignal,composition,frameRange:[0,593],concurrency:1,outputDir:null,imageFormat:'png',muted:true,onStart:()=>{},onFrameUpdate:()=>{},onFrameBuffer:(buf,outer)=>{
  if(outer!==next||!production[outer])fail('Nonsequential capture outer '+outer+', expected '+next);
  const row=production[outer],t=byOuter.get(outer);if(!t||t.target!==row.target||t.composerMSAA!==4||!t.ctx)fail('Native mapped context/target trace missing '+outer);
  if(contextId===null)contextId=t.ctx;if(t.ctx!==contextId)fail('Changed WebGL context; restart prohibited');
  if(needsGpu(row)&&!t.gpu_sha256)fail('Required GPU exact hash missing');
  if(errors.length)fail('Native browser errors before source '+outer);
  if(row.phase==='episode'&&!preflight)fail('Source attempted before preflight PASS');
  if(keepPng(row)){
   const rgba=decodeRGBA(buf),h=sha(rgba),white=groundWhite(rgba);maxWhite=Math.max(maxWhite,white.fraction);if(white.fraction>.01)fail('Contact white gate outer '+outer);
   evidence[outer]={rgba_sha256:h,png_sha256:sha(buf),gpu_sha256:t.gpu_sha256,ctx:t.ctx,phase:row.phase,target:row.target};
   if(row.phase==='episode'){
    if(source[row.target])fail('Duplicate episode frame '+row.target);
    arm.push(sleeve(row.target,rgba));
    source[row.target]=evidence[outer];
    fs.writeFileSync(path.join(frames,'frame-'+String(row.target).padStart(4,'0')+'.png'),buf,{flag:'wx'});
   } else fs.writeFileSync(path.join(seek,outer+'-'+row.phase+'-'+row.target+'.png'),buf,{flag:'wx'});
  }
  next++;
  if(outer===34)checkPreflight();
  if(outer===593)checkPostflight();
  if(next%60===0)console.log('Committed single-context captures '+next+'/594; native episode '+Object.keys(source).length+'/540');
 }});
 if(next!==594||!preflight||!postflight||errors.length||new Set(traces.map(t=>t.ctx)).size!==1||byOuter.size!==594)fail('Incomplete/native context gate');
 if(Object.keys(source).length!==540||new Set(Object.values(source).map(e=>e.rgba_sha256)).size!==540||new Set(Object.values(source).map(e=>e.png_sha256)).size!==540)fail('Source decoded RGBA or PNG unique gate');
 fs.writeFileSync(path.join(out,'arm-visibility.json'),JSON.stringify(arm));
 if(arm.length!==540 || arm.some((r,i)=>r.f!==i || r.interior<2000))fail('Incomplete sleeve coverage');
 if(prePairs.some(p=>arm[p.target].dark!==0))fail('Foreground sleeve check failed');
 const receipt={contract:'single_persistent_context_only',historical_cross_context_exact:false,historical_cross_context_run:53095623095,frames:540,fps:60,episode_duration:9,captures:594,ctx_count:1,native_trace_count:byOuter.size,native_trace_events:traces.length,preflight_exact_pairs:8,postflight_exact_pairs:8,pre_post_exact_pairs:8,source_anchor_exact_pairs:16,all_same_context_exact:true,source_png_unique:540,source_rgba_unique:540,max_contact_white_fraction:maxWhite,render_seconds:(Date.now()-start)/1000,source,checks,publication:false,qa_artistico:'PENDENTE'};
 fs.writeFileSync(path.join(out,'serial-seek.json'),JSON.stringify(receipt,null,2));
 console.log('Single-context candidate source complete, independent-context equivalence still FALSE; encode/QA separate.');
}finally{
 fs.writeFileSync(path.join(out,'serial-traces.json'),JSON.stringify(traces));
 fs.writeFileSync(path.join(out,'serial-progress.json'),JSON.stringify({next,contextId,preflight,postflight,errors,sourceFrames:Object.keys(source).length,checks,publication:false},null,2));
 await browser.close({silent:true});
}
