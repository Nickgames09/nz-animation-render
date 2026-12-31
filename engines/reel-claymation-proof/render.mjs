import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import {chromium} from 'playwright';
const FPS=30,N=270,root=path.dirname(fileURLToPath(import.meta.url)),out=path.join(root,'out');fs.mkdirSync(path.join(out,'frames'),{recursive:true});
const chrome=process.env.CHROME;if(!chrome||!fs.existsSync(chrome))throw Error('installed Chrome required');
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
const allowed=pathToFileURL(root+'/').href,hash=b=>createHash('sha256').update(b).digest('hex');
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',r=>r.request().url().startsWith(allowed)?r.continue():r.abort());
 await page.goto(pathToFileURL(path.join(root,'index.html')).href,{waitUntil:'load'});try{await page.waitForFunction(()=>window.__ready,{timeout:30000});}catch(e){throw Error('Runtime initialization failed: '+errors.join(' | '),{cause:e});}
 if(await page.evaluate(()=>window.__error))throw Error(await page.evaluate(()=>window.__error));
 async function capture(f,quality=.94,inspect=false){
  const result=await page.evaluate(({t,quality,inspect})=>{window.renderAt(t);const c=document.getElementById('c'),s=window.nzState();let qa=null;
    if(inspect){const p=c.getContext('2d').getImageData(0,0,720,1280).data;let sum=0,min=255,max=0,bright=0;for(let i=0;i<p.length;i+=4){const y=(.299*p[i]+.587*p[i+1]+.114*p[i+2]);sum+=y;min=Math.min(min,y);max=Math.max(max,y);if(y>40)bright++;}qa={mean:sum/(720*1280),min,max,bright:bright/(720*1280)};}
    return {data:c.toDataURL('image/jpeg',quality),state:s,qa};
  },{t:f/FPS,quality,inspect});if(!result.data.startsWith('data:image/jpeg;base64,'))throw Error('bad output');const b=Buffer.from(result.data.split(',')[1],'base64');
  return {b,hash:hash(b),state:result.state,qa:result.qa};
 }
 const qa=[];for(const f of [0,33,63,81,108,129,156,180,222,269]){
  const a=await capture(f,.94,true);await page.evaluate(()=>window.renderAt(0));const b=await capture(f,.94,true);const row={f,same:a.hash===b.hash,stateEqual:JSON.stringify(a.state)===JSON.stringify(b.state),state:a.state,luma:a.qa};qa.push(row);fs.writeFileSync(path.join(out,'qa.json'),JSON.stringify(qa,null,2));fs.writeFileSync(path.join(out,'still-'+String(f).padStart(3,'0')+'.jpg'),a.b);
  if(!row.same||!row.stateEqual)throw Error('non-deterministic seek at '+f);if(a.qa.mean<40||a.qa.max-a.qa.min<60||a.qa.bright<.4)throw Error('illegible/near-black shot at '+f+': '+JSON.stringify(a.qa));
 }
 const hashes=[],begin=Date.now();for(let f=0;f<N;f++){const a=await capture(f,.93);hashes.push(a.hash);fs.writeFileSync(path.join(out,'frames','f'+String(f).padStart(4,'0')+'.jpg'),a.b);if(f%60===0)console.log('frame',f,'/',N);}
 if(errors.length)throw Error(errors.join('\n'));
 const dup=hashes.slice(1).filter((h,i)=>h===hashes[i]).length,poses=[];
 for(let i=0;i<N;i+=3){if(hashes[i]!==hashes[i+1]||hashes[i]!==hashes[i+2])throw Error('stop-motion pose not held exactly 3 frames at '+i);poses.push(hashes[i]);}
 fs.writeFileSync(path.join(out,'frames.json'),JSON.stringify({native:N,fps:FPS,poseFPS:10,duration:N/FPS,unique:new Set(hashes).size,expectedUnique:90,adjacentDuplicates:dup,expectedDuplicates:180,poseUnique:new Set(poses).size,seconds:(Date.now()-begin)/1000,hashes},null,2));
 if(dup!==180||new Set(poses).size!==90)throw Error('unexpected stop-motion cadence');
}finally{await browser.close();}
