import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import {estimateNeutralTiming} from './estimated-timing.mjs';import {localHttpFailure} from './resource-diagnostics.mjs';import {patchPage,patchResponseLog} from './resource-patch.mjs';
import {patchRaw} from './patch-kit.mjs';
const from=p=>fs.readFileSync(new URL(p,import.meta.url)),base=fileURLToPath(new URL('.',import.meta.url));if(!process.env.NZ_TOON_SOURCE_ROOT)throw Error('Set NZ_TOON_SOURCE_ROOT to audited native kit');const kit=path.resolve(process.env.NZ_TOON_SOURCE_ROOT),native=p=>fs.readFileSync(path.join(kit,p)),hash=b=>createHash('sha256').update(b).digest('hex');
test('explicit estimated voice.json exactly equals the upstream no-voice fallback; no voice audio',async()=>{
 const script=JSON.parse(from('./fixture/voice/script.json')),runtime=native('engine/runtime.js').toString('utf8'),a=runtime.indexOf('if (!VOICE) {'),b=runtime.indexOf('const DURATION',a);assert.equal(hash(runtime),'112e49c84167104e3911971b89d912a8f173051218b7ea2bd83846ebd28ffe3b');assert(a>=0&&b>a);const ctx={VOICE:null,get:async p=>{assert.equal(p,'/piece/voice/script.json');return script}};
 const expected=await vm.runInNewContext('(async()=>{'+runtime.slice(a,b)+';return VOICE;})()',ctx);const actual=JSON.parse(from('./fixture/voice.json'));
 assert.deepEqual(actual,JSON.parse(JSON.stringify(expected)));assert.deepEqual(estimateNeutralTiming(script),actual);assert.equal(actual.estimated,true);assert(!fs.existsSync(path.join(base,'fixture/voice/voice.wav')));assert.equal(JSON.parse(from('./fixture/piece.json')).duration,2.4);
});
test('inert icon page patch only; exact source restored and tampered pin rejected',()=>{
 const raw=native('engine/page.html'),patched=patchPage(raw);assert.equal(patched.replace('<link rel="icon" href="data:,">',''),raw.toString('utf8'));assert.throws(()=>patchPage(Buffer.concat([raw,Buffer.from('\n')])),/pin mismatch/);
});
test('response log adds only local diagnostic listener/import; native page errors unchanged',()=>{
 const raw=native('tools/render.mjs'),lock=native('package-lock.json'),v2=patchRaw(raw,lock),out=patchResponseLog(Buffer.from(v2));
 const restored=out.replace("\nimport { localHttpFailure } from './nz-resource-diagnostics.mjs';",'').replace("\n  page.on('response', (r) => { const q=localHttpFailure(r.url(),r.status(),srv.port);if(q)console.log('  [local http failure]',q.status,q.path); });",'');assert.equal(restored,v2);assert(out.includes("page.on('pageerror'"));assert.throws(()=>patchResponseLog(Buffer.from(out)),/pin mismatch/);
});
test('HTTP diagnostics reveal only known local resource path + status and redact all other path/query data',()=>{
 assert.deepEqual(localHttpFailure('http://127.0.0.1:4321/piece/voice.json?secret=hide',404,4321),{status:404,path:'/piece/voice.json'});
 assert.deepEqual(localHttpFailure('http://127.0.0.1:4321/piece/private-name?token=x',404,4321),{status:404,path:'[redacted-local-path]'});
 assert.equal(localHttpFailure('https://external.example/private?secret=x',404,4321),null);assert.equal(localHttpFailure('http://127.0.0.1:1111/other',404,4321),null);assert.equal(localHttpFailure('http://127.0.0.1:4321/favicon.ico',200,4321),null)
});
test('exact native loopback server confirms missing original voice resource and root favicon route; repaired estimate is served',async()=>{
 assert.equal(hash(native('tools/server.mjs')),'59641d50c0eb722bd41d6c82da8b3d516b0d3bd90bf5cdeff49a9f27775bc946');const {serve}=await import(pathToFileURL(path.join(kit,'tools/server.mjs')).href),os=await import('node:os'),temp=fs.mkdtempSync(path.join(os.tmpdir(),'nz-local-resource-qa-'));
 const engine=path.join(temp,'engine');fs.mkdirSync(engine);fs.writeFileSync(path.join(engine,'page.html'),patchPage(native('engine/page.html')));
 const oldDir=path.join(temp,'old-fixture'),newDir=path.join(base,'fixture');fs.mkdirSync(path.join(oldDir,'voice'),{recursive:true});for(const f of ['piece.json','story.js','voice/script.json'])fs.copyFileSync(path.join(newDir,f),path.join(oldDir,f));
 let srv=await serve({'/engine/':engine,'/piece/':oldDir});
 try{const origin='http://127.0.0.1:'+srv.port;assert.equal((await fetch(origin+'/piece/voice.json')).status,404);assert.equal((await fetch(origin+'/piece/voice/script.json')).status,200);assert.equal((await fetch(origin+'/favicon.ico')).status,404)}finally{await srv.close()}
 srv=await serve({'/engine/':engine,'/piece/':newDir});
 try{const origin='http://127.0.0.1:'+srv.port;const response=await fetch(origin+'/piece/voice.json');assert.equal(response.status,200);assert.equal((await response.json()).estimated,true);const html=await (await fetch(origin+'/engine/page.html')).text();assert(html.includes('<link rel="icon" href="data:,">'));assert.equal((await fetch(origin+'/piece/voice/voice.wav')).status,404)}finally{await srv.close();fs.rmSync(temp,{recursive:true,force:true})}
});
