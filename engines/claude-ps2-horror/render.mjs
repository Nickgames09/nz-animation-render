// Existing NZ pinned Playwright + system Chrome, no setup or browser installation. Every frame is sought natively.
import {chromium} from 'playwright';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import {FPS,FRAME_COUNT} from './timeline.mjs';
const folder=path.resolve(process.argv[2]||'out'),chrome=process.env.CHROME;
if(!chrome||!fs.existsSync(chrome))throw Error('Installed Chrome is required');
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
 for(const t of [.6,3.6,4.65,7.6,11.9,13.75]){await seek(t);const a=await page.screenshot();await seek(0);await seek(t);const b=await page.screenshot();const same=hash(a)===hash(b);qa.push({t,same});if(!same)throw Error('Non-deterministic seek '+t);}
 fs.writeFileSync(path.join(folder,'determinism.json'),JSON.stringify(qa,null,2));
 for(let f=0;f<FRAME_COUNT;f++){
  const m=await seek(f/FPS);if(!m.frame.flat().every(Number.isFinite)||!Number.isFinite(m.carHeight)||m.carHeight>2.6||m.frame.some(p=>Math.abs(p[0])>.94||Math.abs(p[1])>.91))throw Error('Vehicle crop or nonfinite geometry at '+f+' '+JSON.stringify(m));
  all.push(m);await page.screenshot({path:path.join(folder,'frames','f'+String(f).padStart(4,'0')+'.jpg'),type:'jpeg',quality:93});if(f%60===0)console.log(f+'/'+FRAME_COUNT);
 }
 fs.writeFileSync(path.join(folder,'motion.json'),JSON.stringify(all,null,2));
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close();}

