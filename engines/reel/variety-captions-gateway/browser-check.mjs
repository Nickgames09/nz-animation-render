import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex'),rp='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(rp));
assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');assert.equal(process.env.RUNNER_OS,'Linux');assert.equal(process.env.GITHUB_REPOSITORY,'Nickgames09/nz-animation-render');
assert.equal(r.motor,'reel-skills-variety-captions');assert.equal(r.estado,'state_checked');assert.equal(r.frames,576);assert.equal(r.kit_checkout,true);assert.ok(['check','render'].includes(r.operacao));
for(const [n,k] of [['request.json','sha256_envelope_canonico'],['config.json','config_sha256'],['brief.json','sha256_brief_canonica'],['story.js','sha256_fonte_adaptada'],['manual-variety.js','manual_sha256']])assert.equal(sha(fs.readFileSync('variety-captions-stage/'+n)),r[k]);
for(const [n,k] of [['render-scene.js','runtime_script_sha256'],['index.html','index_sha256']])assert.equal(sha(fs.readFileSync('kit/nz/'+n)),r[k]);
const page=await openPage('./kit/nz/index.html',{size:[720,1280],query:'scale=1',timeout:180000});
try{
 assert.equal(await page.evaluate("typeof window.nzManualDraw==='function'&&typeof window.renderAt==='undefined'"),true);
 const hashes=[],states=[],poses=[],roi=[],luma=[],keys=[0,71,95,96,192,288,384,480,552,575];let contacts=0;
 const capture=async(f,inspect)=>page.evaluate(`(()=>{window.nzManualDraw(${f});const c=document.getElementById('c'),s=window.nzStateAt(${f}/60);if(c.width!==720||c.height!==1280||!s.caption)throw Error('manual frame geometry');
 const o=document.createElement('canvas');o.width=180;o.height=320;const x=o.getContext('2d',{willReadFrequently:true});x.drawImage(c,0,0,180,320);const a=x.getImageData(18,60,153,165).data;let z='';for(let i=0;i<a.length;i+=4)z+=String.fromCharCode(Math.round(.299*a[i]+.587*a[i+1]+.114*a[i+2]));
 let qa=null;if(${inspect}){const d=c.getContext('2d').getImageData(0,0,720,1280).data;let sum=0,min=255,max=0,bright=0;for(let i=0;i<d.length;i+=4){const y=.299*d[i]+.587*d[i+1]+.114*d[i+2];sum+=y;min=Math.min(min,y);max=Math.max(max,y);if(y>40)bright++;}qa={f:${f},mean:sum/(720*1280),min,max,bright:bright/(720*1280)};}
 return{jpg:c.toDataURL('image/jpeg',.93),state:s,roi:btoa(z),qa}})()`);
 if(r.operacao==='render')fs.mkdirSync('variety-captions-frames');
 for(let f=0;f<576;f++){let p=await capture(f,keys.includes(f)),j=Buffer.from(p.jpg.split(',')[1],'base64');assert.ok(j.length>1000);hashes.push(sha(j));states.push(JSON.stringify(p.state));poses.push(JSON.stringify(p.state.pose));roi.push(Buffer.from(p.roi,'base64'));const c=p.state.caption;assert.ok(c.left>=36&&c.right<=684&&c.top>=930&&c.bottom<=1230);if(p.state.pose.contact){contacts++;assert.ok(Math.hypot(p.state.pose.tip[0]-p.state.pose.v.p[0],p.state.pose.tip[1]-p.state.pose.v.p[1])<=1e-8);}
  if(p.qa){assert.ok(p.qa.mean>=20&&p.qa.max-p.qa.min>=60&&p.qa.bright>=.15);luma.push(p.qa);}if(r.operacao==='render')fs.writeFileSync('variety-captions-frames/f'+String(f).padStart(4,'0')+'.jpg',j,{flag:'wx'});}
 assert.equal(contacts,482);assert.equal(new Set(hashes).size,576);assert.equal(sha(poses.join('\n')),r.check_nativo_estados.selected.state_sha256);
 for(const f of [...keys].reverse()){await capture(0,false);const p=await capture(f,true);assert.equal(sha(Buffer.from(p.jpg.split(',')[1],'base64')),hashes[f]);assert.equal(JSON.stringify(p.state),states[f]);assert.ok(Buffer.from(p.roi,'base64').equals(roi[f]));}
 const lag=roi.slice(30).map((x,i)=>x.reduce((a,v,j)=>a+Math.abs(v-roi[i][j]),0)/x.length);assert.equal(lag.length,546);assert.ok(Math.min(...lag)>=1);
 r.check_nativo_browser={samples:576,unique:576,native_seek_exact:10,caption_bounds_checks:576,contact_checks:contacts,roi_lag_samples:546,roi_lag_min:Math.min(...lag),manual_t_to_k:true,source_frame_list_sha256:sha(hashes.join('\n')),luma,state_sha256:sha(poses.join('\n')),config_sha256:r.config_sha256,origin_sha256:r.origem_sha256_declarado,source_sha256:r.sha256_fonte_adaptada,brief_sha256:r.sha256_brief_canonica,manual_sha256:r.manual_sha256,index_sha256:r.index_sha256,runtime_script_sha256:r.runtime_script_sha256};
 fs.writeFileSync(rp,JSON.stringify(r,null,2)+'\n');console.log('Variety Captions native manual contact, actual text bounds, exact seeks and physical ROI PASS');
}finally{await page.close();}
