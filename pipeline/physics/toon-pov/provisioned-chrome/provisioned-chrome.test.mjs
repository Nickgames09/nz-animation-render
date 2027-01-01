import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {probeFixedStandardChrome} from './provisioned-chrome.mjs';import {patchRaw} from './patch-kit.mjs';
const direct='/opt/google/chrome/chrome',ok={realpath:p=>{if(p!==direct)throw Error('missing');return p},stat:()=>({isFile:()=>true,uid:0,mode:0o100755}),executable:()=>true,elf:()=>true,version:()=>({status:0,stdout:'Google Chrome 143.0.7499.1\n'})};
test('valid fixed standard binary is selected; no arbitrary argument path',()=>assert.deepEqual(probeFixedStandardChrome(ok,'linux'),{executablePath:direct,version:'Google Chrome 143.0.7499.1'}));
for(const [name,override] of [['missing',{realpath:()=>{throw Error('missing')}}],['symlink escape',{realpath:()=>'/tmp/evil'}],['nonroot',{stat:()=>({isFile:()=>true,uid:1000,mode:0o100755})}],['writable',{stat:()=>({isFile:()=>true,uid:0,mode:0o100777})}],['wrapper',{elf:()=>false}],['not executable',{executable:()=>false}],['failed probe',{version:()=>({status:127,stdout:''})}],['unexpected binary',{version:()=>({status:0,stdout:'not chrome'})}]])test(name+' fails closed',()=>assert.throws(()=>probeFixedStandardChrome({...ok,...override},'linux'),/No allowed provisioned/));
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
