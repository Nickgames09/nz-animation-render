import fs from 'node:fs';
import path from 'node:path';
import {bundle} from '@remotion/bundler';
import {selectComposition,renderFrames,openBrowser} from '@remotion/renderer';
import {readRGBA,compareRGBA,groundWhite} from './pixel-diff.mjs';
import {probe,samplePairs} from './probe-map.mjs';
const out=path.resolve(process.argv[2]),browserExecutable=process.env.NZ_CHROME;
if(!browserExecutable||!fs.existsSync(browserExecutable))throw Error('Provisioned Chrome required');
fs.mkdirSync(out,{recursive:true});
const chromiumOptions={gl:'swangle',disableWebSecurity:false};
const serveUrl=await bundle({entryPoint:path.resolve('src/probe-root.tsx')});
const browser=await openBrowser('chrome',{browserExecutable,chromiumOptions});
const errors=[],traces=[],paving=[],pavingByEpoch=[];
const onBrowserLog=l=>{const msg=String(l.text),i=msg.indexOf('NZ_GPU_TRACE:');const k=msg.indexOf("NZ_PAVING:");if(k>=0){try{paving.push(JSON.parse(msg.slice(k+"NZ_PAVING:".length)));}catch{errors.push("Bad paving trace")}}
 if(i>=0){try{traces.push(JSON.parse(msg.slice(i+'NZ_GPU_TRACE:'.length)))}catch(e){errors.push('Trace parse '+msg.slice(0,500))}}
 if(l.type==='error')errors.push(msg.slice(0,1200));};
const common={serveUrl,puppeteerInstance:browser,browserExecutable,chromiumOptions,inputProps:{},onBrowserLog,timeoutInMilliseconds:180000};
const pngByEpoch=[],traceByEpoch=[],allTraces=[];
const fail=(s)=>{throw Error(s)};
try{
 const composition=await selectComposition({...common,id:'NzCartoonSeekProbe'});
 if(composition.fps!==60||composition.durationInFrames!==540||composition.width!==720||composition.height!==1280)fail('Probe composition mismatch');
 for(let epoch=0;epoch<2;epoch++){
  traces.length=0;paving.length=0;
  const seen=new Set(),png={};
  await renderFrames({...common,composition,outputDir:null,frameRange:[0,34],imageFormat:'png',muted:true,concurrency:1,onStart:()=>{},onFrameUpdate:()=>{},onFrameBuffer:(buf,f)=>{
   if(!Number.isInteger(f)||f<0||f>=35||seen.has(f))fail('Unexpected outer capture '+f);
   seen.add(f);const row=probe[f];
   if(row.phase==='forward'||row.phase==='reverse'){
    const name=path.join(out,'ctx'+epoch+'-outer'+f+'-target'+row.target+'-'+row.phase+'.png');
    fs.writeFileSync(name,buf,{flag:'wx'});png[f]=name;
   }
  }});
  const floor=paving[0];
  if(!floor || !/^[0-9a-f]{64}$/.test(floor.sha256) || paving.some(x=>x.sha256!==floor.sha256 || !x.readback))fail('Paving source trace missing or unstable');
  pavingByEpoch.push(floor);
  const snapshot=JSON.parse(JSON.stringify(traces));allTraces.push(snapshot);fs.writeFileSync(path.join(out,'ctx'+epoch+'-traces.json'),JSON.stringify(snapshot,null,2));
  if(seen.size!==35)fail('Probe capture grid mismatch');
  const byOuter={},ids=new Set();
  for(const t of snapshot){
   if(!probe[t.outer]||t.target!==probe[t.outer].target||!t.ctx||!t.gpu_sha256||t.composerMSAA!==4)fail('Native propagated target/context/MSAA mismatch');
   ids.add(t.ctx);
   if(byOuter[t.outer]&&byOuter[t.outer].gpu_sha256!==t.gpu_sha256)fail('Repeated trace for same outer capture differs');
   byOuter[t.outer]=t;
  }
  if(ids.size!==1||Object.keys(byOuter).length!==35)fail('Expected one persistent WebGL context per epoch and all native target traces');
  traceByEpoch.push(byOuter);pngByEpoch.push(png);
 }
 if(traceByEpoch[0][0].ctx===traceByEpoch[1][0].ctx)fail('Independent epoch contexts not demonstrated');
 const decode=(e,f)=>readRGBA(pngByEpoch[e][f]);
 const comparisons=[];
 function compare(label,e0,f0,e1,f1,target){
  const a=decode(e0,f0),b=decode(e1,f1),t0=traceByEpoch[e0][f0],t1=traceByEpoch[e1][f1];
  comparisons.push({label,target,ctxA:t0.ctx,ctxB:t1.ctx,gpu_sha_a:t0.gpu_sha256,gpu_sha_b:t1.gpu_sha256,gpu_exact:t0.gpu_sha256===t1.gpu_sha256,png_pixels:compareRGBA(a,b),whiteA:groundWhite(a),whiteB:groundWhite(b)});
 }
 for(const p of samplePairs){
  for(let e=0;e<2;e++)compare('same-context-'+e,e,p.forward,e,p.reverse,p.target);
  compare('cross-context-forward',0,p.forward,1,p.forward,p.target);
  compare('cross-context-reverse',0,p.reverse,1,p.reverse,p.target);
 }
 const allExact=comparisons.every(c=>c.gpu_exact&&c.png_pixels.exact);
 const whiteOK=comparisons.every(c=>c.whiteA.fraction<=.01&&c.whiteB.fraction<=.01);
 const pavingExact=pavingByEpoch[0].sha256===pavingByEpoch[1].sha256;
 const uniqueTargets=new Set(comparisons.filter(c=>c.label==='cross-context-forward').map(c=>c.png_pixels.sha256_a)).size;
 const summary={pavingByEpoch,pavingExact,uniqueTargets,captureCount:70,contexts:2,allExact,whiteOK,errors,comparisons,interpretation:'GPU exact + PNG mismatch => investigate browser capture/compositing. GPU mismatch => investigate GPU stage boundaries. Same-context exact does not waive cross-context exact.'};
 fs.writeFileSync(path.join(out,'probe-receipt.json'),JSON.stringify(summary,null,2));
 if(!pavingExact||uniqueTargets!==8||!allExact||!whiteOK||errors.length)fail('Strict probe failed; evidence retained; no full render');
 console.log('Diagnostic exact on both contexts; not full animation QA');
}finally{await browser.close({silent:true})}
