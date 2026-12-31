import {chromium} from 'playwright';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';
const spec=JSON.parse(fs.readFileSync('spec.json','utf8')),FPS=30,N=Math.round(spec.duration*FPS),folder=path.resolve(process.argv[2]||'out'),chrome=process.env.CHROME;
if(!chrome||!fs.existsSync(chrome))throw Error('Use installed Chrome only');
fs.mkdirSync(path.join(folder,'frames'),{recursive:true});
const base=path.dirname(new URL(import.meta.url).pathname),root=pathToFileURL(base+'/').href;
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error('PAGEERROR',e.stack||e.message)});page.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text());console.error('CONSOLE ERROR',msg.text())}else if(msg.type()==='warning')console.log('CONSOLE WARNING',msg.text());});
 await page.route('**/*',r=>r.request().url().startsWith(root)?r.continue():r.abort());
 await page.goto(pathToFileURL(path.join(base,'scene.html')).href,{waitUntil:'load',timeout:240000});
 await page.waitForFunction(()=>typeof window.seek==='function',undefined,{timeout:240000});
 if(errors.length)throw Error(errors.join('\n'));console.log('Native WebGL seek initialized',await page.evaluate(()=>({seek:typeof window.seek,canvas:[document.querySelector('canvas').width,document.querySelector('canvas').height]})));
 const seek=async t=>{let m=await page.evaluate(t=>window.seek(t),t);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));return m};
 const hash=x=>createHash('sha256').update(x).digest('hex'),qa=[];
 for(const t of [.35,2.5,2.9,4.8,5.2,6.7,7.6]){
   await seek(t);const a=await page.screenshot({timeout:120000});await seek(.1);await seek(t);const b=await page.screenshot({timeout:120000});
   const same=hash(a)===hash(b);qa.push({t,same});if(!same)throw Error('Non-deterministic world seek '+t);
 }
 fs.writeFileSync(path.join(folder,'determinism.json'),JSON.stringify(qa,null,2));
 const meta=[];
 for(let f=0;f<N;f++){
   const m=await seek(f/FPS);if(m.f!==f||Math.abs(m.curve[0]-1037)>1e-6||Math.abs(m.curve[1]-960)>1e-6||Math.abs(m.curve[2]-1037)>1e-6||Math.abs(m.x-(spec.startX+spec.speed*f/FPS))>1e-6)throw Error('horizon/path discontinuity at '+f);
   meta.push(m);await page.screenshot({path:path.join(folder,'frames','f'+String(f).padStart(4,'0')+'.jpg'),type:'jpeg',quality:94,timeout:120000});
   if(f%60===0)console.log(f+'/'+N);
 }
 fs.writeFileSync(path.join(folder,'motion.json'),JSON.stringify(meta,null,2));
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close();}
