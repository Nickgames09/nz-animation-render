import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {bundle} from '@remotion/bundler';
import {selectComposition,renderFrames,renderStill,openBrowser} from '@remotion/renderer';
import {readRGBA,compareRGBA,groundWhite} from './pixel-diff.mjs';
const out=path.resolve(process.argv[2]),browserExecutable=process.env.NZ_CHROME;
if(!browserExecutable||!fs.existsSync(browserExecutable))throw new Error('Existing Chrome required; no download');
const dir=path.join(out,'frames');fs.mkdirSync(dir,{recursive:true});const proof=path.join(out,'seek');fs.mkdirSync(proof,{recursive:true});
const chromiumOptions={gl:'swangle',disableWebSecurity:false};
const start=Date.now();
const serveUrl=await bundle({entryPoint:path.resolve('src/index.tsx')});
const browser=await openBrowser('chrome',{browserExecutable,chromiumOptions});
const errors=[],settled=new Map();
const onBrowserLog=l=>{const msg=String(l.text);const marker=msg.match(/NZ_NATIVE_SETTLED:(\d+)/);if(marker){const f=Number(marker[1]);settled.set(f,(settled.get(f)||0)+1)}
 if(l.type==='error'){errors.push(msg.slice(0,1200));console.error('browser',msg)}};
const common={serveUrl,puppeteerInstance:browser,browserExecutable,chromiumOptions,inputProps:{},onBrowserLog,timeoutInMilliseconds:180000};
const keys=[0,66,125,215,325,410,480,539];
const captures=[];
try {
 const composition=await selectComposition({...common,id:'NzCartoon'});
 if(composition.durationInFrames!==540||composition.fps!==60||composition.width!==720||composition.height!==1280)throw Error('Composition grid mismatch');
 async function still(f,tag){const target=path.join(proof,tag+'-'+f+'.png'),before=settled.get(f)||0;await renderStill({...common,composition,frame:f,imageFormat:'png',output:target});const stable=(settled.get(f)||0)>before;captures.push({frame:f,tag,settled:stable});return target}
 for(let r=0;r<2;r++)for(let f of (r?keys.slice().reverse():keys))await still(f,'warm'+r);
 const first={};for(const f of keys)first[f]=await still(f,'forward');
 const rev={};for(const f of keys.slice().reverse())rev[f]=await still(f,'reverse');
 const pairs=keys.map(f=>{const a=readRGBA(first[f]),b=readRGBA(rev[f]);return {frame:f,...compareRGBA(a,b),white_forward:groundWhite(a),white_reverse:groundWhite(b)}});
 const stable=captures.every(c=>c.settled),pixelExact=pairs.every(p=>p.exact),whiteOK=pairs.every(p=>p.white_forward.fraction<=.01&&p.white_reverse.fraction<=.01),uniqueSeeks=new Set(pairs.map(p=>p.sha256_a)).size;
 const diag={captures,pairs,stable,pixelExact,whiteOK,uniqueSeeks,browser_errors:errors.slice(),warmup_frames:16,exact_rounds:2,preflight_duration_s:(Date.now()-start)/1000};
 fs.writeFileSync(path.join(out,'seek-diagnostic.json'),JSON.stringify(diag,null,2));console.log('native gate',JSON.stringify({stable,pixelExact,whiteOK,uniqueSeeks,errors:errors.length,pairs:pairs.map(p=>[p.frame,p.changed_pixels,p.max_channel_abs,p.roi_changed_pixels,p.white_forward.fraction])}));
 if(!stable||!pixelExact||!whiteOK||uniqueSeeks!==8||errors.length)throw Error('Native preflight gate failed; no 540-frame render');
 const pngHashes={},actual=new Set();settled.clear();
 await renderFrames({...common,composition,outputDir:null,onStart:()=>{},onFrameUpdate:(n,f)=>{if(n%60===0)console.log('source poses '+n+'/540; frame '+f)},imageFormat:'png',muted:true,concurrency:1,onFrameBuffer:(buf,f)=>{
 if(!Number.isInteger(f)||f<0||f>=540||actual.has(f))throw Error('Unexpected source frame '+f);
 actual.add(f);pngHashes[f]=crypto.createHash('sha256').update(buf).digest('hex');fs.writeFileSync(path.join(dir,'frame-'+String(f).padStart(4,'0')+'.png'),buf,{flag:'wx'});
 }});
 if(actual.size!==540||new Set(Object.values(pngHashes)).size!==540)throw Error('Native PNG uniqueness/count gate');
 if([...actual].some(f=>!settled.get(f)))throw Error('Native frame commit barrier marker count mismatch');
 if(errors.length)throw Error('Browser error gate: '+errors.slice(0,3).join(';'));
 fs.writeFileSync(path.join(out,'seek.json'),JSON.stringify({frames:540,fps:60,warmup_frames:16,exact_rounds:2,deterministic:true,unique_seeks:8,seek_pixel_hashes:Object.fromEntries(pairs.map(p=>[p.frame,p.sha256_a])),source_png_hashes:pngHashes,source_png_unique:540,settled_source_frames:540,white_contact_gate:true,render_seconds:(Date.now()-start)/1000},null,2));
 console.log('PASS native 540/540 PNG captures');
}finally{await browser.close({silent:true})}
