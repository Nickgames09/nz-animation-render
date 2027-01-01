import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {probeFixedStandardChrome} from './provisioned-chrome.mjs';import {patchRaw} from './patch-kit.mjs';
const direct='/usr/local/share/chromium/chrome-linux/chrome',sha='87c0f8fc4446775e03d1156b2ae18817887684509a18f2d71b018fb0c4d938ee';
const parents=new Set(['/usr/local/share/chromium/chrome-linux','/usr/local/share/chromium','/usr/local/share','/usr/local','/usr','/']);
const ok={realpath:p=>{if(p!==direct&&!parents.has(p))throw Error('missing');return p},stat:p=>({isFile:()=>p===direct,isDirectory:()=>parents.has(p),uid:0,gid:0,mode:p===direct?0o100755:0o40755}),executable:()=>true,elf:()=>true,hash:()=>sha,version:()=>({status:0,stdout:'Chromium 158.0.8127.0\n'})};
test('valid fixed documented direct binary + root owned canonical parents + exact digest',()=>assert.deepEqual(probeFixedStandardChrome(ok,'linux'),{executablePath:direct,version:'Chromium 158.0.8127.0',sha256:sha,parentChain:'canonical root:root nonwritable'}));
for(const [name,override] of [
 ['missing',{realpath:()=>{throw Error('missing')}}],
 ['symlink escape',{realpath:()=>'/tmp/evil'}],
 ['nonroot',{stat:p=>({...ok.stat(p),uid:1000})}],
 ['writable payload',{stat:p=>({...ok.stat(p),mode:0o100777})}],
 ['root-owned writable parent',{stat:p=>({...ok.stat(p),mode:p==='/usr/local/share/chromium'?0o40777:ok.stat(p).mode})}],
 ['noncanonical parent',{realpath:p=>p==='/usr/local/share'?'/tmp/escape':ok.realpath(p)}],
 ['nonroot parent group',{stat:p=>({...ok.stat(p),gid:p==='/usr/local'?1000:0})}],
 ['wrapper',{elf:()=>false}],
 ['not executable',{executable:()=>false}],
 ['hash mismatch',{hash:()=> '0'.repeat(64)}],
 ['failed probe',{version:()=>({status:127,stdout:''})}],
 ['unexpected binary',{version:()=>({status:0,stdout:'not chrome'})}],
 ['different image browser version',{version:()=>({status:0,stdout:'Chromium 159.0.1.2'})}]
])test(name+' fails closed',()=>assert.throws(()=>probeFixedStandardChrome({...ok,...override},'linux'),/No allowed provisioned/));
test('non-linux rejected',()=>assert.throws(()=>probeFixedStandardChrome(ok,'win32'),/standard Linux/));
if(!process.env.NZ_TOON_SOURCE_ROOT)throw Error('Set NZ_TOON_SOURCE_ROOT to the existing audited kit checkout');
const root=path.resolve(process.env.NZ_TOON_SOURCE_ROOT),raw=fs.readFileSync(path.join(root,'tools/render.mjs')),lock=fs.readFileSync(path.join(root,'package-lock.json'));
test('only audited launch/import changes and original check unchanged',()=>{
 const s=patchRaw(raw,lock),back=s.replace("\nimport { resolveProvisionedChrome } from './nz-provisioned-chrome.mjs';",'').replace('  const executablePath = resolveProvisionedChrome();\n','').replace('chromium.launch({ executablePath, args:','chromium.launch({ args:');
 assert.equal(back,raw.toString('utf8'));assert.throws(()=>patchRaw(Buffer.concat([raw,Buffer.from('\n')]),lock),/wrong audited/);assert.throws(()=>patchRaw(raw,Buffer.from('{}')),/wrong audited/);
});
test('neutral native fixture registers one real API scene; no audio or external URLs',async()=>{
 const vm=await import('node:vm'),p=JSON.parse(fs.readFileSync(new URL('./fixture/piece.json',import.meta.url))),sc=JSON.parse(fs.readFileSync(new URL('./fixture/voice/script.json',import.meta.url))),raw=fs.readFileSync(new URL('./fixture/story.js',import.meta.url),'utf8');
 assert.equal(sc.lines.length,1);assert.equal(p.duration,2.4);assert.equal(p.fps,30);assert.equal(p.captions,false);assert(!/https?:|renderAudioWav|AudioContext|fetch\(/.test(raw));
 const scenes={};vm.runInNewContext(raw,{window:{TOON:{scenes}}});assert.deepEqual(Object.keys(scenes),[sc.lines[0].id]);const calls=[],actor={look:(...args)=>calls.push(['look',...args])},S={look:(...x)=>calls.push(['look_scene',...x]),draw:()=>calls.push(['draw']),char:()=>actor,subject:x=>assert.equal(x,actor),view:x=>{assert.equal(x[0],actor);return {}},cam:{set:()=>calls.push(['camera'])}};scenes.fixture(S);assert.equal(calls.filter(x=>x[0]==='look').length,2);assert.equal(calls.at(-1)[0],'camera');
});
test('actual local missing/mismatched dependency cannot be accepted as a pinned kit',async()=>{
 const {verifyLockedDependencies}=await import('./patch-kit.mjs');assert.throws(()=>verifyLockedDependencies(new URL('./source',import.meta.url).pathname));
});
