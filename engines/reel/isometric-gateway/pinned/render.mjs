import {chromium} from 'playwright';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';
const FPS=60,COUNT=540,folder=path.resolve('out'),root=pathToFileURL(path.resolve('.')+'/').href;
const hash=x=>createHash('sha256').update(x).digest('hex');fs.mkdirSync(path.join(folder,'frames'),{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--allow-file-access-from-files']});
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',r=>r.request().url().startsWith(root)||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(root+'index.html',{waitUntil:'load'});await page.waitForFunction(()=>window.__ready===true,{timeout:45000});
 const status=await page.evaluate(()=>({error:window.__error??null,fps:window.SHOWCASE?.fps,duration:window.SHOWCASE?.duration,step:RS.def?.step??null,canvas:[document.querySelector('canvas').width,document.querySelector('canvas').height]}));
 if(status.error||status.fps!==FPS||status.duration!==9||status.step!==null||status.canvas.join()!=='720,1280')throw Error(JSON.stringify(status));
 const seek=async t=>Buffer.from(await page.evaluate(t=>{window.renderAt(t);return document.querySelector('#c').toDataURL('image/png').split(',')[1]},t),'base64');
 const qa=[];
 for(const t of [0,1.7,3.8,5.25,6.25,400/60,425/60,7.9,8.98]){const a=await seek(t);await seek(0.22);const b=await seek(t);let same=hash(a)===hash(b);qa.push({t,same});if(!same)throw Error('non deterministic seek '+t);fs.writeFileSync(path.join(folder,'still-'+t+'.png'),a);}
 fs.writeFileSync(path.join(folder,'determinism.json'),JSON.stringify(qa,null,2));
 let hs=[],motion=[];
 for(let f=0;f<COUNT;f++){const a=await seek(f/FPS),h=hash(a);hs.push(h);const m=await page.evaluate(()=>window.NZ_PHYSICS_LAST);if(m.frame!==f||Math.abs(m.t-f/FPS)>1e-6)throw Error('Missing actual seek state '+f);motion.push(m);fs.writeFileSync(path.join(folder,'frames','f'+String(f).padStart(4,'0')+'.png'),a);if(f%120===0)console.log(f+'/'+COUNT);}
 fs.writeFileSync(path.join(folder,'motion.json'),JSON.stringify(motion,null,2));
 fs.writeFileSync(path.join(folder,'frames.json'),JSON.stringify({count:hs.length,unique:new Set(hs).size,adjacentDuplicates:hs.filter((h,i)=>i>0&&hs[i-1]===h).length,sha256:hs},null,2));
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close();}
