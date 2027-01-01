import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {openPage} from '../../../kit/scripts/lib/chrome.mjs';import physics from './physics.cjs';
const hash=x=>createHash('sha256').update(x).digest('hex'),receipt='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(receipt,'utf8')),config=fs.readFileSync('kinetic-black-stage/config.json');
assert.equal(r.motor,'reel-skills-kinetic-black');assert.equal(r.estado,'state_checked');assert.equal(r.frames,540);
assert.equal(hash(config),r.config_sha256);assert.equal(hash(fs.readFileSync('kinetic-black-stage/story.js')),r.sha256_fonte_adaptada);assert.equal(hash(fs.readFileSync('kit/nz/story.js')),r.sha256_fonte_adaptada);
assert.equal(hash(fs.readFileSync('kinetic-black-stage/brief.json')),r.sha256_brief_canonica);
assert.equal(hash(fs.readFileSync('kinetic-black-stage/request.json')),r.sha256_envelope_canonico);
const params=JSON.parse(config).params;
const page=await openPage('./kit/nz/index.html',{size:[720,1280],query:'scale=1'});
try{
 assert.ok(await page.evaluate('document.readyState==="complete"&&window.__ready===true&&typeof RS==="object"&&RS.story.beats.length===3&&RS.story.fps===60&&window.SHOWCASE.duration===9&&typeof window.nzStateAt==="function"'));
 await page.evaluate(`window.__nzLumas=[];window.__nzSmall=document.createElement('canvas');window.__nzSmall.width=180;window.__nzSmall.height=320;window.__nzG=window.__nzSmall.getContext('2d');window.__nzCapture=(i,measure)=>{window.renderAt(i/60);const c=document.getElementById('c');if(measure){const d=c.getContext('2d').getImageData(0,0,720,1280).data;let sum=0,bright=0,min=255,max=0;for(let j=0;j<d.length;j+=4){const y=.299*d[j]+.587*d[j+1]+.114*d[j+2];sum+=y;if(y>40)bright++;min=Math.min(min,y);max=Math.max(max,y)}if(sum/(720*1280)<8||bright/(720*1280)<.04||max-min<180)throw Error('Kinetic luma gate');window.__nzG.drawImage(c,0,0,180,320);const a=window.__nzG.getImageData(0,0,180,320).data,y=new Uint8Array(57600);for(let z=0;z<y.length;z++)y[z]=Math.round(.299*a[z*4]+.587*a[z*4+1]+.114*a[z*4+2]);window.__nzLumas.push(y)}return {jpeg:c.toDataURL('image/jpeg',.95),state:window.nzStateAt(i/60)}};true`);
 const states=[],hashes=[];for(let i=0;i<540;i++){const q=await page.evaluate(`window.__nzCapture(${i},true)`);assert.ok(q.jpeg.startsWith('data:image/jpeg;base64,'));hashes.push(hash(Buffer.from(q.jpeg.split(',')[1],'base64')));states.push(q.state)}
 assert.equal(new Set(hashes).size,540);const checks=physics.verifyStates(states,params);
 const seek=Array.from({length:10},(_,i)=>Math.round((539*i)/9)).reverse();
 for(const i of seek){await page.evaluate('window.renderAt(0)');const q=await page.evaluate(`window.__nzCapture(${i},false)`);assert.equal(hash(Buffer.from(q.jpeg.split(',')[1],'base64')),hashes[i]);assert.deepEqual(q.state,states[i])}
 const motion=await page.evaluate(`(()=>{const L=window.__nzLumas;function mad(a,b,y0,y1){let s=0,n=0;for(let y=y0;y<y1;y++)for(let x=0;x<180;x++){s+=Math.abs(a[y*180+x]-b[y*180+x]);n++}return s/n}const d=L.slice(1).map((b,i)=>mad(L[i],b,62,225)),p=[],f=[];for(let i=0;i<510;i++){let sum=0;for(let j=i;j<i+30;j++)sum+=d[j];p.push(sum);f.push(mad(L[i],L[i+30],62,274))}return {physical_roi_min:Math.min(...p),full_roi_min:Math.min(...f)}})()`);
 assert.ok(motion.physical_roi_min>=8&&motion.full_roi_min>=1);
 r.check_nativo_browser={...checks,...motion,unique:540,seek_pass:10,source_frame_list_sha256:hash(hashes.join('\n')),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,origin_sha256:r.origem_sha256_declarado};
 fs.writeFileSync(receipt,JSON.stringify(r,null,2)+'\n');console.log('Kinetic native browser: 540 samples, 540 unique, 10 seek, physical ROI PASS');
}finally{await page.close()}
