import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import {chromium} from 'playwright';
import {compile,state,check,N,FPS} from './motion.mjs';
const need=(v,m)=>{if(!v)throw Error(m)},hash=x=>createHash('sha256').update(x).digest('hex');
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname)),allowed=pathToFileURL(root+'/').href,folder=path.resolve('horizon-native-out'),chrome=process.env.CHROME;
need(chrome&&fs.existsSync(chrome),'already installed runner Chrome');fs.mkdirSync(folder);fs.mkdirSync(path.join(folder,'frames'));
const cfg=compile({profile:'wheel-arc-v1',fps:60,duration:7.8}),analytic=check(cfg);
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
const diff=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-b[i]);return s/a.length};
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',r=>r.request().url().startsWith(allowed)||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(allowed+'index.html',{waitUntil:'load',timeout:240000});await page.waitForFunction(()=>typeof window.nzCapture==='function',undefined,{timeout:240000});
 const ready=await page.evaluate(()=>window.nzReady);need(ready.canvas.join()==='720,1280'&&ready.fps===FPS&&ready.frames===N&&ready.grain===0,'actual native ready');
 const cap=async(f,exact=false)=>{const a=await page.evaluate(([f,e])=>window.nzCapture(f,e),[f,exact]);need(a.f===f&&!errors.length,'actual capture error '+errors.join(';'));const jpg=Buffer.from(a.jpg.split(',')[1],'base64'),roi=Buffer.from(a.roi,'base64'),pre=Buffer.from(a.pre,'base64');need(jpg.length>1000&&roi.length===27000&&pre.length===27000,'actual source bytes');return {geom:a.geometry,jpg,roi,pre,exact:a.exact,hash:hash(jpg),geomHash:hash(JSON.stringify(a.geometry))};};
 for(let f=0;f<8;f++)await cap(f);
 const indices=[467,400,330,270,180,90,30,0],seeks=[];
 for(const f of indices){const a=await cap(f,true);await cap((f+157)%N);const b=await cap(f,true);const q=x=>({jpg:x.hash,geom:x.geomHash,...x.exact});need(JSON.stringify(q(a))===JSON.stringify(q(b)),'actual exact reverse '+f);seeks.push({f,first:q(a),reverse:q(b)});}
 const frames=[],rois=[],pres=[],geoms=[];
 for(let f=0;f<N;f++){
  const a=await cap(f);fs.writeFileSync(path.join(folder,'frames','f'+String(f).padStart(4,'0')+'.jpg'),a.jpg);
  frames.push(a.hash);rois.push(a.roi);pres.push(a.pre);geoms.push(a.geom);
  if(indices.includes(f)){const s=seeks.find(s=>s.f===f);need(s.first.jpg===a.hash&&s.first.geom===a.geomHash&&s.first.roi===hash(a.roi)&&s.first.prefilm===hash(a.pre),'reverse binding frame '+f);}
  if(f%60===0)console.log(f+'/'+N);
 }
 need(new Set(frames).size===N&&!errors.length,'native actual source unique');
 fs.writeFileSync(path.join(folder,'roi.bin'),Buffer.concat(rois));fs.writeFileSync(path.join(folder,'prefilm.bin'),Buffer.concat(pres));
 const metrics=rows=>{const adjacent=rows.slice(1).map((r,i)=>diff(r,rows[i]));const ix=[330,345,360,375,390,405,420,435,437],tail=ix.map(i=>({start:i,end:i+30,mae:diff(rows[i],rows[i+30])}));need(adjacent.every(v=>v>0)&&tail.every(v=>v.mae>=1.2),'actual physical ROI motion');return {hashes:rows.map(hash),pairs:adjacent.length,minAdjacent:Math.min(...adjacent),tail};};
 const native={ready,analytic,frames,geoms,seeks,warmup:8,roi:metrics(rois),prefilm:metrics(pres)};
 fs.writeFileSync(path.join(folder,'native.json'),JSON.stringify(native));
}finally{await browser.close()}
