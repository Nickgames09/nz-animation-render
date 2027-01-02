import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import {chromium} from 'playwright';
import {compile,check,N,FPS,ROI} from './motion.mjs';
const need=(v,m)=>{if(!v)throw Error(m)},hash=x=>createHash('sha256').update(x).digest('hex');
const root=path.dirname(fileURLToPath(import.meta.url)),allowed=pathToFileURL(root+'/').href,folder=path.resolve('vox-native-out'),chrome=process.env.CHROME;
need(chrome&&fs.existsSync(chrome),'already installed runner Chrome');fs.mkdirSync(folder);fs.mkdirSync(path.join(folder,'frames'));
const cfg=compile({profile:'paper-hinges-v1',fps:60,duration:8}),analytic=check(cfg),SIZE=ROI[2]*ROI[3]/4;
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
const diff=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-b[i]);return s/a.length};
const changed=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-b[i])>12;return s/a.length};
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',r=>r.request().url().startsWith(allowed)||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(allowed+'index.html',{waitUntil:'load',timeout:240000});await page.waitForFunction(()=>typeof window.nzCapture==='function',undefined,{timeout:240000});
 const ready=await page.evaluate(()=>window.nzReady);need(ready.revision==='169'&&ready.canvas.join()==='720,1280'&&ready.fps===FPS&&ready.frames===N&&ready.grain===0&&ready.roi.join()===ROI.join(),'native ready');
 const cap=async(f,exact=false)=>{const a=await page.evaluate(([f,e])=>window.nzCapture(f,e),[f,exact]);need(a.f===f&&!errors.length,'actual capture error '+errors.join(';'));const png=Buffer.from(a.png.split(',')[1],'base64'),roi=Buffer.from(a.roi,'base64'),pre=Buffer.from(a.pre,'base64');need(png.length>1000&&roi.length===SIZE&&pre.length===SIZE,'actual source bytes');return {geom:a.geometry,png,roi,pre,exact:a.exact,hash:hash(png),geomHash:hash(JSON.stringify(a.geometry))};};
 for(let f=0;f<8;f++)await cap(f);
 const indices=[479,420,360,300,240,180,90,0],seeks=[];
 for(const f of indices){const a=await cap(f,true);await cap((f+153)%N);const b=await cap(f,true);const q=x=>({png:x.hash,geom:x.geomHash,...x.exact});need(JSON.stringify(q(a))===JSON.stringify(q(b)),'actual exact reverse '+f);seeks.push({f,first:q(a),reverse:q(b)});}
 const frames=[],rois=[],pres=[],geoms=[];
 for(let f=0;f<N;f++){
  const a=await cap(f);fs.writeFileSync(path.join(folder,'frames','f'+String(f).padStart(4,'0')+'.png'),a.png);
  frames.push(a.hash);rois.push(a.roi);pres.push(a.pre);geoms.push(a.geom);
  if(indices.includes(f)){const s=seeks.find(s=>s.f===f);need(s.first.png===a.hash&&s.first.geom===a.geomHash&&s.first.roi===hash(a.roi)&&s.first.pregrain===hash(a.pre),'reverse binding frame '+f);}
  if(f%60===0)console.log(f+'/'+N);
 }
 need(new Set(frames).size===N&&!errors.length,'actual source unique');
 fs.writeFileSync(path.join(folder,'roi.bin'),Buffer.concat(rois));fs.writeFileSync(path.join(folder,'pregrain.bin'),Buffer.concat(pres));
 const metrics=rows=>{const adjacent=rows.slice(1).map((r,i)=>diff(r,rows[i])),starts=[...new Set([...Array.from({length:36},(_,i)=>i*12),431])],windows=starts.map(i=>{let m=0;for(let j=i+1;j<=i+48;j++)m=Math.max(m,changed(rows[i],rows[j]));return {start:i,end:i+48,changed_ratio:m}});need(adjacent.every(v=>v>0)&&windows.every(v=>v.changed_ratio>=.004),'actual physical preprint/ROI historical gate');return {hashes:rows.map(hash),pairs:adjacent.length,minAdjacent:Math.min(...adjacent),windows,minChanged:Math.min(...windows.map(x=>x.changed_ratio))}};
 fs.writeFileSync(path.join(folder,'native.json'),JSON.stringify({ready,analytic,frames,geoms,seeks,warmup:8,roi:metrics(rois),pregrain:metrics(pres)}));
}finally{await browser.close()}
