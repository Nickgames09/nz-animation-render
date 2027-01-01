import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {selectComposition,renderFrames,renderStill,openBrowser} from '@remotion/renderer';
const out=path.resolve(process.argv[2]),browserExecutable=process.env.NZ_CHROME;
if(!browserExecutable||!fs.existsSync(browserExecutable))throw new Error('Existing Chrome required; no download');
const dir=path.join(out,'frames');fs.mkdirSync(dir,{recursive:true});const proof=path.join(out,'seek');fs.mkdirSync(proof,{recursive:true});
const chromiumOptions={gl:'swiftshader',disableWebSecurity:false};
const start=Date.now();
const serveUrl=await bundle({entryPoint:path.resolve('src/index.tsx')});
const browser=await openBrowser('chrome',{browserExecutable,chromiumOptions});
const errors=[];const onBrowserLog=l=>{if(l.type==='error'){errors.push(String(l.text).slice(0,1200));console.error('browser',l.text)}};
const common={serveUrl,puppeteerInstance:browser,browserExecutable,chromiumOptions,inputProps:{},onBrowserLog,timeoutInMilliseconds:180000};
const keys=[0,66,125,215,325,410,480,539];
const pixelHash=file=>{const r=execFileSync('ffmpeg',['-v','error','-i',file,'-map','0:v:0','-f','framemd5','-'],{encoding:'utf8'});return r.split('\n').find(x=>x&&!x.startsWith('#')).split(',').at(-1).trim()};
try {
 const composition=await selectComposition({...common,id:'NzCartoon'});
 if(composition.durationInFrames!==540||composition.fps!==60||composition.width!==720||composition.height!==1280)throw Error('Composition grid mismatch');
 async function still(f,tag){const target=path.join(proof,tag+'-'+f+'.png');await renderStill({...common,composition,frame:f,imageFormat:'png',output:target});return pixelHash(target)}
 // Two full warmup rounds, then two exact repeated order-independent rounds.
 for(let r=0;r<2;r++)for(let f of (r?keys.slice().reverse():keys))await still(f,'warm'+r);
 const first={};for(const f of keys)first[f]=await still(f,'forward');
 for(const f of keys.slice().reverse()){const h=await still(f,'reverse');if(h!==first[f])throw Error('Pixel seek nondeterminism frame '+f)}
 if(new Set(Object.values(first)).size!==8)throw Error('Distinct seek snapshots expected');
 const pngHashes={},actual=new Set();
 await renderFrames({...common,composition,outputDir:null,onStart:()=>{},onFrameUpdate:(n,f)=>{if(n%60===0)console.log('source poses '+n+'/540; frame '+f)},imageFormat:'png',muted:true,concurrency:1,onFrameBuffer:(buf,f)=>{
 if(!Number.isInteger(f)||f<0||f>=540||actual.has(f))throw Error('Unexpected source frame '+f);
 actual.add(f);pngHashes[f]=crypto.createHash('sha256').update(buf).digest('hex');fs.writeFileSync(path.join(dir,'frame-'+String(f).padStart(4,'0')+'.png'),buf,{flag:'wx'});
 }});
 if(actual.size!==540||new Set(Object.values(pngHashes)).size!==540)throw Error('Native PNG uniqueness/count gate');
 if(errors.length)throw Error('Browser error gate: '+errors.slice(0,3).join(';'));
 fs.writeFileSync(path.join(out,'seek.json'),JSON.stringify({frames:540,fps:60,warmup_frames:16,exact_rounds:2,deterministic:true,unique_seeks:8,seek_pixel_hashes:first,source_png_hashes:pngHashes,source_png_unique:540,render_seconds:(Date.now()-start)/1000},null,2));
 console.log('PASS native 540/540 PNG captures');
}finally{await browser.close({silent:true})}
