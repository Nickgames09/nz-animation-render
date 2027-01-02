import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const FPS=60,N=540,root=path.dirname(fileURLToPath(import.meta.url)),out=path.join(root,'out');fs.mkdirSync(path.join(out,'frames'),{recursive:true});const read=n=>JSON.parse(fs.readFileSync(path.join(out,n))),r=read('receipt.json'),states=read('states.json'),hash=b=>createHash('sha256').update(b).digest('hex');assert.equal(hash(fs.readFileSync(path.join(root,'render-scene.mjs'))),r.source_sha256);assert.equal(hash(JSON.stringify(states)),r.state_sha256);
const chrome=process.env.CHROME;if(!chrome||!fs.existsSync(chrome))throw Error('installed Chrome required');
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
const allowed=pathToFileURL(root+'/').href;
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});await page.route('**/*',r=>r.request().url().startsWith(allowed)?r.continue():r.abort());await page.goto(pathToFileURL(path.join(root,'index.html')).href,{waitUntil:'load'});await page.waitForFunction(()=>window.__ready,{timeout:30000});if(await page.evaluate(()=>window.__error))throw Error(await page.evaluate(()=>window.__error));
 async function capture(f,inspect=false){const result=await page.evaluate(({f,inspect})=>{window.renderAt(f/60);const c=document.getElementById('c'),s=window.nzState(),g=c.getContext('2d');let qa=null;if(inspect){const p=g.getImageData(0,0,720,1280).data;let sum=0,min=255,max=0,bright=0;for(let i=0;i<p.length;i+=4){const y=.299*p[i]+.587*p[i+1]+.114*p[i+2];sum+=y;min=Math.min(min,y);max=Math.max(max,y);if(y>40)bright++;}qa={mean:sum/(720*1280),min,max,bright:bright/(720*1280),raw:Array.from(p.filter((_,i)=>i%128===0))};}
 return{data:c.toDataURL('image/jpeg',.94),state:s,qa};
 },{f,inspect});const b=Buffer.from(result.data.split(',')[1],'base64');return{b,hash:hash(b),state:result.state,qa:result.qa};}
 const seq=[0,66,123,162,216,258,312,360,444,539],first=new Map();for(const f of seq)first.set(f,await capture(f,true));for(const f of [...seq].reverse()){const a=first.get(f),b=await capture(f,true);assert.equal(a.hash,b.hash);assert.deepEqual(a.state,b.state);assert.deepEqual(a.qa,b.qa);assert(a.qa.mean>=40&&a.qa.max-a.qa.min>=60&&a.qa.bright>=.4);}
 const hashes=[],physical=[];let prev;
 for(let f=0;f<N;f++){const a=await capture(f),{q,qa}=a.state,expected=states[f];for(const key of Object.keys(expected)){if(typeof expected[key]==='number')assert(Math.abs(q[key]-expected[key])<1e-9,key);else assert(q[key].every((x,i)=>Math.abs(x-expected[key][i])<1e-9));}
 const near=(x,y)=>Math.abs(x-y)<1e-5;assert(near(qa.support,0)&&near(qa.rail,0)&&near(qa.gap,q.gap)&&near(qa.volume,.79*.79*.81)&&qa.footprint>=.15&&qa.track>=0);assert(qa.roi[0]>14&&qa.roi[1]>50&&qa.roi[2]<706&&qa.roi[3]<1230);assert(qa.roi[2]-qa.roi[0]>100&&qa.roi[3]-qa.roi[1]>90);
 if(prev)assert(Math.abs(q.padY-prev.padY)<.08&&Math.hypot(q.x-prev.x,q.z-prev.z)<.08);prev=q;
 hashes.push(a.hash);physical.push(qa);fs.writeFileSync(path.join(out,'frames','f'+String(f).padStart(4,'0')+'.jpg'),a.b);}
 assert.equal(new Set(hashes).size,540);assert.equal(errors.length,0,errors.join('\n'));
 // Require real geometric projection motion across every half-second, independent of texture.
 const score=(a,b)=>a.reduce((s,x,i)=>s+Math.abs(x-b[i]),0);const lag=physical.slice(30).map((q,i)=>score(q.roi,physical[i].roi));assert(Math.min(...lag)>2);
 const roi=physical.map(q=>q.roi),roiCanonical=JSON.stringify(roi),frameList=hashes.join('\n')+'\n';
 fs.writeFileSync(path.join(out,'native.json'),JSON.stringify({unique:540,seeks:10,physical_samples:540,min_roi_lag:Math.min(...lag),hashes,frame_list_sha256:hash(frameList),projected_roi:roi,projected_roi_canonical:roiCanonical,projected_roi_sha256:hash(roiCanonical),receipt:r},null,2));
}finally{await browser.close();}
