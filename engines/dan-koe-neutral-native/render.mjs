import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import {chromium} from 'playwright';
import {compile,check,N,FPS} from './motion.mjs';
const need=(v,m)=>{if(!v)throw Error(m)},hash=b=>createHash('sha256').update(b).digest('hex');
const root=path.dirname(fileURLToPath(import.meta.url)),allowed=pathToFileURL(root+'/').href,folder=path.resolve('dan-koe-native-out'),chrome=process.env.CHROME;
need(chrome&&fs.existsSync(chrome),'already installed Chrome');fs.mkdirSync(folder);fs.mkdirSync(path.join(folder,'frames'));
const cfg=compile({profile:'branch-contact-v1',fps:60,duration:5.5}),analytic=check(cfg);
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--disable-background-networking']});
const diff=(x,y)=>{let z=0;for(let i=0;i<x.length;i++)z+=Math.abs(x[i]-y[i]);return z/x.length};
try{
 const page=await browser.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',r=>r.request().url().startsWith(allowed)||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(allowed+'index.html',{waitUntil:'load',timeout:240000});await page.waitForFunction(()=>typeof window.nzCapture==='function',undefined,{timeout:240000});
 const cdp=await page.context().newCDPSession(page);
 async function evaluate(expression){const q=await cdp.send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});need(!q.exceptionDetails&&!errors.length,'native CDP exception '+JSON.stringify(q.exceptionDetails||errors));return q.result.value}
 const ready=await evaluate('window.nzReady');need(ready.canvas.join()==='1080,1920'&&ready.renderer==='native Canvas2D'&&ready.fps===FPS&&ready.frames===N,'actual native readiness');
 const cap=async(f,exact=false)=>{const a=await evaluate('window.nzCapture('+f+','+exact+')');need(a.f===f,'native frame identity');const jpg=Buffer.from(a.jpg.split(',')[1],'base64'),roi=Buffer.from(a.roi,'base64');need(jpg.length>1000&&roi.length===75000,'actual native bytes');return {geom:a.geometry,jpg,roi,rgba:a.rgba,hash:hash(jpg),geomHash:hash(JSON.stringify(a.geometry))}};
 for(let f=0;f<8;f++)await cap(f);
 const indices=[329,290,240,200,160,120,80,40,1,0],seeks=[];
 for(const f of indices){const a=await cap(f,true);await cap((f+151)%N);const b=await cap(f,true);const q=x=>({jpg:x.hash,geom:x.geomHash,rgba:x.rgba,roi:hash(x.roi)});need(JSON.stringify(q(a))===JSON.stringify(q(b)),'actual exact native CDP reverse '+f);seeks.push({f,first:q(a),reverse:q(b)})}
 const frames=[],geometry=[],rois=[];
 for(let f=0;f<N;f++){const a=await cap(f);fs.writeFileSync(path.join(folder,'frames','f'+String(f).padStart(4,'0')+'.jpg'),a.jpg);frames.push(a.hash);geometry.push(a.geom);rois.push(a.roi);if(indices.includes(f)){const s=seeks.find(s=>s.f===f);need(s.first.jpg===a.hash&&s.first.geom===a.geomHash&&s.first.roi===hash(a.roi),'reverse actual source binding');}if(f%60===0)console.log(f+'/'+N)}
 const adjacent=rois.slice(1).map((b,i)=>diff(b,rois[i])),lag=rois.slice(30).map((b,i)=>diff(b,rois[i]));
 need(new Set(frames).size===N&&adjacent.every(v=>v>0)&&Math.min(...lag)>.2&&!errors.length,'actual native source/branch ROI motion');
 fs.writeFileSync(path.join(folder,'roi.bin'),Buffer.concat(rois));
 fs.writeFileSync(path.join(folder,'native.json'),JSON.stringify({ready,analytic,frames,geometry,seeks,warmup:8,roi:{hashes:rois.map(hash),pairs:adjacent.length,minAdjacent:Math.min(...adjacent),lagPairs:lag.length,minLag30:Math.min(...lag)}}));
}finally{await browser.close()}
