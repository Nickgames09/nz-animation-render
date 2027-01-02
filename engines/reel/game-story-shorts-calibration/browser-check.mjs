import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),rp='standalone-out/receipt.json',r=JSON.parse(fs.readFileSync(rp));
assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');assert.equal(process.env.RUNNER_OS,'Linux');assert.equal(process.env.GITHUB_REPOSITORY,'Nickgames09/nz-animation-render');assert.equal(process.env.GITHUB_REF,'refs/heads/test/dot-game-story-shorts-calibration-20270102');
assert.equal(r.motor,'reel-skills-game-story-shorts');assert.equal(r.estado,'state_checked');assert.equal(r.proof_only,true);assert.equal(r.gateway_ready,false);
for(const [n,k] of [['story.js','source_sha256'],['index.html','index_sha256'],['brief.js','runtime_brief_sha256']])assert.equal(sha(fs.readFileSync('kit/nz/'+n)),r[k]);
const page=await openPage('./kit/nz/index.html',{size:[720,1280],query:'scale=1',timeout:180000});
try{
 assert.ok(await page.evaluate('window.__ready===true&&Math.abs(SHOWCASE.duration-9)<1e-9&&RS.story.fps===60&&SHOWCASE.cues.length===0&&typeof NZ_GAME_CAL.qa==="function"'));
 await page.evaluate(`window.__gameRaw=new Map();window.__gamePhysical=document.createElement('canvas');window.__gamePhysical.width=360;window.__gamePhysical.height=640;const pg=window.__gamePhysical.getContext('2d',{willReadFrequently:true});
 window.__gameCapture=(i,mode)=>{
  window.renderAt(i/60);const c=document.getElementById('c'),g=c.getContext('2d'),q=NZ_GAME_CAL.qa(),src=NZ_GAME_CAL.source();
  if(c.width!==720||c.height!==1280||q.source.join(',')!=='360,640'||q.gap<0||q.gap>=1e-7||q.clear<.12||!q.front||q.bounds[0]<20||q.bounds[2]>700||q.bounds[1]<180||q.bounds[3]>1080)throw Error('mechanical contact/framing '+i+' '+JSON.stringify(q));
  pg.setTransform(1,0,0,1,0,0);pg.globalAlpha=1;pg.globalCompositeOperation='copy';pg.drawImage(src,0,0,360,640);
  const native=pg.getImageData(20,200,320,300).data;let physical='';
  for(let j=0;j<native.length;j+=4)physical+=String.fromCharCode(Math.round(.299*native[j]+.587*native[j+1]+.114*native[j+2]));
  let exact=null,luma=null;
  if(mode!=='none'){const raw=g.getImageData(0,0,720,1280).data;let sum=0,min=255,max=0,bright=0;for(let j=0;j<raw.length;j+=4){const y=.299*raw[j]+.587*raw[j+1]+.114*raw[j+2];sum+=y;min=Math.min(min,y);max=Math.max(max,y);bright+=y>40}luma={f:i,mean:sum/(720*1280),span:max-min,bright:bright/(720*1280)};
   if(mode==='save')window.__gameRaw.set(i,{raw,native});else{const a=window.__gameRaw.get(i);exact={rgba:a.raw.every((v,j)=>v===raw[j]),physical:a.native.every((v,j)=>v===native[j])};}}
  return{jpeg:c.toDataURL('image/jpeg',.93),q,physical:btoa(physical),exact,luma};
 };
 window.__gameControl=(i,p)=>{const c=document.getElementById('c'),g=c.getContext('2d'),patch=()=>Array.from(g.getImageData(p[0]-3,p[1]-3,7,7).data);
  window.renderAt(i/60);const baseline=c.toDataURL('image/jpeg',.93),before=patch();let hidden;
  try{NZ_GAME_CAL.setVisible(false);window.renderAt(i/60);hidden=patch();}finally{NZ_GAME_CAL.setVisible(true);window.renderAt(i/60);}
  const restored=c.toDataURL('image/jpeg',.93),after=patch();let count=0,peak=0,mean=[0,0,0];for(let j=0;j<before.length;j+=4){let d=0;for(let k=0;k<3;k++){d=Math.max(d,Math.abs(before[j+k]-hidden[j+k]));mean[k]+=before[j+k]/49;}if(d>=8)count++;peak=Math.max(peak,d);}
  return{baseline,restored,before,hidden,after,count,peak,mean};
 };true`);
 fs.mkdirSync('game-story-frames');
 const keys=[0,66,114,147,204,270,315,390,480,539],keyset=new Set(keys),hashes=[],physical=[],states=[],centers=[],luma=[],controls=[];let changed=0,lag=Infinity,maxGap=0,minClear=Infinity,minWidth=Infinity;
 for(let i=0;i<540;i++){const d=await page.evaluate(`window.__gameCapture(${i},'${keyset.has(i)?'save':'none'}')`),jpg=Buffer.from(d.jpeg.split(',')[1],'base64'),p=Buffer.from(d.physical,'base64');assert.ok(jpg.length>1000);
  hashes.push(sha(jpg));states.push(sha(JSON.stringify(d.q.state)));centers.push({i,center:d.q.center});maxGap=Math.max(maxGap,d.q.gap);minClear=Math.min(minClear,d.q.clear);minWidth=Math.min(minWidth,d.q.bounds[2]-d.q.bounds[0]);if(i)changed+=!p.equals(physical[i-1]);if(i>=30){let old=physical[i-30],sum=0;for(let j=0;j<p.length;j++)sum+=Math.abs(p[j]-old[j]);lag=Math.min(lag,sum/p.length)}physical.push(p);
  if(d.luma){luma.push(d.luma);fs.writeFileSync('standalone-out/native-luma.json',JSON.stringify(luma));assert.ok(d.luma.mean>=40&&d.luma.span>=60&&d.luma.bright>=.4,'historical luma '+JSON.stringify(d.luma));}
  fs.writeFileSync('game-story-frames/f'+String(i).padStart(4,'0')+'.jpg',jpg,{flag:'wx'});if(i%120===0)console.log(i+'/540');
 }
 const ph=physical.map(sha);fs.writeFileSync('standalone-out/native-hashes.txt',hashes.join('\n')+'\n');fs.writeFileSync('standalone-out/physical-hashes.txt',ph.join('\n')+'\n');
 fs.writeFileSync('standalone-out/native-diagnostic.json',JSON.stringify({unique:new Set(hashes).size,physicalUnique:new Set(ph).size,changed,lag,maxGap,minClear,minWidth}));
 assert.equal(new Set(hashes).size,540);assert.equal(new Set(ph).size,540);assert.equal(sha(JSON.stringify(states)),r.selected.state_sha256);assert.ok(changed>=530&&lag>.05);
 for(let j=0;j<2;j++)for(const i of [...keys].reverse()){await page.evaluate('window.renderAt(0)');const d=await page.evaluate(`window.__gameCapture(${i},'compare')`);assert.deepEqual(d.exact,{rgba:true,physical:true},'raw seek '+j+':'+i);assert.equal(sha(Buffer.from(d.jpeg.split(',')[1],'base64')),hashes[i]);assert.equal(sha(Buffer.from(d.physical,'base64')),ph[i]);assert.equal(sha(JSON.stringify(d.q.state)),states[i]);}
 for(const i of keys){const p=centers[i].center,d=await page.evaluate(`window.__gameControl(${i},${JSON.stringify(p)})`),baselineHash=sha(Buffer.from(d.baseline.split(',')[1],'base64')),restoredHash=sha(Buffer.from(d.restored.split(',')[1],'base64'));
  assert.equal(baselineHash,hashes[i]);assert.equal(restoredHash,hashes[i]);assert.deepEqual(d.before,d.after);assert.ok(d.count>=24&&d.peak>=8,'actual optical payload control '+i);controls.push({i,x:p[0],y:p[1],baselineHash,restoredHash,before:d.before,hidden:d.hidden,after:d.after,count:d.count,peak:d.peak,mean:d.mean});fs.writeFileSync('standalone-out/controls.json',JSON.stringify(controls));}
 r.native={frames:540,unique:540,physical_unique:540,exact_rounds:2,reverse_rgba:10,reverse_physical:10,contacts:2700,rays:540,controls:10,physical_changed:changed,physical_lag30_min:lag,maxGap,minClear,minWidth,luma,state_sha256:sha(JSON.stringify(states)),source_frame_list_sha256:sha(hashes.join('\n')),physical_frame_list_sha256:sha(ph.join('\n')),controls_sha256:sha(JSON.stringify(controls)),source_sha256:r.source_sha256,brief_sha256:r.brief_sha256,index_sha256:r.index_sha256,runtime_brief_sha256:r.runtime_brief_sha256,origin_sha256:r.origin_sha256,request_sha256:r.request_sha256,git_commit:r.git_commit};
 r.estado='checked';fs.writeFileSync(rp,JSON.stringify(r,null,2)+'\n');console.log('Native actual nearest 360x640 + 540 distinct physical captures + strict reverse PASS');
}finally{await page.close();}
