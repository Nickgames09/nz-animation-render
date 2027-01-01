import {chromium} from 'playwright';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const folder=path.resolve('out'),root=pathToFileURL(path.resolve('.')+'/').href,chrome=process.env.CHROME;
if(!chrome||!fs.existsSync(chrome))throw Error('Installed Chrome only');fs.mkdirSync(path.join(folder,'frames'),{recursive:true});const hash=b=>createHash('sha256').update(b).digest('hex');
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',r=>r.request().url().startsWith(root)||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(root+'index.html',{waitUntil:'load',timeout:120000});await page.waitForFunction(()=>typeof window.measurePhysics==='function'&&typeof window.nzSeek==='function');
 const p=await page.evaluate(()=>window.measurePhysics());for(const [k,v] of Object.entries(p))if(k!=='cameraFixed')assert.ok(Number.isFinite(v));
 assert.equal(p.states,540);assert.ok(Math.abs(p.turns-2)<1e-12);assert.ok(p.minimumProjectedClearance>=121.999999&&p.maxRadiusError<1e-9&&p.maxCenterError<1e-9&&p.phaseError<1e-9&&p.maxStep<7&&p.cameraFixed);
 fs.writeFileSync(path.join(folder,'physics.json'),JSON.stringify(p,null,2));
 const seek=async t=>{const a=await page.evaluate(t=>window.nzSeek(t),t);return {state:a.state,pixels:Buffer.from(a.image.split(',')[1],'base64')}};
 const ts=[0,1.23,4.5,8.75],expected=[];for(const t of ts){const a=await seek(t);expected.push(hash(a.pixels));fs.writeFileSync(path.join(folder,'still-'+Math.round(t*60)+'.jpg'),a.pixels)}
 for(let i=ts.length-1;i>=0;i--)assert.equal(hash((await seek(ts[i])).pixels),expected[i]);assert.equal(new Set(expected).size,ts.length);
 fs.writeFileSync(path.join(folder,'determinism.json'),JSON.stringify({times:ts,sha256:expected,reverseSeeking:true},null,2));
 const states=[],hashes=[];
 for(let i=0;i<540;i++){
  const a=await seek(i/60),q=a.state,theta=-Math.PI/2+4*Math.PI/9*i/60;
  assert.ok(Math.abs(q.t-i/60)<1e-8&&Math.abs(q.a-theta)<1e-8&&Math.abs(q.x-(540+270*Math.cos(theta)))<1e-8&&Math.abs(q.y-(855+210*Math.sin(theta)))<1e-8);
  states.push(q);hashes.push(hash(a.pixels));fs.writeFileSync(path.join(folder,'frames','f'+String(i).padStart(4,'0')+'.jpg'),a.pixels);if(i%60===0)console.log(i+'/540');
 }
 assert.equal(new Set(hashes).size,540);assert.deepEqual(errors,[]);
 fs.writeFileSync(path.join(folder,'motion.json'),JSON.stringify(states));fs.writeFileSync(path.join(folder,'frames.json'),JSON.stringify({nativeFrames:540,nativeUnique:540,sha256:hashes},null,2));
}finally{await browser.close()}
