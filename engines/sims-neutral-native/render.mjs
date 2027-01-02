/* Native capture adapted from audited historical NZ Sims render.mjs blob
 * 9d6bd5a6341311831a661a855fa1da2e4adc17cc. One context, not segmented.
 * Same Playwright/Chrome, file-only route and native JPEG capture; stronger checks.
 */
import {chromium} from './node_modules/playwright/index.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {compile,state,checkAnalytical} from './motion.mjs';
const N=270,FPS=30,base=path.dirname(new URL(import.meta.url).pathname),root=path.join(base,'runtime'),out=path.resolve('sims-native-out');
const need=(x,m)=>{if(!x)throw Error(m)},digest=b=>createHash('sha256').update(b).digest('hex'),canonical=s=>JSON.stringify(s,(_,v)=>typeof v==='number'?Math.round(v*1e7)/1e7:v);
const fromURL=s=>{need(s.startsWith('data:image/jpeg;base64,'),'JPEG type');const b=Buffer.from(s.slice('data:image/jpeg;base64,'.length),'base64');need(b.length>1000,'JPEG length');return b};
const pkg=JSON.parse(fs.readFileSync(path.join(base,'node_modules/three/package.json'),'utf8')),pw=JSON.parse(fs.readFileSync(path.join(base,'node_modules/playwright/package.json'),'utf8'));need(pkg.version==='0.169.0'&&pw.version==='1.49.1','historical package version');
const chrome=process.env.CHROME;need(chrome&&fs.existsSync(chrome),'installed Chrome required');fs.mkdirSync(out);fs.mkdirSync(path.join(out,'frames'));
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
const allowed=pathToFileURL(root+'/').href,cfg=compile({profile:'anchored-gesture-v1',fps:30,duration:9}),analytic=checkAnalytical(cfg);
const diff=(a,b)=>{need(a.length===b.length,'ROI size');let d=0;for(let i=0;i<a.length;i++)d+=Math.abs(a[i]-b[i]);return d/a.length};
try{
 const page=await browser.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',r=>r.request().url().startsWith(allowed)?r.continue():r.abort());
 await page.goto(pathToFileURL(path.join(root,'index.html')).href,{waitUntil:'load'});
 await page.waitForFunction(()=>window.nzReady&&typeof window.nzCapture==='function',{timeout:60000});
 const ready=await page.evaluate(()=>window.nzReady);need(ready.revision==='169'&&ready.canvas.join('/')==='1080/1920'&&ready.fps===FPS&&ready.frames===N&&ready.analytic.frames===N&&ready.analytic.unique===N,'native grid');
 for(const k of Object.keys(analytic))need(Math.abs(ready.analytic[k]-analytic[k])<=1e-7*Math.max(1,Math.abs(analytic[k])),'native analytic state '+k);
 async function capture(f,exact=false){
  const a=await page.evaluate(({f,exact})=>window.nzCapture(f,exact),{f,exact});
  need(a.frame===f&&canonical(a.pose)===canonical(state(cfg,f)),'actual pose/grid');
  const jpg=fromURL(a.jpg),roi=Buffer.from(a.roi,'base64');need(roi.length===148*192,'actual ROI');
  return {jpg,roi,hash:digest(jpg),poseHash:digest(canonical(a.pose)),actual:a.actual,actualHash:digest(canonical(a.actual)),native:a.native};
 }
 // Original exact repeat seek, extended to full native RGBA, ROI and JPEG.
 const keys=[0,1,30,60,90,120,150,180,220,269],warm=[...keys,...[...keys].reverse()];
 for(const f of warm)await capture(f,false);
 const first=new Map(),seeks=[];
 for(const f of keys){const a=await capture(f,true);need(a.native&&Object.values(a.native).every(x=>/^[0-9a-f]{64}$/.test(x)),'native RGBA hash');first.set(f,{hash:a.hash,poseHash:a.poseHash,actualHash:a.actualHash,...a.native})}
 for(const f of [...keys].reverse()){const a=await capture(f,true),b=first.get(f);const actual={hash:a.hash,poseHash:a.poseHash,actualHash:a.actualHash,...a.native};
  need(JSON.stringify(actual)===JSON.stringify(b),'exact reverse seek '+f);seeks.push({frame:f,first:b,reverse:actual,exact:true});
 }
 need(new Set([...first.values()].map(x=>x.gl)).size===10&&new Set([...first.values()].map(x=>x.roi)).size===10,'seek diversity');
 const hs=[],ph=[],ah=[],rows=[],roiRows=[],rois=[],stats={frames:N,footRays:0,maxFootDrift:0,maxTarget:0,maxBone:0,maxFootError:0,minHandGap:Infinity,minHeight:Infinity,minLag15Pixels:Infinity,minAdjacent:Infinity,minLag15ROI:Infinity};
 for(let f=0;f<N;f++){
  const a=await capture(f,false),m=a.actual;
  need(m.maxTarget<1e-6&&m.maxBone<1e-6&&m.feet.length===2&&m.feet.every(x=>Math.abs(x.rayY)<1e-8&&x.contactGap>=-.001&&x.contactGap<=.004),'actual geometry evidence');
  stats.footRays+=m.feet.length;if(f)for(let i=0;i<2;i++){const a=m.feet[i].world,b=rows[0].feet[i].world;stats.maxFootDrift=Math.max(stats.maxFootDrift,Math.hypot(...a.map((v,j)=>v-b[j])))}
  stats.maxTarget=Math.max(stats.maxTarget,m.maxTarget);stats.maxBone=Math.max(stats.maxBone,m.maxBone);stats.maxFootError=Math.max(stats.maxFootError,m.footError);stats.minHandGap=Math.min(stats.minHandGap,m.minHandGap);stats.minHeight=Math.min(stats.minHeight,m.bb[3]-m.bb[1]);
  if(f){const v=diff(a.roi,rois[f-1]);need(v>0,'native moving ROI');stats.minAdjacent=Math.min(stats.minAdjacent,v)}
  let lag=null;if(f>=15){const p=rows[f-15].handPixels;const k=Math.max(...m.handPixels.map((v,i)=>Math.hypot(v[0]-p[i][0],v[1]-p[i][1])));lag=diff(a.roi,rois[f-15]);stats.minLag15Pixels=Math.min(stats.minLag15Pixels,k);stats.minLag15ROI=Math.min(stats.minLag15ROI,lag);need(k>15&&lag>.15,'physical projection and pixel lag15');}
  rows.push(m);roiRows.push({f,sha256:digest(a.roi),adjacent:f?diff(a.roi,rois[f-1]):null,lag15:lag});rois.push(a.roi);hs.push(a.hash);ph.push(a.poseHash);ah.push(a.actualHash);
  fs.writeFileSync(path.join(out,'frames','f'+String(f).padStart(4,'0')+'.jpg'),a.jpg,{flag:'wx'});
  if(f%30===0)console.log('native frame',f,'/',N);
 }
 need(stats.footRays===2*N&&stats.maxFootDrift<1e-6,'actual planted support');need(errors.length===0,errors.join('\n'));need(new Set(hs).size===N&&new Set(ph).size===N&&new Set(ah).size===N,'actual source duplicates');
 fs.writeFileSync(path.join(out,'roi-gray.bin'),Buffer.concat(rois),{flag:'wx'});
 fs.writeFileSync(path.join(out,'native.json'),JSON.stringify({ready,analytic,seeks,warmup:20,stats,hashes:hs,poseHashes:ph,actualHashes:ah,geometry:rows,roi:roiRows},null,2));
}finally{await browser.close()}
