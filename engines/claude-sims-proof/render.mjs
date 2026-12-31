import {chromium} from '../claude-lowpoly-proof/node_modules/playwright/index.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const SEG=Number(process.argv[2]), START=SEG*90, END=START+90, FPS=30;
if(![0,1,2].includes(SEG))throw Error('segment 0..2');
const base=path.dirname(new URL(import.meta.url).pathname),root=path.join(base,'work');
const out=path.join(base,'out');fs.mkdirSync(path.join(out,'frames'),{recursive:true});
const chrome=process.env.CHROME;if(!chrome||!fs.existsSync(chrome))throw Error('Installed Chrome required');
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
const allowed=pathToFileURL(root+'/').href;
const digest=b=>createHash('sha256').update(b).digest('hex');
const canonical=s=>JSON.stringify(s,(_,v)=>typeof v==='number'?Math.round(v*1e7)/1e7:v);
async function open(name){
 const page=await browser.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',r=>r.request().url().startsWith(allowed)?r.continue():r.abort());
 await page.goto(pathToFileURL(path.join(root,name)).href,{waitUntil:'load'});
 await page.waitForFunction(()=>typeof window.seek==='function',{timeout:60000});
 return {page,errors};
}
const seek=async(page,t)=>{await page.evaluate(v=>window.seek(v),t);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));};
async function capture(page,t){
 const snapshot=await page.evaluate(v=>{window.seek(v);return window.nzSnapshot()},t);
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));
 const jpg=await page.screenshot({type:'jpeg',quality:94});
 return {snapshot,jpg,hash:digest(jpg),stateHash:digest(canonical(snapshot.state))};
}
async function compare(page,f,label){
 const a=await capture(page,f/FPS);await seek(page,0);const b=await capture(page,f/FPS);
 const d={label,frame:f,same:a.hash===b.hash,stateEqual:a.stateHash===b.stateHash,glEqual:a.snapshot.pixelHash===b.snapshot.pixelHash,a:{image:a.hash,gl:a.snapshot.pixelHash,state:a.stateHash},b:{image:b.hash,gl:b.snapshot.pixelHash,state:b.stateHash}};
 if(!d.same||!d.glEqual||!d.stateEqual){
   fs.writeFileSync(path.join(out,label+'-a.jpg'),a.jpg);fs.writeFileSync(path.join(out,label+'-b.jpg'),b.jpg);
   fs.writeFileSync(path.join(out,label+'-states.json'),JSON.stringify({a:a.snapshot.state,b:b.snapshot.state},null,2));
 }
 return {d,q:a.snapshot.state.q};
}
try{
 // Control at the exact failed frame from v1; the same native page with/without
 // canonical bone reset, no preserved GL buffer. Compare it to patched proof.
 if(SEG===2){
  const diag=[];
  const control=await open('baseline.html');
  try{
   const raw=await compare(control.page,180,'control-native');diag.push(raw.d);
   await control.page.evaluate(()=>{window.__NZ_RESET=true});
   const reset=await compare(control.page,180,'control-reset');diag.push(reset.d);
   if(control.errors.length)diag.push({errors:control.errors});
  }finally{await control.page.close();fs.writeFileSync(path.join(out,'diagnosis.json'),JSON.stringify(diag,null,2));}
 }
 const {page,errors}=await open('index.html');
 const det=[],qa=[];
 for(const f of [START,START+44,END-1]){
  const {d,q}=await compare(page,f,'patched-'+f);det.push(d);qa.push(q);
  fs.writeFileSync(path.join(out,'determinism.json'),JSON.stringify(det,null,2));
  fs.writeFileSync(path.join(out,'sample-qa.json'),JSON.stringify(qa,null,2));
  if(!d.same||!d.glEqual||!d.stateEqual)throw Error('Non-deterministic patched seek at '+f+': '+JSON.stringify(d));
 }
 const hashes=[],begin=Date.now();let duplicate=0,last;
 for(let f=START;f<END;f++){
  await seek(page,f/FPS);const image=await page.screenshot({path:path.join(out,'frames','f'+String(f).padStart(4,'0')+'.jpg'),type:'jpeg',quality:93});
  const h=digest(image);hashes.push(h);if(last===h)duplicate++;last=h;
  if((f-START)%30===0)console.log('frame',f,'/',END);
 }
 if(errors.length)throw Error(errors.join('\n'));
 fs.writeFileSync(path.join(out,'frames.json'),JSON.stringify({segment:SEG,start:START,end:END,frames:hashes.length,fps:FPS,seconds:(Date.now()-begin)/1000,adjacent_duplicate:duplicate,hashes},null,2));
}finally{await browser.close();}
