import {chromium} from 'playwright';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const folder=path.resolve('out'),root=pathToFileURL(path.resolve('.')+'/').href,chrome=process.env.CHROME;
if(!chrome||!fs.existsSync(chrome))throw Error('Installed Chrome only');fs.mkdirSync(path.join(folder,'frames'),{recursive:true});const hash=b=>createHash('sha256').update(b).digest('hex');
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',r=>r.request().url().startsWith(root)||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(root+'index.html',{waitUntil:'load',timeout:120000});await page.waitForFunction(()=>typeof window.nzSeek==='function');
 const status=await page.evaluate(()=>({width:document.getElementById('c').width,height:document.getElementById('c').height,manual:typeof window.renderAt==='undefined',duration:STORY.duration,fps:STORY.fps}));
 assert.deepEqual(status,{width:720,height:1280,manual:true,duration:9.6,fps:60});
 const seek=async i=>{const a=await page.evaluate(i=>window.nzSeek(i),i);return {...a,pixels:Buffer.from(a.image.split(',')[1],'base64')}};
 const frames=[0,95,96,191,287,288,383,479,575],expected=[];
 for(const i of frames){const a=await seek(i);expected.push(hash(a.pixels));fs.writeFileSync(path.join(folder,'still-'+i+'.png'),a.pixels)}
 for(let j=frames.length-1;j>=0;j--)assert.equal(hash((await seek(frames[j])).pixels),expected[j]);assert.equal(new Set(expected).size,frames.length);
 fs.writeFileSync(path.join(folder,'determinism.json'),JSON.stringify({frames,sha256:expected,reverseSeeking:true},null,2));
 const parts=await page.evaluate(()=>window.NZ_QUOTE_TEST.parts);
 const states=[],hashes=[],starts=[],ends=[];let prev=null,maxStep=0,maxRotationStep=0;
 for(let i=0;i<576;i++){
  const a=await seek(i),p=a.state,j=Math.floor(i/96),u=(i%96)/95,w=parts[j];
  assert.equal(a.frame,i);assert.ok(Math.abs(a.t-i/60)<1e-9);assert.equal(a.beat,j);assert.equal(p.i,j);assert.ok(Math.abs(p.u-u)<1e-12&&Math.abs(p.fill-u)<1e-12);
  assert.ok(p.xa-w[2]/2>10&&p.xa+w[2]/2<710&&p.xb-w[3]/2-12>0&&p.xb+w[3]/2+12<720&&p.ya>=375&&p.yb<=775&&p.ya<p.yb-250);
  if(i%96===0)starts.push({frame:i,beat:p.i,fill:p.fill});if(i%96===95)ends.push({frame:i,beat:p.i,fill:p.fill});
  if(prev&&prev.i===p.i){assert.ok(p.fill>=prev.fill&&p.u>=prev.u);maxStep=Math.max(maxStep,Math.hypot(p.xa-prev.xa,p.ya-prev.ya),Math.hypot(p.xb-prev.xb,p.yb-prev.yb));maxRotationStep=Math.max(maxRotationStep,Math.abs(p.rot-prev.rot));}
  prev=p;states.push(p);hashes.push(hash(a.pixels));fs.writeFileSync(path.join(folder,'frames','f'+String(i).padStart(4,'0')+'.png'),a.pixels);if(i%60===0)console.log(i+'/576');
 }
 assert.equal(starts.length,6);assert.equal(ends.length,6);assert.ok(starts.every(x=>x.fill<1e-12)&&ends.every(x=>Math.abs(x.fill-1)<1e-12));assert.ok(maxStep>0&&maxStep<3&&maxRotationStep<.004);assert.equal(new Set(hashes).size,576);assert.deepEqual(errors,[]);
 fs.writeFileSync(path.join(folder,'physics.json'),JSON.stringify({states:576,starts,ends,maxStep,maxRotationStep,boundary287To288:hashes[287]!==hashes[288],cameraFixed:true,checks:'exact beat/fill and typographic travel/bounds'},null,2));
 fs.writeFileSync(path.join(folder,'motion.json'),JSON.stringify(states));fs.writeFileSync(path.join(folder,'frames.json'),JSON.stringify({nativeFrames:576,nativeUnique:576,sha256:hashes},null,2));
}finally{await browser.close()}
