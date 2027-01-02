// Existing audited Playwright runtime, native paused SVG/GSAP only. Runner-only.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const engine=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(engine,'../..'),work=path.join(root,'graph-native-work'),out=path.join(root,'graph-native-out'),qout=path.join(root,'graph-proof-out');
const sha=b=>createHash('sha256').update(b).digest('hex'),receipt=JSON.parse(fs.readFileSync(path.join(qout,'receipt.json')));
assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');assert.equal(process.env.RUNNER_OS,'Linux');assert.equal(process.env.GITHUB_REPOSITORY,'Nickgames09/nz-animation-render');assert.equal(process.env.GITHUB_RUN_ATTEMPT,'1');
assert.equal(receipt.state,'source_only');assert.equal(receipt.proof_only,true);assert.equal(receipt.gateway_ready,false);assert.equal(receipt.publicacao,false);assert.equal(receipt.profile,'sintetico-a');
for(const [n,h] of Object.entries(receipt.runtime_hashes))assert.equal(sha(fs.readFileSync(path.join(work,n))),h);
const chrome=process.env.CHROME;assert.ok(chrome&&fs.existsSync(chrome));assert.equal(JSON.parse(fs.readFileSync(path.join(engine,'node_modules/playwright/package.json'))).version,'1.49.1');
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--disable-background-networking']});
const allowed=pathToFileURL(work+'/').href,N=300,FPS=60,clip={x:80,y:720,width:900,height:640},keys=[0,30,60,90,120,150,180,220,260,299];
fs.mkdirSync(out);fs.mkdirSync(path.join(out,'frames'));
try{
 const page=await browser.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});const errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.route('**/*',r=>r.request().url().startsWith(allowed)?r.continue():r.abort());
 await page.goto(pathToFileURL(path.join(work,'index.html')).href,{waitUntil:'load'});
 await page.evaluate(()=>document.fonts.ready);assert.equal(await page.evaluate(()=>typeof window.nzGraphSeek==='function'&&window.gsap?.version==='3.12.5'&&document.fonts.check('500 34px Inter')&&document.fonts.check('700 180px "Inter Tight"')),true);
 const ready=await page.evaluate(()=>({version:window.gsap.version,width:innerWidth,height:innerHeight,fps:Number(document.getElementById('root').dataset.fps),duration:Number(document.getElementById('root').dataset.duration),native:document.getElementById('line') instanceof SVGPathElement,fontStatus:document.fonts.status,fonts:Array.from(document.fonts).map(f=>({family:f.family.replace(/['"]/g,''),weight:f.weight,status:f.status})).sort((a,b)=>a.family.localeCompare(b.family)),paused:window.__timelines.main.paused()}));
 assert.deepEqual(ready,{version:'3.12.5',width:1080,height:1920,fps:60,duration:5,native:true,fontStatus:'loaded',fonts:[{family:'Inter',weight:'500',status:'loaded'},{family:'Inter Tight',weight:'700',status:'loaded'}],paused:true});
 async function capture(f){
  const state=await page.evaluate(f=>window.nzGraphSeek(f),f);
  const image=await page.screenshot({type:'png'});const region=await page.screenshot({type:'png',clip});
  assert.ok(image.length>1000&&region.length>1000);
  return {state,image,full:sha(image),roi:sha(region),stateSha:sha(JSON.stringify(state))};
 }
 const frames=[],roiHashes=[],states=[],seekMap=new Map();let prev=null,maxTipGap=0,maxDashError=0,minStep=Infinity,maxStep=0,minV=Infinity;
 for(let f=0;f<N;f++){
  const a=await capture(f),s=a.state;assert.equal(s.f,f);assert.equal(s.paused,true);assert.ok(Math.abs(s.t-f/FPS)<=1e-6&&Math.abs(s.duration-5)<1e-9&&Math.abs(s.p-f/(N-1))<=1e-6);
  assert.ok(s.totalLength>800&&s.totalLength<1600);const err=Math.abs(s.dash-s.totalLength*(1-s.p));maxDashError=Math.max(maxDashError,err);assert.ok(err<1e-5);
  const gap=Math.hypot(s.point[0]-s.tip[0],s.point[1]-s.tip[1]);maxTipGap=Math.max(maxTipGap,gap);assert.ok(gap<1e-8);
  assert.ok(119.99<=s.point[0]&&s.point[0]<=940.01&&769.99<=s.point[1]&&s.point[1]<=1330.01);
  assert.ok(Math.abs(s.drop[0]-s.point[0])<1e-8&&Math.abs(s.drop[2]-s.point[0])<1e-8&&Math.abs(s.drop[1]-Math.min(1330,s.point[1]+22))<1e-8&&s.drop[3]===1330);
  const expected=s.p>=1?220:Math.round(s.v*10)/10;assert.ok(s.v>=0&&s.v<=220&&Math.abs(Number(s.shown.replaceAll(',',''))-expected)<1e-9);
  const [x0,y0,x1,y1]=s.numBounds;assert.ok(x0>=70&&y0>=300&&x1<=1000&&y1<700);
  if(prev){assert.ok(s.point[0]>prev.point[0]&&s.point[1]<prev.point[1]&&s.p>prev.p&&s.v>prev.v);const step=Math.hypot(s.point[0]-prev.point[0],s.point[1]-prev.point[1]);minStep=Math.min(minStep,step);maxStep=Math.max(maxStep,step);minV=Math.min(minV,s.v-prev.v);assert.ok(step>1&&step<8&&s.path===prev.path&&s.totalLength===prev.totalLength);}
  prev=s;frames.push(a.full);roiHashes.push(a.roi);states.push(s);if(keys.includes(f))seekMap.set(f,{full:a.full,roi:a.roi,state:a.stateSha});
  fs.writeFileSync(path.join(out,'frames','f'+String(f).padStart(4,'0')+'.png'),a.image,{flag:'wx'});
 }
 assert.equal(new Set(frames).size,N);assert.equal(new Set(roiHashes).size,N);assert.equal(states[0].p,0);assert.equal(states.at(-1).p,1);assert.equal(Number(states.at(-1).shown),220);
 const seeks=[];for(const f of [...keys].reverse()){await page.evaluate(()=>window.nzGraphSeek(0));const a=await capture(f),reverse={full:a.full,roi:a.roi,state:a.stateSha},first=seekMap.get(f);assert.deepEqual(reverse,first,'exact native seek frame '+f);seeks.push({f,first,reverse});}
 assert.equal(errors.length,0,errors.join(' | '));
 const report={ready,frames:N,fps:FPS,source_unique:new Set(frames).size,roi_unique:new Set(roiHashes).size,source_frame_hashes:frames,roi_frame_hashes:roiHashes,source_frame_list_sha256:sha(frames.join('\n')),roi_frame_list_sha256:sha(roiHashes.join('\n')),geometry:{maxTipGap,maxDashError,minStep,maxStep,minValueStep:minV},clip,states,seeks,manual:false,paused_native_gsap:true};
 fs.writeFileSync(path.join(out,'native.json'),JSON.stringify(report,null,2)+'\n');console.log('300 actual native SVG/GSAP source PNGs, 300 distinct chart ROI screenshots, ten exact reverse seeks and measured point/dash/contact PASS');
}finally{await browser.close();}
