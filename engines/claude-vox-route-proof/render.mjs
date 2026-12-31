import {chromium} from 'playwright';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import T from './timeline.cjs';
const {FPS,FRAMES}=T,root=pathToFileURL(path.resolve('.')+'/').href,folder=path.resolve('out'),chrome=process.env.CHROME;
if(!chrome||!fs.existsSync(chrome))throw Error('Installed Chrome only');fs.mkdirSync(path.join(folder,'frames'),{recursive:true});
const hash=x=>createHash('sha256').update(x).digest('hex');
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',r=>r.request().url().startsWith(root)||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(root+'scene.html',{waitUntil:'load',timeout:180000});await page.waitForFunction(()=>window.__built===true&&typeof window.seek==='function',undefined,{timeout:180000});
 const status=await page.evaluate(()=>({canvas:[document.querySelector('canvas').width,document.querySelector('canvas').height],fps:document.getElementById('root').dataset.fps}));
 if(status.canvas.join()!=='720,1280'||status.fps!=='60')throw Error(JSON.stringify(status));
 const seek=async t=>{const s=await page.evaluate(t=>window.seek(t),t);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));return s};
 const qa=[];
 for(const t of [.1,1.3,1.8,2.3,3.5,4.8,6.2,7.95]){await seek(t);const a=await page.screenshot({timeout:120000});await seek(.2);await seek(t);const b=await page.screenshot({timeout:120000});let same=hash(a)===hash(b);qa.push({t,same});if(!same)throw Error('Non-deterministic seek '+t);fs.writeFileSync(path.join(folder,'still-'+t+'.png'),a)}
 fs.writeFileSync(path.join(folder,'determinism.json'),JSON.stringify(qa,null,2));
 const m=[],hs=[],frame_ms=[];
 for(let f=0;f<FRAMES;f++){const start=Date.now();const s=await seek(f/FPS);if(!s||s.frame!==f||Math.abs(s.t-f/FPS)>1e-7)throw Error('Wrong native seek '+f);m.push(s);const a=await page.screenshot({path:path.join(folder,'frames','f'+String(f).padStart(4,'0')+'.png'),timeout:120000});hs.push(hash(a));frame_ms.push(Date.now()-start);if(f%120===0)console.log(f+'/'+FRAMES)}
 const sorted=frame_ms.slice().sort((a,b)=>a-b);fs.writeFileSync(path.join(folder,'frame-timing.json'),JSON.stringify({native_frames:FRAMES,mean_ms:frame_ms.reduce((a,b)=>a+b,0)/FRAMES,p50_ms:sorted[Math.floor(FRAMES*.5)],p95_ms:sorted[Math.floor(FRAMES*.95)],min_ms:sorted[0],max_ms:sorted.at(-1)},null,2));fs.writeFileSync(path.join(folder,'motion.json'),JSON.stringify(m,null,2));fs.writeFileSync(path.join(folder,'frames.json'),JSON.stringify({nativeFrames:hs.length,nativeUnique:new Set(hs).size,sha256:hs},null,2));
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close()}
