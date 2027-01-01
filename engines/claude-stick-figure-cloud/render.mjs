import {chromium} from 'playwright';
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const folder=path.resolve('out'),root=pathToFileURL(path.resolve('.')+'/').href,chrome=process.env.CHROME;
if(!chrome||!fs.existsSync(chrome))throw Error('Installed Chrome only');
fs.mkdirSync(path.join(folder,'frames'),{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',r=>r.request().url().startsWith(root)||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(root+'index.html',{waitUntil:'load',timeout:120000});
 await page.waitForFunction(()=>typeof window.measurePhysics==='function'&&typeof window.renderFrame==='function');
 const status=await page.evaluate(()=>({nativeFrames:window.TOTAL_FRAMES,duration:window.DUR,width:document.getElementById('c').width,height:document.getElementById('c').height}));
 assert.deepEqual(status,{nativeFrames:540,duration:9,width:1080,height:1920});
 const p=await page.evaluate(()=>window.measurePhysics());
 for(const v of Object.values(p))assert.ok(Number.isFinite(v));
 assert.ok(p.reach<=.27*880*.999&&p.err<1&&p.footError<1&&p.gripError<1e-6);
 assert.equal(p.checks,1620);assert.equal(p.penetrations,0);assert.equal(p.completed,3);assert.equal(p.gripChecks,394);
 assert.ok(p.maxHandStep<22&&p.maxRootStep<10&&p.maxBlockStep<15);
 fs.writeFileSync(path.join(folder,'physics.json'),JSON.stringify(p,null,2));
 const seek=async f=>{const s=await page.evaluate(f=>{
  window.renderFrame(f);const c=document.getElementById('c'),m=document.createElement('canvas');m.width=720;m.height=1280;
  m.getContext('2d').drawImage(c,0,0,720,1280);
  return {state:window.nzStateAt(f/60),image:m.toDataURL('image/jpeg',.94)};
 },f);return {state:s.state,pixels:Buffer.from(s.image.split(',')[1],'base64')}};
 const sample=[0,90,180,270,360,450,539],first=[];
 for(const f of sample){const a=await seek(f);first.push(hash(a.pixels));fs.writeFileSync(path.join(folder,'still-'+f+'.jpg'),a.pixels)}
 for(const f of [...sample].reverse()){const a=await seek(f);assert.equal(hash(a.pixels),first[sample.indexOf(f)],'determinism '+f)}
 assert.equal(new Set(first).size,sample.length);
 fs.writeFileSync(path.join(folder,'determinism.json'),JSON.stringify({frames:sample,sha256:first,reverseSeeking:true},null,2));
 const states=[],hashes=[];
 for(let f=0;f<540;f++){
  const a=await seek(f);assert.ok(Math.abs(a.state.t-f/60)<1e-7);
  states.push(a.state);hashes.push(hash(a.pixels));fs.writeFileSync(path.join(folder,'frames','f'+String(f).padStart(4,'0')+'.jpg'),a.pixels);
  if(f%60===0)console.log(f+'/540');
 }
 assert.equal(new Set(hashes).size,540);assert.equal(states.at(-1).done,3);assert.deepEqual(errors,[]);
 fs.writeFileSync(path.join(folder,'motion.json'),JSON.stringify(states));fs.writeFileSync(path.join(folder,'frames.json'),JSON.stringify({nativeFrames:540,nativeUnique:540,sha256:hashes},null,2));
}finally{await browser.close()}
