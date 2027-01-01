import fs from 'node:fs';import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex'),receipt='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(receipt,'utf8'));
assert.equal(r.motor,'reel-skills-map-route');assert.equal(r.estado,'state_checked');assert.equal(r.frames,576);
for(const [file,key] of [['config.json','config_sha256'],['story.js','sha256_fonte_adaptada'],['brief.json','sha256_brief_canonica'],['request.json','sha256_envelope_canonico']])assert.equal(hash(fs.readFileSync('map-route-stage/'+file)),r[key]);
assert.equal(hash(fs.readFileSync('kit/nz/story.js')),r.sha256_fonte_adaptada);
const brief=JSON.parse(fs.readFileSync('map-route-stage/brief.json','utf8'));
const page=await openPage('./kit/nz/index.html',{size:[720,1280],query:'scale=1'});
try{
 assert.ok(await page.evaluate('document.readyState==="complete"&&window.__ready===true&&typeof RS==="object"&&RS.story.beats.length===6&&RS.story.fps===60&&Math.abs(window.SHOWCASE.duration-9.6)<1e-9&&typeof window.nzRoutePose==="function"'));
 assert.deepEqual(await page.evaluate('RS.story.route'),brief.route);
 await page.evaluate(`window.__nzSmall=document.createElement('canvas');window.__nzSmall.width=180;window.__nzSmall.height=320;window.__nzG=window.__nzSmall.getContext('2d');window.__nzCapture=i=>{window.renderAt(i/60);const c=document.getElementById('c');window.__nzG.drawImage(c,0,0,180,320);const d=window.__nzG.getImageData(18,70,144,136).data;let v='';for(let j=0;j<d.length;j+=4)v+=String.fromCharCode(Math.round(.299*d[j]+.587*d[j+1]+.114*d[j+2]));return {jpeg:c.toDataURL('image/jpeg',.95),roi:btoa(v),pose:window.nzRoutePose(i/60)}};true`);
 const hashes=[],roiHashes=[],states=[];
 for(let i=0;i<576;i++){const x=await page.evaluate(`window.__nzCapture(${i})`);assert.ok(x.jpeg.startsWith('data:image/jpeg;base64,'));hashes.push(hash(Buffer.from(x.jpeg.split(',')[1],'base64')));roiHashes.push(hash(Buffer.from(x.roi,'base64')));states.push(x.pose);}
 assert.equal(new Set(hashes).size,576);
 const map_changed=roiHashes.slice(1).filter((h,i)=>h!==roiHashes[i]).length;assert.equal(map_changed,575);
 assert.deepEqual(states[0].pos,[140,brief.route.inicio_y]);assert.deepEqual(states.at(-1).pos,[560,brief.route.fim_y]);
 for(let i=1;i<576;i++){assert.ok(states[i].q>states[i-1].q);assert.ok(Math.hypot(states[i].pos[0]-states[i-1].pos[0],states[i].pos[1]-states[i-1].pos[1])>0);}
 const seeks=Array.from({length:10},(_,i)=>Math.round(575*i/9)).reverse();
 for(const i of seeks){await page.evaluate('window.renderAt(0)');const x=await page.evaluate(`window.__nzCapture(${i})`);assert.equal(hash(Buffer.from(x.jpeg.split(',')[1],'base64')),hashes[i]);assert.equal(hash(Buffer.from(x.roi,'base64')),roiHashes[i]);assert.deepEqual(x.pose,states[i]);}
 r.check_nativo_browser={samples:576,unique:576,seek_pass:10,map_changed,source_frame_list_sha256:hash(hashes.join('\n')),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,origin_sha256:r.origem_sha256_declarado};
 fs.writeFileSync(receipt,JSON.stringify(r,null,2)+'\n');console.log('Map Route native browser: 576 unique samples, 575 map pairs, 10 reverse seeks');
}finally{await page.close()}

