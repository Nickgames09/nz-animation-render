import {chromium} from 'playwright';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL,fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {FPS,DURATION,FRAMES,WIDTH,HEIGHT,DEPTH,BASE_TOP} from './src/timeline.mjs';
const rootDir=path.dirname(fileURLToPath(import.meta.url)),root=pathToFileURL(rootDir+'/').href,out=path.join(rootDir,'out'),chrome=process.env.CHROME,hash=b=>createHash('sha256').update(b).digest('hex');
if(!chrome||!fs.existsSync(chrome))throw Error('Installed Chrome only');fs.mkdirSync(path.join(out,'frames'),{recursive:true});
const read=n=>JSON.parse(fs.readFileSync(path.join(out,n))),r=read('receipt.json'),expected=read('states.json');assert.equal(hash(JSON.stringify(expected)),r.state_sha256);
for(const [f,h] of Object.entries(r.source_files))assert.equal(hash(fs.readFileSync(path.join(rootDir,f))),h);
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error')errors.push(e.text());});
 await page.route('**/*',r=>r.request().url().startsWith(root)||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(root+'index.html?render=1',{waitUntil:'load',timeout:90000});await page.waitForFunction(()=>typeof window.renderAt==='function'&&window.ready,{timeout:90000});await page.evaluate(()=>window.ready);
 const init=await page.evaluate(()=>({duration:window.DURATION,canvas:[document.querySelector('canvas').width,document.querySelector('canvas').height],charset:document.characterSet,audio:document.querySelectorAll('audio').length}));assert.deepEqual(init,{duration:9,canvas:[720,1280],charset:'UTF-8',audio:0});
 async function capture(f,raw=true){const m=await page.evaluate(t=>{window.renderAt(t);return window.NZ_NEUTRAL_MOTION;},f/FPS);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));const b=await page.screenshot();const phys=raw?Buffer.from(await page.evaluate(()=>window.capturePhysical()),'base64'):null;if(phys)assert.equal(phys.length,360*640*3);return{m,b,h:hash(b),phys};}
 const seeks=[0,48,174,183,252,357,363,444,537],first=new Map();for(const f of seeks)first.set(f,await capture(f));for(const f of [...seeks].reverse()){const a=first.get(f),b=await capture(f);assert.equal(a.h,b.h);assert.equal(hash(a.phys),hash(b.phys));assert.deepEqual(a.m,b.m);}
 const hs=[],rawHashes=[],roi=[],actual=[];let prev=null;const fd=fs.openSync(path.join(out,'physical-rgb.raw'),'w');
 const near=(a,b)=>Math.abs(a-b)<1e-8,dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 try{for(let f=0;f<FRAMES;f++){
 const a=await capture(f),{q,applied,contact,margins,separation,projected,camera,fov}=a.m,e=expected[f];
 try{
 assert.equal(q.frame,f);assert(near(q.t,e.t)&&near(fov,e.fov)&&dist(camera,e.camera)<1e-8);assert(q.centers.every((x,i)=>dist(x,e.centers[i])<1e-8));
 assert(applied.every((x,i)=>dist(x,e.centers[i])<1e-8)&&contact.every(v=>Math.abs(v)<1e-6)&&margins.every(v=>v>=.25-1e-6)&&separation>.20-1e-6);
 if(prev)assert(applied.every((x,i)=>dist(x,prev[i])<.05));prev=applied;
 for(const a of projected){const b=a.roi;assert(a.poly.length>=4&&a.poly.length<=8&&b[0]>14&&b[1]>50&&b[2]<706&&b[3]<1230&&b[2]-b[0]>100&&b[3]-b[1]>90);}
 }catch(e){fs.writeFileSync(path.join(out,'physical-diagnostic.json'),JSON.stringify({frame:f,error:String(e),state:a.m,expected:expected[f]},null,2));throw e;}
 hs.push(a.h);rawHashes.push(hash(a.phys));roi.push(projected);actual.push({contact,margins,separation,applied});fs.writeSync(fd,a.phys);fs.writeFileSync(path.join(out,'frames','f'+String(f).padStart(4,'0')+'.png'),a.b);}
 }finally{fs.closeSync(fd);}
 assert.equal(new Set(hs).size,FRAMES);assert.equal(new Set(rawHashes).size,FRAMES,'pre-effects physical raster duplicates');assert.equal(errors.length,0,errors.join('\n'));
 // Guard the physical turning-point coincidence in actual mesh states as well as the analytic source.
 const windows=Array.from({length:FRAMES-30},(_,f)=>{
  let travel=0;for(let k=f+1;k<=f+30;k++)for(let i=0;i<2;i++)travel+=dist(actual[k].applied[i],actual[k-1].applied[i]);
  const quarterCenters=roi.slice(f,f+31).map(pair=>pair.map(p=>(p.roi[0]+p.roi[2])/8));
  const quarterRange=[0,1].reduce((sum,i)=>sum+Math.max(...quarterCenters.map(p=>p[i]))-Math.min(...quarterCenters.map(p=>p[i])),0);
  return{start:f,travel,quarterRange};
 });
 const travelFloor=Math.min(...windows.map(w=>w.travel)),quarterRangeFloor=Math.min(...windows.map(w=>w.quarterRange));
 const motionFloor={windows:windows.length,minAggregateTravel30:travelFloor,minQuarterProjectedRange30:quarterRangeFloor,travelWorst:windows.find(w=>w.travel===travelFloor),rangeWorst:windows.find(w=>w.quarterRange===quarterRangeFloor)};
 fs.writeFileSync(path.join(out,'turnaround-motion.json'),JSON.stringify(motionFloor,null,2));
 assert.equal(windows.length,510);assert(travelFloor>=.70,'actual aggregate jaw travel '+JSON.stringify(motionFloor));assert(quarterRangeFloor>=12,'actual projected aggregate quarter-scale range '+JSON.stringify(motionFloor));
 const roiCanonical=JSON.stringify(roi),physicalCanonical=JSON.stringify(actual);
 fs.writeFileSync(path.join(out,'native.json'),JSON.stringify({unique:FRAMES,seeks:9,physical_samples:FRAMES,turnaround_motion:motionFloor,hashes:hs,frame_list_sha256:hash(hs.join('\n')+'\n'),raw_hashes:rawHashes,raw_list_sha256:hash(rawHashes.join('\n')+'\n'),projected:roi,projected_canonical:roiCanonical,projected_sha256:hash(roiCanonical),physical:actual,physical_canonical:physicalCanonical,physical_sha256:hash(physicalCanonical),receipt:r},null,2));
}finally{await browser.close();}
