import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {openPage} from './chrome.mjs';
const N=540,root=path.dirname(fileURLToPath(import.meta.url)),out=path.join(root,'out');fs.mkdirSync(path.join(out,'frames'),{recursive:true});const read=n=>JSON.parse(fs.readFileSync(path.join(out,n))),r=read('receipt.json'),expected=read('states.json'),hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(hash(fs.readFileSync(path.join(root,'render-scene.js'))),r.source_sha256);assert.equal(hash(JSON.stringify(expected)),r.state_sha256);
const page=await openPage(path.join(root,'index.html'),{size:[720,1280]});
try{
 assert(await page.evaluate('window.__ready===true&&window.SHOWCASE.fps===60&&window.SHOWCASE.duration===9&&window.SHOWCASE.cues.length===0'));
 async function capture(f,inspect=false){const a=await page.evaluate(`(()=>{window.renderAt(${f}/60);const c=document.getElementById('c'),st=window.nzState(),g=c.getContext('2d');let qa=null;if(${inspect}){const p=g.getImageData(0,0,720,1280).data;let sum=0,min=255,max=0,bright=0;for(let i=0;i<p.length;i+=4){const y=.299*p[i]+.587*p[i+1]+.114*p[i+2];sum+=y;min=Math.min(min,y);max=Math.max(max,y);if(y>40)bright++;}qa={mean:sum/(720*1280),min,max,bright:bright/(720*1280)};}return{jpeg:c.toDataURL('image/jpeg',.94),png:${inspect}?c.toDataURL('image/png'):null,st,qa};})()`);
 const b=Buffer.from(a.jpeg.split(',')[1],'base64');return{b,jpeg:hash(b),png:a.png?hash(Buffer.from(a.png.split(',')[1],'base64')):null,st:a.st,qa:a.qa};}
 const seeks=[0,66,123,162,216,258,312,360,444,539],first=new Map();for(const f of seeks)first.set(f,await capture(f,true));for(const f of [...seeks].reverse()){const a=first.get(f),b=await capture(f,true);assert.equal(a.jpeg,b.jpeg);assert.equal(a.png,b.png);assert.deepEqual(a.st,b.st);assert.deepEqual(a.qa,b.qa);assert(a.qa.mean>=40&&a.qa.max-a.qa.min>=60&&a.qa.bright>=.4);}
 const hashes=[],roi=[];let prev=null;
 for(let f=0;f<N;f++){const a=await capture(f),{q,contacts,roi:b,crankLength,rodLength,sliderBounds,pinBounds}=a.st,e=expected[f];for(const k of ['t','R','L','a','theta','axis'])assert(Math.abs(q[k]-e[k])<1e-9,k);for(const k of ['p','s','origin'])assert(q[k].every((x,i)=>Math.abs(x-e[k][i])<1e-9),k);
 assert(contacts.length===6&&contacts.every(x=>Math.abs(x)<1e-8));assert(Math.abs(crankLength-q.R)<1e-8&&Math.abs(rodLength-q.L)<1e-8);assert(sliderBounds[0]>60&&sliderBounds[1]<390);assert(pinBounds.length===4);
 assert(b[0]>14&&b[1]>50&&b[2]<706&&b[3]<1230&&b[2]-b[0]>100&&b[3]-b[1]>90);
 if(prev){assert(Math.hypot(q.p[0]-prev.p[0],q.p[1]-prev.p[1])<3);assert(Math.abs(q.s[0]-prev.s[0])<4);}prev=q;
 hashes.push(a.jpeg);roi.push(b);fs.writeFileSync(path.join(out,'frames','f'+String(f).padStart(4,'0')+'.jpg'),a.b);}
 assert.equal(new Set(hashes).size,540);const lag=roi.slice(30).map((q,i)=>q.reduce((v,x,j)=>v+Math.abs(x-roi[i][j]),0));assert(Math.min(...lag)>2);const roiCanonical=JSON.stringify(roi);
 fs.writeFileSync(path.join(out,'native.json'),JSON.stringify({unique:540,seeks:10,physical_samples:540,min_roi_lag:Math.min(...lag),hashes,frame_list_sha256:hash(hashes.join('\n')+'\n'),projected_roi:roi,projected_roi_canonical:roiCanonical,projected_roi_sha256:hash(roiCanonical),receipt:r},null,2));
}finally{await page.close();}
