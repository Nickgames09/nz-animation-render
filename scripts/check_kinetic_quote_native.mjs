// Runner-only, same pinned browser and manual renderer as render.mjs; no full MP4.
import {chromium} from 'playwright';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const root=pathToFileURL(path.resolve('.')+'/').href,chrome=process.env.CHROME;
if(!chrome||!fs.existsSync(chrome))throw Error('Installed Chrome only');
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',r=>r.request().url().startsWith(root)||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(root+'index.html',{waitUntil:'load',timeout:120000});await page.waitForFunction(()=>typeof window.nzSeek==='function');
 const status=await page.evaluate(()=>({width:document.getElementById('c').width,height:document.getElementById('c').height,manual:typeof window.renderAt==='undefined',duration:STORY.duration,fps:STORY.fps}));
 assert.deepEqual(status,{width:720,height:1280,manual:true,duration:9.6,fps:60});
 const seek=i=>page.evaluate(i=>window.nzSeek(i),i);
 const hash=x=>createHash('sha256').update(Buffer.from(x.split(',')[1],'base64')).digest('hex');
 const boundary=[0,95,96,191,287,288,383,479,575],expected=[];
 for(const i of boundary){const a=await seek(i);assert.equal(a.beat,Math.floor(i/96));expected.push(hash(a.image))}
 for(let j=boundary.length-1;j>=0;j--)assert.equal(hash((await seek(boundary[j])).image),expected[j]);assert.equal(new Set(expected).size,boundary.length);
 const metrics=await page.evaluate(()=>{
  const canvas=document.getElementById('c'),g=canvas.getContext('2d'),out=[];
  for(const p of window.NZ_QUOTE_TEST.parts)for(let i=0;i<2;i++){
   g.font='700 100px DejaVu Sans';const size=100*p[i+2]/g.measureText(p[i]).width;g.font='700 '+size+'px DejaVu Sans';
   let m=g.measureText(p[i]);out.push({label:p[i],size,width:m.width,target:p[i+2],ascent:m.actualBoundingBoxAscent,descent:m.actualBoundingBoxDescent});
  }return out;
 });
 assert.equal(metrics.length,12);assert.ok(metrics.every(x=>x.size>=36&&Math.abs(x.width-x.target)<1&&x.ascent>15&&x.descent>=0&&x.size<310));
 const windows=await page.evaluate(()=>{
  const source=document.getElementById('c'),mini=document.createElement('canvas');mini.width=180;mini.height=320;const c=mini.getContext('2d',{willReadFrequently:true}),cache=new Map(),out=[];
  function mask(f){if(cache.has(f))return cache.get(f);window.nzSeek(f);c.drawImage(source,0,0,180,320);const pix=c.getImageData(0,56,180,164).data,values=[];for(let i=0;i<pix.length;i+=4){const [r,g,b]=pix.slice(i,i+3);values.push(r>180&&g>130&&b<100?2:r>180&&g>140&&b>110?1:0)}cache.set(f,values);return values}
  for(let j=0;j<6;j++)for(const i of [0,24,48,65]){const f=j*96+i,a=mask(f),b=mask(f+30);let changed=0,ya=0,yb=0;for(let k=0;k<a.length;k++){changed+=a[k]!==b[k];ya+=a[k]===2;yb+=b[k]===2}out.push({start:f,end:f+30,ratio:changed/a.length,yellowDelta:yb-ya})}return out;
 });
 assert.equal(windows.length,24);assert.ok(windows.every(z=>z.ratio>.004&&z.yellowDelta>0));assert.deepEqual(errors,[]);
 const sha=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
 const origin=JSON.parse(fs.readFileSync('envelope.json')).origem_sha256;
 console.log(JSON.stringify({source_sha256:sha('scene.js'),brief_sha256:sha('brief.json'),renderer_sha256:sha('render.mjs'),assembled_sha256:sha('assembled.js'),origin_sha256:origin,schema:'nz-kinetic-quote-native-check/1',boundary,sha256:expected,reverseSeeking:true,metrics,windows,full_render:false,publicacao:false,qa_artistico:'PENDENTE'}));
}finally{await browser.close()}
