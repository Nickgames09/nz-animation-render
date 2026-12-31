// Local-only render tool. Fails if exact existing Three runtime absent; no install/network.
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createRequire} from 'node:module';import {createHash} from 'node:crypto';import {preflight,NATIVE_START,NATIVE_END} from './timeline.mjs';
const require=createRequire(import.meta.url),base=path.dirname(new URL(import.meta.url).pathname),chrome=process.env.CHROME||'/usr/bin/google-chrome';
const pinned=path.join(base,'node_modules/three/package.json');if(!fs.existsSync(pinned))throw Error('Existing pinned Three 0.169.0 absent; no installation/download allowed');
if(JSON.parse(fs.readFileSync(pinned,'utf8')).version!=='0.169.0')throw Error('Three pin mismatch');
const {chromium}=require('playwright'),out=path.resolve(process.argv[2]||'out');if(!fs.existsSync(chrome))throw Error('Existing Chromium absent');
const q=preflight();fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'math-preflight.json'),JSON.stringify(q,null,2));if(q.failures.length)throw Error('Math preflight failure');
const root=pathToFileURL(base+'/').href,browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
try{const page=await browser.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});await page.route('**/*',r=>r.request().url().startsWith(root)?r.continue():r.abort());
 await page.goto(pathToFileURL(path.join(base,'scene.html')).href,{waitUntil:'load'});await page.waitForFunction(()=>typeof window.seekFrame==='function',undefined,{timeout:30000});
 const metrics=[];for(let n=NATIVE_START;n<NATIVE_END;n++){metrics.push(await page.evaluate(n=>window.preflightFrame(n),n))}
 fs.writeFileSync(path.join(out,'browser-preflight.json'),JSON.stringify(metrics,null,2));
 const invalid=metrics.filter(m=>[...m.handBounds.flat(),...m.gemBounds,...m.faceBounds,...m.knobBounds].some(v=>!Number.isFinite(v)||Math.abs(v)>.98));if(invalid.length)throw Error('Actual geometry/framing gate fails: '+invalid.length+' first '+JSON.stringify(invalid[0]));
 const hash=x=>createHash('sha256').update(x).digest('hex'),seek=async n=>{const m=await page.evaluate(n=>window.seekFrame(n),n);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));return m};
 for(let n of [0,44,110,180,195,300,359]){const a=await seek(n),h=hash(await page.screenshot());await seek(n===0?359:0);const b=await seek(n);if(JSON.stringify(a)!==JSON.stringify(b)||h!==hash(await page.screenshot()))throw Error('Determinism '+n)}
 fs.mkdirSync(path.join(out,'frames'),{recursive:true});for(let n=NATIVE_START;n<NATIVE_END;n++){const m=await seek(n);if(JSON.stringify(m)!==JSON.stringify(metrics[n-NATIVE_START]))throw Error('Capture changed preflight '+n);await page.screenshot({path:path.join(out,'frames','f'+String(n-NATIVE_START).padStart(4,'0')+'.jpg'),type:'jpeg',quality:94})}
 if(errors.length)throw Error(errors.join('\n'))
}finally{await browser.close()}
