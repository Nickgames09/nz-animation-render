// Technical proof only. Reuses the audited native Roblox renderer configuration.
import {chromium} from 'playwright';
import {checkPropsFrame} from './props-gate.mjs';
import {checkMotion} from './motion-gate.mjs';
import {checkShots} from './shot-gate.mjs';
import fs from 'node:fs';import path from 'node:path';
import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';
const base=path.dirname(new URL(import.meta.url).pathname),root=pathToFileURL(base+'/').href;
const folder=path.resolve(process.argv[2]||'out'),chrome=process.env.CHROME;
if(!chrome||!fs.existsSync(chrome))throw Error('Existing working Chrome is required; do not install browser');
const receipt=JSON.parse(fs.readFileSync(path.join(base,'recibo.json'),'utf8'));
const count=receipt.quadros_planejados,FPS=60;
if(count!==240||receipt.renderizado!==false||receipt.publicacao!==false)throw Error('Proof contract differs');
for(const [name,sha] of Object.entries(receipt.sha256_arquivos))if(createHash('sha256').update(fs.readFileSync(path.join(base,name))).digest('hex')!==sha)throw Error('Prepared file differs: '+name);
if(fs.existsSync(path.join(folder,'frames')))throw Error('Stale proof frames folder');
fs.mkdirSync(path.join(folder,'frames'),{recursive:true});
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}});
 await page.route('**/*',r=>r.request().url().startsWith(root)?r.continue():r.abort());
 await page.goto(pathToFileURL(path.join(base,'scene.html')).href,{waitUntil:'load'});
 try{await page.waitForFunction(()=>typeof window.seek==='function',null,{timeout:120000});}catch(e){throw Error('Native preflight unavailable: '+errors.join(' | ')+' '+e.message);}
 const hash=x=>createHash('sha256').update(x).digest('hex');
 const seek=async t=>{const m=await page.evaluate(t=>window.seek(t),t);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));if(errors.length)throw Error(errors.join('\n'));
  if(m.atores.length!==2||m.atores.some(a=>a.feet.some(y=>!Number.isFinite(y)||Math.abs(y)>.025))||m.boxes.some(b=>b.length!==4||b.some(x=>!Number.isFinite(x))||b[0]<-.92||b[2]>.92||b[1]<-.90||b[3]>.90))throw Error('Actual native contact/full-box QA failed at '+t+' '+JSON.stringify(m));
  const [a,b]=m.boxes,overlap=Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
  const area=q=>(q[2]-q[0])*(q[3]-q[1]);
  if(overlap/Math.min(area(a),area(b))>.04)throw Error('Projected actor overlap at '+t+' '+JSON.stringify(m));
  if(m.threeRevision!=='169')throw Error('Actual Three runtime revision mismatch: '+m.threeRevision);checkPropsFrame(m,count);return m;};
 const determinism=[];const browserVersion=browser.version();
 for(const t of [.2,.8,1.73,2.53,3.75]){
  const first=await seek(t);const a=await page.screenshot({timeout:120000});await seek(0);const second=await seek(t);const b=await page.screenshot({timeout:120000});
  const same=hash(a)===hash(b)&&JSON.stringify(first)===JSON.stringify(second);determinism.push({t,same});if(!same)throw Error('Non-deterministic seek '+t);
 }
 fs.writeFileSync(path.join(folder,'determinism.json'),JSON.stringify(determinism,null,2));
 const all=[], hashes=new Set(),frameHashes=[];
 for(let f=0;f<count;f++){
  const m=await seek(f/FPS),img=await page.screenshot({path:path.join(folder,'frames','f'+String(f).padStart(4,'0')+'.jpg'),type:'jpeg',quality:94,timeout:120000});
  const h=hash(img);if(hashes.has(h))throw Error('Duplicate source frame '+f);hashes.add(h);frameHashes.push(h);all.push(m);
  if(f%60===0)console.log(f+'/'+count);
 }
 fs.writeFileSync(path.join(folder,'motion.json'),JSON.stringify(all,null,2));
 fs.writeFileSync(path.join(folder,'acting-qa.json'),JSON.stringify(checkMotion(all),null,2));
 fs.writeFileSync(path.join(folder,'camera-qa.json'),JSON.stringify(checkShots(all),null,2));fs.writeFileSync(path.join(folder,'source-frames.json'),JSON.stringify({frames:count,fps:FPS,unique:hashes.size,frame_sha256:frameHashes,browser_version:browserVersion,three_revision:'169',rendered:true,publication:false,art_approved:false},null,2));
}finally{await browser.close();}
