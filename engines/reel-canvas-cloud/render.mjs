import {lumaProfile,lumaPass} from './luma-profile.mjs';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import {chromium} from 'playwright';
const base=path.dirname(fileURLToPath(import.meta.url)),id=process.argv[2],m=JSON.parse(fs.readFileSync(path.join(base,'manifest.json'),'utf8'));
if(!/^reel-skills-[a-z0-9-]+$/.test(id)||!Object.hasOwn(m.fixtures,id))throw Error('unapproved fixture');
const spec=m.fixtures[id],root=path.join(base,'work',id),prepared=JSON.parse(fs.readFileSync(path.join(root,'spec.json'),'utf8'));const canon=x=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;if(prepared.id!==id||JSON.stringify(canon(spec))!==JSON.stringify(canon(Object.fromEntries(Object.entries(prepared).filter(([k])=>k!=='id')))))throw Error('prepared manifest mismatch');
const manual=spec.mode==='rs-manual-direct-caption';if((manual?(id!=='reel-skills-variety-captions'||spec.frames!==576||spec.state_hook!=='nzStateAt'):spec.mode!=='rs-native')||spec.width!==720||spec.height!==1280||spec.fps!==60||spec.frames<60||spec.frames>1800||!['nzState','nzStateAt'].includes(spec.state_hook))throw Error('unsupported contract');
const luma=lumaProfile(id,spec.qa?.luma_profile);const FPS=spec.fps,N=spec.frames,out=path.join(root,'out');fs.mkdirSync(path.join(out,'frames'),{recursive:true});
const chrome=process.env.CHROME;if(!chrome||!fs.existsSync(chrome))throw Error('installed Chrome required');
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
const allowed=pathToFileURL(root+'/').href,hash=b=>createHash('sha256').update(b).digest('hex');
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',r=>r.request().url().startsWith(allowed)?r.continue():r.abort());
 await page.goto(pathToFileURL(path.join(root,'index.html')).href,{waitUntil:'load'});try{await page.waitForFunction(()=>window.__ready,{timeout:30000});}catch(e){throw Error('Runtime initialization failed: '+errors.join(' | '),{cause:e});}
 if(await page.evaluate(()=>window.__error))throw Error(await page.evaluate(()=>window.__error));
 if(manual!==await page.evaluate(()=>typeof window.nzManualDraw==='function'&&typeof window.renderAt==='undefined'))throw Error('manual route assertion failed');
 async function capture(f,quality=.94,inspect=false){
  const result=await page.evaluate(({t,f,quality,inspect,hook,manual})=>{if(manual)window.nzManualDraw(f);else window.renderAt(t);const c=document.getElementById('c'),s=hook==='nzStateAt'?window.nzStateAt(t):window.nzState();let qa=null;
    if(inspect){const p=c.getContext('2d').getImageData(0,0,720,1280).data;let sum=0,min=255,max=0,bright=0;for(let i=0;i<p.length;i+=4){const y=(.299*p[i]+.587*p[i+1]+.114*p[i+2]);sum+=y;min=Math.min(min,y);max=Math.max(max,y);if(y>40)bright++;}qa={mean:sum/(720*1280),min,max,bright:bright/(720*1280)};}
    return {data:c.toDataURL('image/jpeg',quality),state:s,qa};
  },{t:f/FPS,f,quality,inspect,hook:spec.state_hook,manual});if(!result.data.startsWith('data:image/jpeg;base64,'))throw Error('bad output');const b=Buffer.from(result.data.split(',')[1],'base64');
  return {b,hash:hash(b),state:result.state,qa:result.qa};
 }
 const qa=[];for(const f of (spec.qa?.seek_frames??Array.from({length:10},(_,i)=>Math.round(i*(N-1)/9)))){
  const a=await capture(f,.94,true);await page.evaluate(manual=>{if(manual)window.nzManualDraw(0);else window.renderAt(0)},manual);const b=await capture(f,.94,true);const row={f,same:a.hash===b.hash,stateEqual:JSON.stringify(a.state)===JSON.stringify(b.state),state:a.state,luma:a.qa};qa.push(row);fs.writeFileSync(path.join(out,'qa.json'),JSON.stringify(qa,null,2));fs.writeFileSync(path.join(out,'still-'+String(f).padStart(3,'0')+'.jpg'),a.b);
  if(!row.same||!row.stateEqual)throw Error('non-deterministic seek at '+f);if(!lumaPass(a.qa,luma))throw Error('illegible/near-black shot at '+f+': '+JSON.stringify(a.qa));
 }
 const hashes=[],begin=Date.now();for(let f=0;f<N;f++){const a=await capture(f,.93);hashes.push(a.hash);fs.writeFileSync(path.join(out,'frames','f'+String(f).padStart(4,'0')+'.jpg'),a.b);if(f%60===0)console.log('frame',f,'/',N);}
 if(errors.length)throw Error(errors.join('\n'));
 const dup=hashes.slice(1).filter((h,i)=>h===hashes[i]).length;fs.writeFileSync(path.join(out,'frames.json'),JSON.stringify({style_id:id,mode:spec.mode,source_blob:spec.source_blob,native:N,fps:FPS,duration:N/FPS,unique:new Set(hashes).size,adjacentDuplicates:dup,seconds:(Date.now()-begin)/1000,hashes},null,2));
 if(dup||new Set(hashes).size!==N)throw Error('native cadence duplicate');
}finally{await browser.close();}
