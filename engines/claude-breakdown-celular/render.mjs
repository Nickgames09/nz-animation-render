// Existing lock, system Chrome, 480 direct 60fps seeks. No duplicate-frame interpolation.
import {chromium} from 'playwright';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import {FPS,FRAME_COUNT} from './timeline.mjs';
const folder=path.resolve(process.argv[2]||'out'),chrome=process.env.CHROME;
if(!chrome||!fs.existsSync(chrome))throw Error('Installed Chrome required');
fs.mkdirSync(path.join(folder,'frames'),{recursive:true});
const base=path.dirname(new URL(import.meta.url).pathname),root=pathToFileURL(base+'/').href;
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
 await page.route('**/*',r=>r.request().url().startsWith(root)||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(pathToFileURL(path.join(base,'scene.html')).href,{waitUntil:'load'});
 await page.waitForFunction(()=>typeof window.seek==='function',{timeout:45000});
 const seek=async t=>{const m=await page.evaluate(t=>window.seek(t),t);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));return m;};
 const hash=x=>createHash('sha256').update(x).digest('hex'),qa=[],all=[];
 for(const t of [.4,2.1,3.9,4.7,6.2,7.7]){await seek(t);const a=await page.screenshot();await seek(0);await seek(t);const b=await page.screenshot();const same=hash(a)===hash(b);qa.push({t,same});if(!same)throw Error('Non-deterministic seek '+t);}
 fs.writeFileSync(path.join(folder,'determinism.json'),JSON.stringify(qa,null,2));
 for(let f=0;f<FRAME_COUNT;f++){
  const m=await seek(f/FPS),[x0,y0,x1,y1]=m.bounds;
  if(!m.bounds.every(Number.isFinite)||x0<55||x1>(f/FPS<4.12?1000:650)||y0<325||y1>1450)throw Error('Model outside its staged safe area frame '+f+' '+JSON.stringify(m.bounds));
  const visible=m.labels.filter(l=>l.opacity>.15).sort((a,b)=>a.rank-b.rank);
  for(let i=0;i<visible.length;i++){
   const a=visible[i],b=visible[i-1];if(a.wordOverflow||a.noteOverflow||a.anchor[0]>660||a.box[0]<455||a.box[2]>660||a.box[1]<258||a.box[3]>1000||b&&a.box[1]-b.box[3]<12)throw Error('Label layout at frame '+f+' '+JSON.stringify(a));
  }
  all.push(m);await page.screenshot({path:path.join(folder,'frames','f'+String(f).padStart(4,'0')+'.jpg'),type:'jpeg',quality:94});
  if(f%90===0)console.log(f+'/'+FRAME_COUNT);
 }
 fs.writeFileSync(path.join(folder,'motion.json'),JSON.stringify(all,null,2));if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close();}
