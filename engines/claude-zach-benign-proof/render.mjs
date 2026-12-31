import {chromium} from 'playwright';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import {FPS,DURATION,FRAMES} from './src/timeline.mjs';
const root=pathToFileURL(path.resolve('.')+'/').href,folder=path.resolve('out'),chrome=process.env.CHROME;
if(!chrome||!fs.existsSync(chrome))throw Error('Installed Chrome only');
fs.mkdirSync(path.join(folder,'frames'),{recursive:true});
const hash=x=>createHash('sha256').update(x).digest('hex');
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',r=>r.request().url().startsWith(root)||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(root+'index.html?render=1',{waitUntil:'load',timeout:90000});
 await page.waitForFunction(()=>typeof window.renderAt==='function'&&window.ready,{timeout:90000});
 await page.evaluate(()=>window.ready);
 const status=await page.evaluate(()=>({duration:window.DURATION,canvas:[document.querySelector('canvas').width,document.querySelector('canvas').height]}));
 if(status.duration!==DURATION||status.canvas.join()!=='720,1280')throw Error(JSON.stringify(status));
 const seek=async t=>{const state=await page.evaluate(t=>{window.renderAt(t);return window.NZ_BENIGN_MOTION_LAST},t);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));return state};
 const qa=[];for(const t of [0,.8,2.9,3.05,4.2,5.95,6.05,7.4,8.95]){await seek(t);const a=await page.screenshot();await seek(.28);await seek(t);const b=await page.screenshot();let same=hash(a)===hash(b);qa.push({t,same});if(!same)throw Error('Non-deterministic seek '+t);fs.writeFileSync(path.join(folder,'still-'+t+'.png'),a)}
 fs.writeFileSync(path.join(folder,'determinism.json'),JSON.stringify(qa,null,2));
 const states=[],hs=[];
 for(let f=0;f<FRAMES;f++){
  const m=await seek(f/FPS);if(!m||m.frame!==f||Math.abs(m.t-f/FPS)>1e-7)throw Error('Wrong native seek '+f);
  states.push(m);const a=await page.screenshot({path:path.join(folder,'frames','f'+String(f).padStart(4,'0')+'.png')});hs.push(hash(a));if(f%120===0)console.log(f+'/'+FRAMES);
 }
 fs.writeFileSync(path.join(folder,'motion.json'),JSON.stringify(states,null,2));
 fs.writeFileSync(path.join(folder,'frames.json'),JSON.stringify({nativeFrames:hs.length,nativeUnique:new Set(hs).size,sha256:hs},null,2));
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close()}
