// Candidate actual WebGL QA; not executed during analytic preflight.
import {chromium} from 'playwright';
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';
import {FRAME_COUNT,FPS} from './timeline.mjs';
const folder=path.resolve(process.argv[2]||'out'),chrome=process.env.CHROME;
if(!chrome||!fs.existsSync(chrome))throw Error('Existing working Chrome is required; do not install browser');
fs.mkdirSync(path.join(folder,'frames'),{recursive:true});
const base=path.dirname(new URL(import.meta.url).pathname),root=pathToFileURL(base+'/').href;
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)});
 page.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text());console.error('CONSOLE ERROR',msg.text())}});
 await page.route('**/*',r=>r.request().url().startsWith(root)?r.continue():r.abort());
 await page.goto(pathToFileURL(path.join(base,'scene.html')).href,{waitUntil:'load'});
 await page.waitForFunction(()=>typeof window.seek==='function',null,{timeout:120000});
 const seek=async t=>{const m=await page.evaluate(t=>window.seek(t),t);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));if(errors.length)throw Error(errors.join('\n'));return m};
 const hash=x=>createHash('sha256').update(x).digest('hex');
 const determinism=[];
 for(const t of [.2,1.12,2.47,4.88,5.6,7.4,8.3,9.5,10.4,12.1,14.7]){
  await seek(t);const a=await page.screenshot({timeout:120000});await seek(0);await seek(t);const b=await page.screenshot({timeout:120000});
  const same=hash(a)===hash(b);determinism.push({t,same});if(!same)throw Error('Non-deterministic seek '+t);
 }
 fs.writeFileSync(path.join(folder,'determinism.json'),JSON.stringify(determinism,null,2));
 const all=[], hashes=new Set();
 for(let f=0;f<FRAME_COUNT;f++){
  const m=await seek(f/FPS),support=m.support==='both'?[0,1]:[m.support==='L'?0:1];
  if((m.support==='both'?m.knees.some(v=>Math.abs(v)>3):support.some(j=>m.knees[j]>30)||m.knees.some(v=>v>65))||(m.pictureAngle>1e-8&&m.pictureAngle<Math.PI-1e-8&&m.gripWeight<.995)||support.some(j=>Math.abs(m.feet[j])>.022)||m.feet.some(y=>y<-.022)||m.footError.some(x=>x>.026)||m.friendFeet.some(y=>Math.abs(y)>.025)||m.grip>.065||
      m.boxes.some(([x0,y0,x1,y1])=>x0<-.92||x1>.92||y0<-.90||y1>.90))throw Error('Actual native contact/full-box QA failed at '+f+' '+JSON.stringify(m));
  const img=await page.screenshot({path:path.join(folder,'frames','f'+String(f).padStart(4,'0')+'.jpg'),type:'jpeg',quality:94,timeout:120000});
  const h=hash(img);if(hashes.has(h))throw Error('Duplicate source frame '+f);hashes.add(h);all.push(m);
  if(f%60===0)console.log(f+'/'+FRAME_COUNT);
 }
 fs.writeFileSync(path.join(folder,'motion.json'),JSON.stringify(all,null,2));fs.writeFileSync(path.join(folder,'source-frames.json'),JSON.stringify({frames:FRAME_COUNT,fps:FPS,unique:hashes.size,rendered:true,publication:false,art_approved:false},null,2));
}finally{await browser.close();}
