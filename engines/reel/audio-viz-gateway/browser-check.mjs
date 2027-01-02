import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),rp='gateway-out/receipt.json',r=JSON.parse(fs.readFileSync(rp));
assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');assert.equal(process.env.RUNNER_OS,'Linux');assert.equal(process.env.GITHUB_REPOSITORY,'Nickgames09/nz-animation-render');
assert.equal(r.motor,'reel-skills-audio-viz');assert.equal(r.estado,'state_checked');assert.equal(r.frames,360);assert.ok(['check','render'].includes(r.operacao));assert.equal(r.kit_checkout,true);
for(const [n,k] of [['request.json','sha256_envelope_canonico'],['config.json','config_sha256'],['brief.json','sha256_brief_canonica'],['story.js','sha256_fonte_adaptada'],['generator.cjs','generator_sha256'],['warmup.js','warmup_sha256']])assert.equal(sha(fs.readFileSync('audio-viz-stage/'+n)),r[k]);
for(const [n,k] of [['story.js','sha256_fonte_adaptada'],['warmup.js','warmup_sha256'],['index.html','index_sha256'],['brief.js','runtime_brief_sha256'],['spectrum.js','runtime_spectrum_sha256']])assert.equal(sha(fs.readFileSync('kit/nz/'+n)),r[k]);
const seek=fs.readFileSync('engines/reel/audio-viz-gateway/seek.js','utf8');assert.equal(sha(seek),'c2158348372aa3f0745f27cb1a46573a845f403b378cfd8d5873eefaf2ee215c');
const page=await openPage('./kit/nz/index.html',{size:[720,1280],query:'scale=1',timeout:180000});
try{
 const b64=await page.evaluate('window.RS_SPECTRUM.data');assert.equal(sha(Buffer.from(b64,'base64')),r.expected_analysis_sha256);
 const physical=await page.evaluate(seek);assert.equal(physical.source_unique,360);assert.equal(physical.band_rows_unique,360);assert.equal(physical.silent,true);
 const hashes=[],keys=[0,1,72,126,183,246,301,359];
 const capture=async f=>Buffer.from((await page.evaluate(`(()=>{window.renderAt(${f}/60);const c=document.querySelector(SHOWCASE.canvas);if(c.width!==720||c.height!==1280||SHOWCASE.cues.length!==0)throw Error('native geometry or silent cue changed');return c.toDataURL('image/jpeg',.95)})()`)).split(',')[1],'base64');
 if(r.operacao==='render')fs.mkdirSync('audio-viz-frames');
 for(let f=0;f<360;f++){const p=await capture(f);assert.ok(p.length>1000);hashes.push(sha(p));if(r.operacao==='render')fs.writeFileSync('audio-viz-frames/f'+String(f).padStart(4,'0')+'.jpg',p,{flag:'wx'});}
 assert.equal(new Set(hashes).size,360);for(const f of [...keys].reverse())assert.equal(sha(await capture(f)),hashes[f]);
 r.check_nativo_browser={samples:360,unique:360,native_seek_exact:8,physical,analysis_sha256:r.expected_analysis_sha256,source_frame_list_sha256:sha(hashes.join('\n')),config_sha256:r.config_sha256,source_sha256:r.sha256_fonte_adaptada,origin_sha256:r.origem_sha256_declarado,generator_sha256:r.generator_sha256,brief_sha256:r.sha256_brief_canonica,warmup_sha256:r.warmup_sha256,index_sha256:r.index_sha256,runtime_brief_sha256:r.runtime_brief_sha256,runtime_spectrum_sha256:r.runtime_spectrum_sha256};
 fs.writeFileSync(rp,JSON.stringify(r,null,2)+'\n');console.log('Audio Viz native FFT analysis geometry, exact source seek and data-only capture PASS');
}finally{await page.close();}
