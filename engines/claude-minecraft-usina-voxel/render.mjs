import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const FPS=60,FRAME_COUNT=360;
const folder=path.resolve(process.argv[2]||'out'), chrome=process.env.CHROME;
if(!chrome||!fs.existsSync(chrome))throw Error('Installed Chrome is required; do not install a browser');
fs.mkdirSync(path.join(folder,'frames'),{recursive:true});
const base=path.dirname(new URL(import.meta.url).pathname),root=pathToFileURL(base+'/').href;
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
 await page.route('**/*',r=>r.request().url().startsWith(root)?r.continue():r.abort());
 await page.goto(pathToFileURL(path.join(base,'scene.html')).href,{waitUntil:'load'});
 await page.waitForFunction(()=>document.getElementById('cap1').children.length>0,{timeout:30000});
 await page.evaluate(()=>document.fonts.ready);
 if(!await page.evaluate(()=>document.fonts.check('700 92px Pixelify')))throw Error('bundled Pixelify font unavailable');
 // This is the original template's public event, not an altered timeline.
 const seek=async t=>{await page.evaluate(t=>window.dispatchEvent(new CustomEvent('hf-seek',{detail:{time:t}})),t);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));};
 const hash=x=>createHash('sha256').update(x).digest('hex');
 const qa=[];
 for(const t of [0.3,2.15,4.66,5.8]){
  await seek(t);const a=await page.screenshot();await seek(0);await seek(t);const b=await page.screenshot();
  const same=hash(a)===hash(b);qa.push({t,same});if(!same)throw Error('Non-deterministic seek '+t);
 }
 fs.writeFileSync(path.join(folder,'determinism.json'),JSON.stringify(qa,null,2));
 for(let f=0;f<FRAME_COUNT;f++){
  await seek(f/FPS);await page.screenshot({path:path.join(folder,'frames','f'+String(f).padStart(4,'0')+'.jpg'),type:'jpeg',quality:94});
  if(f%30===0)console.log(f+'/'+FRAME_COUNT);
 }
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close();}
