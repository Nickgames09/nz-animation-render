import {chromium} from '../claude-lowpoly-proof/node_modules/playwright/index.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const SEG=Number(process.argv[2]), START=SEG*90, END=START+90, FPS=30;
if(![0,1,2].includes(SEG))throw Error('segment 0..2');
const base=path.dirname(new URL(import.meta.url).pathname),root=path.join(base,'work');
const out=path.join(base,'out');fs.mkdirSync(path.join(out,'frames'),{recursive:true});
const chrome=process.env.CHROME;if(!chrome||!fs.existsSync(chrome))throw Error('Installed Chrome required');
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const allowed=pathToFileURL(root+'/').href;
 await page.route('**/*',r=>r.request().url().startsWith(allowed)?r.continue():r.abort());
 await page.goto(pathToFileURL(path.join(root,'index.html')).href,{waitUntil:'load'});
 await page.waitForFunction(()=>typeof window.seek==='function',{timeout:60000});
 const seek=async t=>{await page.evaluate(v=>window.seek(v),t);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));};
 const digest=b=>createHash('sha256').update(b).digest('hex');
 const det=[],qa=[];
 for(const f of [START,START+44,END-1]){
   await seek(f/FPS);const a=await page.screenshot({type:'jpeg',quality:94});
   const q=await page.evaluate(()=>window.nzState());qa.push(q);
   await seek(0);await seek(f/FPS);const b=await page.screenshot({type:'jpeg',quality:94});
   const same=digest(a)===digest(b);det.push({frame:f,same});
   if(!same)throw Error('Non-deterministic native seek at '+f);
 }
 fs.writeFileSync(path.join(out,'determinism.json'),JSON.stringify(det,null,2));
 fs.writeFileSync(path.join(out,'sample-qa.json'),JSON.stringify(qa,null,2));
 const hashes=[],begin=Date.now();let duplicate=0,last;
 for(let f=START;f<END;f++){
   await seek(f/FPS);const image=await page.screenshot({path:path.join(out,'frames','f'+String(f).padStart(4,'0')+'.jpg'),type:'jpeg',quality:93});
   const h=digest(image);hashes.push(h);if(last===h)duplicate++;last=h;
   if((f-START)%30===0)console.log('frame',f,'/',END);
 }
 if(errors.length)throw Error(errors.join('\n'));
 fs.writeFileSync(path.join(out,'frames.json'),JSON.stringify({segment:SEG,start:START,end:END,frames:hashes.length,fps:FPS,seconds:(Date.now()-begin)/1000,adjacent_duplicate:duplicate,hashes},null,2));
}finally{await browser.close();}
