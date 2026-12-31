// Existing native-cafe Playwright frame capture with exact global pilot interval and P01 QA.
import {chromium} from 'playwright';
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import {createTimeline,CONTACT_FRAMES} from './timeline.mjs';
const d=JSON.parse(fs.readFileSync(new URL('./visual-plan.json',import.meta.url),'utf8')),tl=createTimeline(d,'P01');
const folder=path.resolve(process.argv[2]||'out'),chrome=process.env.CHROME;
if(!chrome||!fs.existsSync(chrome))throw Error('Installed Chrome only; do not install');
fs.mkdirSync(path.join(folder,'frames'),{recursive:true});
const base=path.dirname(new URL(import.meta.url).pathname),root=pathToFileURL(base+'/').href;
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',r=>r.request().url().startsWith(root)?r.continue():r.abort());
 await page.goto(pathToFileURL(path.join(base,'scene.html')).href,{waitUntil:'load'});
 await page.waitForFunction(()=>typeof window.seek==='function',undefined,{timeout:90000});
 const seek=async f=>{const m=await page.evaluate(t=>window.seek(t),f/tl.FPS);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));return m;};
 const preflight=await page.evaluate(({start,end,fps})=>Array.from({length:end-start},(_,i)=>window.preflightGeometry((start+i)/fps)),{start:tl.START,end:tl.END,fps:tl.FPS});
 fs.writeFileSync(path.join(folder,'motion.json'),JSON.stringify(preflight,null,2));
 const violation=m=>{const finite=[...m.feet,m.plantDrift,m.tipError,m.contactError,m.housingPenetration,...m.head,...m.headBounds,...m.doorBounds,...m.buttonScreen,...m.buttonBounds,...m.feetScreen].every(Number.isFinite);
 return !finite||Math.abs(m.feet[0])>.015||m.feet[1]<-.015||m.plantDrift>.005||m.tipError>.065||m.contactError>.025||m.housingPenetration>.015||m.head.some(x=>Math.abs(x)>.88)||m.headBounds.some(x=>Math.abs(x)>.98)||m.doorBounds.some(x=>Math.abs(x)>.98)||m.buttonScreen.some(x=>Math.abs(x)>.92)||m.buttonBounds.some(x=>Math.abs(x)>.92)||m.feetScreen.some(x=>Math.abs(x)>.95)||!m.doorClosed||m.panelLights.some(Boolean);};
 const invalid=preflight.filter(violation);fs.writeFileSync(path.join(folder,'preflight.json'),JSON.stringify({frames:preflight.length,failures:invalid},null,2));
 if(invalid.length)throw Error('Full pilot preflight failed '+invalid.length+'/'+preflight.length+' frames; first '+JSON.stringify(invalid[0]));
 console.log('Geometry preflight PASS '+preflight.length+' frames');
 const hash=x=>createHash('sha256').update(x).digest('hex'),qa=[],all=[],onsets=[];
 for(const f of [0,...CONTACT_FRAMES,120,149]){
  const ma=await seek(f),a=await page.screenshot();await seek(f===149?0:149);const mb=await seek(f),b=await page.screenshot();
  const same=hash(a)===hash(b)&&JSON.stringify(ma)===JSON.stringify(mb);qa.push({global_frame:f,same});if(!same)throw Error('Non-deterministic seek '+f);
 }
 fs.writeFileSync(path.join(folder,'determinism.json'),JSON.stringify(qa,null,2));
 let prev=false;
 for(let f=tl.START;f<tl.END;f++){
  const m=await seek(f);
  // Keep actual measurements even if a pilot fails; never falsify a PASS.
  all.push(m);if(m.press&&!prev)onsets.push(f);prev=m.press;
  if(violation(m)||JSON.stringify(m)!==JSON.stringify(preflight[f-tl.START]))throw Error('Capture disagreed with geometry preflight '+f);
  await page.screenshot({path:path.join(folder,'frames','f'+String(f-tl.START).padStart(4,'0')+'.jpg'),type:'jpeg',quality:94});if(f%30===0)console.log(f+'/'+tl.END);
 }
 fs.writeFileSync(path.join(folder,'motion.json'),JSON.stringify(all,null,2));
 if(JSON.stringify(onsets)!==JSON.stringify(CONTACT_FRAMES)||all.at(-1).pressCompleted!==5||all.at(-1).pause<.99)throw Error('five contacts and pause required');
 fs.writeFileSync(path.join(folder,'contact-events.json'),JSON.stringify({onsets,contacts:5,global_interval:[tl.START,tl.END],status:'pilot'},null,2));
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close()}
