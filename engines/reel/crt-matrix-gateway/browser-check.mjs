import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),rp='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(rp));
assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');assert.equal(process.env.RUNNER_OS,'Linux');assert.equal(process.env.GITHUB_REPOSITORY,'Nickgames09/nz-animation-render');
assert.equal(r.motor,'reel-skills-crt-matrix');assert.equal(r.estado,'state_checked');assert.equal(r.frames,540);assert.equal(r.kit_checkout,true);assert.ok(['check','render'].includes(r.operacao));
for(const [n,k] of [['request.json','sha256_envelope_canonico'],['config.json','config_sha256'],['brief.json','sha256_brief_canonica'],['story.js','sha256_fonte_adaptada'],['plan.cjs','plan_sha256']])assert.equal(sha(fs.readFileSync('crt-matrix-stage/'+n)),r[k]);
for(const [n,k] of [['story.js','sha256_fonte_adaptada'],['index.html','index_sha256'],['brief.js','runtime_brief_sha256']])assert.equal(sha(fs.readFileSync('kit/nz/'+n)),r[k]);
const page=await openPage('./kit/nz/index.html',{size:[720,1280],query:'scale=1',timeout:180000});
try{
 const hashes=[],maskHashes=[],states=[],masks=[],luma=[],keys=[0,66,134,168,230,300,372,430,480,539];
 const capture=async(f,inspect)=>page.evaluate(`(()=>{window.renderAt(${f}/60);const c=document.getElementById('c');if(c.width!==720||c.height!==1280||SHOWCASE.cues.length!==0)throw Error('native geometry or sound changed');
 const d=window.NZ_CRT_MASK();if(d.length!==72*86*4)throw Error('mask shape');let m='';for(let i=0;i<d.length;i+=4)m+=String.fromCharCode(d[i]);
 let qa=null;if(${inspect}){const p=c.getContext('2d').getImageData(0,0,720,1280).data;let sum=0,min=255,max=0,bright=0;for(let i=0;i<p.length;i+=4){const y=.299*p[i]+.587*p[i+1]+.114*p[i+2];sum+=y;min=Math.min(min,y);max=Math.max(max,y);if(y>40)bright++;}qa={f:${f},mean:sum/(720*1280),min,max,bright:bright/(720*1280)};}
 return{jpg:c.toDataURL('image/jpeg',.93),mask:btoa(m),state:JSON.stringify(window.nzState()),qa}})()`);
 if(r.operacao==='render')fs.mkdirSync('crt-matrix-frames');
 for(let f=0;f<540;f++){let p=await capture(f,keys.includes(f)),j=Buffer.from(p.jpg.split(',')[1],'base64'),m=Buffer.from(p.mask,'base64');assert.ok(j.length>1000);hashes.push(sha(j));states.push(p.state);masks.push(m);maskHashes.push(sha(m));if(p.qa){assert.ok(p.qa.mean>=20&&p.qa.max-p.qa.min>=85&&p.qa.bright>=.15);luma.push(p.qa);}if(r.operacao==='render')fs.writeFileSync('crt-matrix-frames/f'+String(f).padStart(4,'0')+'.jpg',j,{flag:'wx'});}
 assert.equal(new Set(hashes).size,540);assert.equal(new Set(maskHashes).size,540);assert.equal(sha(states.join('\n')),r.check_nativo_estados.selected.state_sha256);
 for(const f of [...keys].reverse()){await capture(0,false);const p=await capture(f,true);assert.equal(sha(Buffer.from(p.jpg.split(',')[1],'base64')),hashes[f]);assert.equal(sha(Buffer.from(p.mask,'base64')),maskHashes[f]);assert.equal(p.state,states[f]);}
 const lag=masks.slice(30).map((m,i)=>m.reduce((a,v,j)=>a+Math.abs(v-masks[i][j]),0)/m.length);assert.equal(lag.length,510);assert.ok(Math.min(...lag)>.05);
 r.check_nativo_browser={samples:540,unique:540,native_seek_exact:10,mask_seek_exact:10,mask_unique:540,mask_lag_samples:510,mask_lag_min:Math.min(...lag),source_frame_list_sha256:sha(hashes.join('\n')),mask_frame_list_sha256:sha(maskHashes.join('\n')),luma,state_sha256:sha(states.join('\n')),config_sha256:r.config_sha256,origin_sha256:r.origem_sha256_declarado,source_sha256:r.sha256_fonte_adaptada,plan_sha256:r.plan_sha256,brief_sha256:r.sha256_brief_canonica,index_sha256:r.index_sha256,runtime_brief_sha256:r.runtime_brief_sha256};
 fs.writeFileSync(rp,JSON.stringify(r,null,2)+'\n');console.log('CRT native technical compositor, real mask independent of phosphor effects, exact seek/luma gates PASS');
}finally{await page.close();}
