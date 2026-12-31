import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const SEG=Number(process.argv[2]),START=SEG*280,END=START+280,FPS=60;
if(![0,1,2].includes(SEG))throw Error('segment 0..2');
const base=path.dirname(new URL(import.meta.url).pathname),root=base;
const out=path.join(base,'out');fs.mkdirSync(path.join(out,'frames'),{recursive:true});
const chrome=process.env.CHROME;if(!chrome||!fs.existsSync(chrome))throw Error('Installed Chrome required');
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
const allowed=pathToFileURL(root+'/').href,digest=b=>createHash('sha256').update(b).digest('hex'),canonical=s=>JSON.stringify(s,(_,v)=>typeof v==='number'?Math.round(v*1e7)/1e7:v);
const fromUrl=s=>{if(!s.startsWith('data:image/jpeg;base64,'))throw Error('incorrect output type');return Buffer.from(s.slice('data:image/jpeg;base64,'.length),'base64')};
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',r=>r.request().url().startsWith(allowed)?r.continue():r.abort());
 await page.goto(pathToFileURL(path.join(root,'scene.html')).href,{waitUntil:'load'});
 await page.waitForFunction(()=>typeof window.nzOutput==='function',{timeout:60000});
 await page.evaluate(()=>document.fonts.load('700 48px Pixelify'));
 if(!await page.evaluate(()=>document.fonts.check('700 48px Pixelify')))throw Error('bundled Pixelify font unavailable');
 async function capture(t){
   const a=await page.evaluate(v=>{window.seek(v);return {snapshot:window.nzSnapshot(),encoded:window.nzOutput(.94)}},t);
   const jpg=fromUrl(a.encoded);
   return {snapshot:a.snapshot,jpg,hash:digest(jpg),stateHash:digest(canonical(a.snapshot.state))};
 }
 const det=[],qa=[];
 for(const f of [START,START+70,START+140,START+210,END-1]){
  const a=await capture(f/FPS);await page.evaluate(()=>window.seek(0));const b=await capture(f/FPS);
  const d={frame:f,same:a.hash===b.hash,stateEqual:a.stateHash===b.stateHash,glEqual:a.snapshot.pixelHash===b.snapshot.pixelHash,compositeEqual:a.snapshot.outputHash===b.snapshot.outputHash,a:{image:a.hash,gl:a.snapshot.pixelHash,composite:a.snapshot.outputHash,state:a.stateHash},b:{image:b.hash,gl:b.snapshot.pixelHash,composite:b.snapshot.outputHash,state:b.stateHash}};
  det.push(d);qa.push(a.snapshot.state.q);fs.writeFileSync(path.join(out,'determinism.json'),JSON.stringify(det,null,2));fs.writeFileSync(path.join(out,'sample-qa.json'),JSON.stringify(qa,null,2));
  if(!d.same||!d.glEqual||!d.stateEqual||!d.compositeEqual){
   fs.writeFileSync(path.join(out,'patched-'+f+'-a.jpg'),a.jpg);fs.writeFileSync(path.join(out,'patched-'+f+'-b.jpg'),b.jpg);
   fs.writeFileSync(path.join(out,'patched-'+f+'-states.json'),JSON.stringify({a:a.snapshot.state,b:b.snapshot.state},null,2));
   throw Error('Non-deterministic composite seek at '+f+': '+JSON.stringify(d));
  }
 }
 const hashes=[],begin=Date.now();let duplicate=0,last;
 for(let f=START;f<END;f++){
  const a=await page.evaluate(t=>{window.seek(t);return window.nzOutput(.93)},f/FPS);const b=fromUrl(a);
  fs.writeFileSync(path.join(out,'frames','f'+String(f).padStart(4,'0')+'.jpg'),b);
  const h=digest(b);hashes.push(h);if(last===h)duplicate++;last=h;
  if((f-START)%60===0)console.log('frame',f,'/',END);
 }
 if(errors.length)throw Error(errors.join('\n'));
 fs.writeFileSync(path.join(out,'frames.json'),JSON.stringify({segment:SEG,start:START,end:END,frames:hashes.length,fps:FPS,seconds:(Date.now()-begin)/1000,adjacent_duplicate:duplicate,hashes},null,2));
}finally{await browser.close();}
