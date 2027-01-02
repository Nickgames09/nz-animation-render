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
 const frames=[0,95,96,192,288,384,480,575],expected=[];
 for(const i of frames){const a=await seek(i);expected.push(hash(a.pixels));fs.writeFileSync(path.join(folder,'still-'+i+'.png'),a.pixels)}
 for(let j=frames.length-1;j>=0;j--)assert.equal(hash((await seek(frames[j])).pixels),expected[j]);assert.equal(new Set(expected).size,frames.length);
 fs.writeFileSync(path.join(folder,'determinism.json'),JSON.stringify({frames,sha256:expected,reverseSeeking:true},null,2));
 const states=[],hashes=[],counts=[];let prev=null,checks=0,minAxis=Infinity,maxStep=0;
 for(let i=0;i<576;i++){
  const a=await seek(i),p=a.state;assert.equal(a.frame,i);assert.ok(Math.abs(a.t-i/60)<1e-9);assert.equal(a.beat,Math.min(5,Math.floor(a.t/1.6)));
  assert.equal(p.items.length,24);assert.equal(new Set(p.items.map(x=>x.id)).size,24);assert.ok(p.count>=0&&p.count<=24&&(!prev||p.count>=prev.count));assert.equal(p.count,p.items.filter(x=>x.landed).length);assert.equal(p.count,p.groups.reduce((s,g)=>s+g.count,0));
  for(let g=0;g<4;g++)assert.equal(p.groups[g].count,p.items.filter(x=>x.g===g&&x.landed).length);
  if(counts.at(-1)!==p.count)counts.push(p.count);
  const v=p.items.filter(x=>x.visible);for(let j=0;j<v.length;j++){const x=v[j];assert.ok(x.x-22>=0&&x.x+22<=720&&x.y-22>=470&&x.y+22<=1100);for(let k=j+1;k<v.length;k++){const y=v[k];const sep=Math.max(Math.abs(x.x-y.x),Math.abs(x.y-y.y));assert.ok(sep>=44,'overlap '+i);minAxis=Math.min(minAxis,sep);checks++}}
  if(prev)for(let j=0;j<24;j++){const x=p.items[j],y=prev.items[j];if(x.visible&&y.visible)maxStep=Math.max(maxStep,Math.hypot(x.x-y.x,x.y-y.y))}
  prev=p;states.push(p);hashes.push(hash(a.pixels));fs.writeFileSync(path.join(folder,'frames','f'+String(i).padStart(4,'0')+'.png'),a.pixels);if(i%60===0)console.log(i+'/576');
 }
 assert.equal(checks,102188);assert.ok(minAxis>=47&&maxStep<10);assert.equal(counts.length,25);assert.equal(prev.count,24);assert.deepEqual(prev.groups.map(g=>g.count),[6,6,6,6]);assert.equal(prev.shiftX,1);assert.equal(prev.shiftY,1);assert.equal(new Set(hashes).size,576);assert.deepEqual(errors,[]);
 fs.writeFileSync(path.join(folder,'physics.json'),JSON.stringify({states:576,pairChecks:checks,penetrations:0,minAxisSeparation:minAxis,paintedExtent:47,maxStep,countTransitions:counts,final:prev.groups.map(g=>g.count),total:prev.count,cameraFixed:true},null,2));
 fs.writeFileSync(path.join(folder,'motion.json'),JSON.stringify(states));fs.writeFileSync(path.join(folder,'frames.json'),JSON.stringify({nativeFrames:576,nativeUnique:576,sha256:hashes},null,2));
}finally{await browser.close()}
