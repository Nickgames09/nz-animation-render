import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {FRAME_COUNT,FPS} from './timeline.mjs';
const folder=path.resolve(process.argv[2]||'out'), chrome=process.env.CHROME;
if(!chrome||!fs.existsSync(chrome))throw Error('Installed Chrome is required; do not install a browser');
fs.mkdirSync(path.join(folder,'frames'),{recursive:true});
const base=path.dirname(new URL(import.meta.url).pathname),root=pathToFileURL(base+'/').href;
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
 await page.route('**/*',r=>r.request().url().startsWith(root)?r.continue():r.abort());
 await page.goto(pathToFileURL(path.join(base,'scene.html')).href,{waitUntil:'load'});
 await page.waitForFunction(()=>typeof window.seek==='function',{timeout:30000});
 const seek=async t=>{const m=await page.evaluate(t=>window.seek(t),t);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));return m;};
 const metrics=[];for(let i=0;i<FRAME_COUNT;i+=60){metrics.push(...await page.evaluate(({start,end,fps})=>Array.from({length:end-start},(_,j)=>window.preflight((start+j)/fps)),{start:i,end:Math.min(i+60,FRAME_COUNT),fps:FPS}))}
 fs.writeFileSync(path.join(folder,'motion.json'),JSON.stringify(metrics,null,2));
 const wanted=metrics[0].feet,invalid=[];
 for(const [i,m] of metrics.entries()){const keys=[...m.head,...m.tower,...m.boat,...m.headAnchor,...m.boatLight,...m.feet.flat(),...m.rain.flat(),m.lamp,m.beamAngle,m.headTilt];const fail=!keys.every(Number.isFinite)||Math.abs(m.sourceFrame-i/2)>1e-8||m.head.some(x=>Math.abs(x)>.98)||m.tower.some(x=>Math.abs(x)>.98)||m.boat.some(x=>Math.abs(x)>.98)||m.boatLight.slice(0,2).some(x=>Math.abs(x)>.94)||m.feet.some((v,j)=>v.some((x,k)=>Math.abs(x-wanted[j][k])>1e-9))||m.beamVisible!==(i<24)||((i>=24)!==(m.lamp===0))||(i&&m.boatZ<=metrics[i-1].boatZ);
 if(fail)invalid.push({i,m})}
 fs.writeFileSync(path.join(folder,'preflight.json'),JSON.stringify({frames:metrics.length,failures:invalid},null,2));if(invalid.length)throw Error('P01 geometry/event gate failed: '+invalid.length+' first '+JSON.stringify(invalid[0]));
 console.log('Full native 360-frame preflight PASS');
 const hash=x=>createHash('sha256').update(x).digest('hex');
 const qa=[];
 for(const t of [0,.35,.4,1.4,3.2,5.9]){
  await seek(t);const a=await page.screenshot();await seek(0);await seek(t);const b=await page.screenshot();
  const same=hash(a)===hash(b);qa.push({t,same});if(!same)throw Error('Non-deterministic seek '+t);
 }
 fs.writeFileSync(path.join(folder,'determinism.json'),JSON.stringify(qa,null,2));
 for(let f=0;f<FRAME_COUNT;f++){
  const m=await seek(f/FPS);if(JSON.stringify(m)!==JSON.stringify(metrics[f]))throw Error('render changed geometry at '+f);await page.screenshot({path:path.join(folder,'frames','f'+String(f).padStart(4,'0')+'.jpg'),type:'jpeg',quality:94});
  if(f%60===0)console.log(f+'/'+FRAME_COUNT);
 }
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close();}
