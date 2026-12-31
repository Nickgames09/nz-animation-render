import puppeteer from 'puppeteer-core';
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';
const out=path.resolve(process.argv[2]||'out'),base=path.dirname(new URL(import.meta.url).pathname),root=pathToFileURL(base+'/').href;
if(!process.env.CHROME||!fs.existsSync(process.env.CHROME))throw Error('Use the NZ existing runner Chrome only');
fs.mkdirSync(path.join(out,'frames'),{recursive:true});
const browser=await puppeteer.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking'],defaultViewport:{width:720,height:1280,deviceScaleFactor:1},protocolTimeout:180000});
try{
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}});
 await page.setRequestInterception(true);page.on('request',q=>q.url().startsWith(root)||q.url()==='about:blank'?q.continue():q.abort());
 await page.goto(pathToFileURL(path.join(base,'film.html')).href,{waitUntil:'load',timeout:90000});
 await page.waitForFunction(()=>typeof window.seek==='function'&&typeof window.qa==='function',{timeout:90000});
 const qa=await page.evaluate(()=>window.qa());if(qa.fps!==60||qa.shots!==5||qa.transferError>.015)throw Error('transfer anchors '+JSON.stringify(qa));fs.writeFileSync(path.join(out,'geometry.json'),JSON.stringify(qa,null,2));
 const seek=async t=>{await page.evaluate(t=>window.seek(t),t);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)))};
 const hash=b=>createHash('sha256').update(b).digest('hex');let det=[];
 for(const t of [.5,1.9,3.1,4.55,5.6]){await seek(t);let a=await page.screenshot({type:'png'});await seek(0);await seek(t);let b=await page.screenshot({type:'png'});let same=hash(a)===hash(b);det.push({t,same});if(!same)throw Error('seek changed '+t)}
 fs.writeFileSync(path.join(out,'determinism.json'),JSON.stringify(det,null,2));
 for(let f=0;f<360;f++){await seek(f/60);await page.screenshot({path:path.join(out,'frames','f'+String(f).padStart(4,'0')+'.jpg'),type:'jpeg',quality:92});if(f%60===0)console.log('frame '+f+'/360')}
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close()}
