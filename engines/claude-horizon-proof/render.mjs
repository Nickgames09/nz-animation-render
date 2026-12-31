import {chromium} from 'playwright';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import T from './timeline.cjs';
const {FPS,FRAMES}=T,root=pathToFileURL(path.resolve('.')+'/').href,folder=path.resolve('out'),chrome=process.env.CHROME;
if(!chrome||!fs.existsSync(chrome))throw Error('Installed Chrome only');fs.mkdirSync(path.join(folder,'frames'),{recursive:true});
const hash=x=>createHash('sha256').update(x).digest('hex');
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',r=>r.request().url().startsWith(root)||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(root+'scene.html',{waitUntil:'load',timeout:240000});await page.waitForFunction(()=>typeof window.seek==='function',undefined,{timeout:240000});
 const status=await page.evaluate(()=>({canvas:[document.querySelector('canvas').width,document.querySelector('canvas').height]}));if(status.canvas.join()!=='720,1280')throw Error(JSON.stringify(status));
 const seek=async t=>{const s=await page.evaluate(t=>window.seek(t),t);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));return s};
 const qa=[];
 for(const t of [.35,2.5,2.9,4.8,5.2,5.4666666667,6.5,7.7333333333]){await seek(t);const a=await page.screenshot({timeout:120000});await seek(.1);await seek(t);const b=await page.screenshot({timeout:120000});let same=hash(a)===hash(b);qa.push({t,same});if(!same)throw Error('Non-deterministic seek '+t);fs.writeFileSync(path.join(folder,'still-'+Math.round(t*FPS)+'.png'),a)}
 fs.writeFileSync(path.join(folder,'determinism.json'),JSON.stringify(qa,null,2));
 const m=[],hs=[];
 for(let f=0;f<FRAMES;f++){
  const s=await seek(f/FPS),e=T.stateAt(f/FPS);if(!s||s.f!==f||s.world!==e.world||Math.abs(s.x-e.x)>1e-6||Math.abs(s.title-e.title)>1e-6||s.curve.some((v,i)=>Math.abs(v-e.curve[i])>1e-6))throw Error('Wrong native seek '+f);
  if(s.world==='orbit'&&(!s.station||s.station.bbox.some((v,i)=>Math.abs(v-e.station.bbox[i])>1e-6)||s.station.bbox[0]<25||s.station.bbox[2]>1055||s.station.bbox[1]<585||s.station.bbox[3]>795))throw Error('Orbit outside ROI/title gap '+f);
  m.push(s);const a=await page.screenshot({path:path.join(folder,'frames','f'+String(f).padStart(4,'0')+'.jpg'),type:'jpeg',quality:94,timeout:120000});hs.push(hash(a));if(f%60===0)console.log(f+'/'+FRAMES);
 }
 fs.writeFileSync(path.join(folder,'motion.json'),JSON.stringify(m,null,2));fs.writeFileSync(path.join(folder,'frames.json'),JSON.stringify({nativeFrames:hs.length,nativeUnique:new Set(hs).size,sha256:hs},null,2));
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close()}
