import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import cp from 'node:child_process';import {createHash} from 'node:crypto';import {preset,stateAt,FPS,FRAMES,WIDTH,HEIGHT,DEPTH,BASE_TOP,BASE_W,BASE_D} from './src/timeline.mjs';
test('closed two real mechanical profiles canonical alias excluded',()=>{assert.notDeepEqual(preset({perfil:'compasso'}),preset({perfil:'alternado'}));for(const p of [null,{perfil:'wrong'},{perfil:'compasso',script:'x'}])assert.throws(()=>preset(p));});
for(const perfil of ['compasso','alternado'])test(perfil+' 540 native independent states, exact reverse, support/no overlap',()=>{const c=preset({perfil}),a=Array.from({length:540},(_,f)=>stateAt(f/FPS,c));assert.equal(new Set(a.map(JSON.stringify)).size,540);for(let f=539;f>=0;f--){const q=a[f];assert.deepEqual(q,stateAt(f/FPS,c));assert(q.centers.every(p=>Math.abs(p[1]-HEIGHT/2-BASE_TOP)<1e-9&&Math.abs(p[0])+WIDTH/2<=BASE_W/2&&Math.abs(p[2])+DEPTH/2<=BASE_D/2));assert(q.centers[1][0]-q.centers[0][0]-WIDTH>.20);if(f)assert(q.centers.every((v,i)=>Math.hypot(...v.map((x,k)=>x-a[f-1].centers[i][k]))<.05));}});
test('exact original technical source and no audio preview, compiled hash, closed tamper',()=>{
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'nz-zach-test-')),f=path.join(d,'unit-zach-test.json'),h=b=>createHash('sha256').update(b).digest('hex'),canon=o=>o!==null&&typeof o==='object'?(Array.isArray(o)?'['+o.map(canon).join(',')+']':'{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+canon(o[k])).join(',')+'}'):JSON.stringify(o);
 const p={fps:60,motor:'zach-d-films',parametros:{perfil:'compasso'},tipo:'prova'},r={destino:'github-public-review',operacao:'render',origem_sha256:h(canon(p)),peca:p,pedido:{id:path.basename(f,'.json'),modo:'prova',motor:p.motor,peca:path.basename(f,'.json'),schema:1},schema:2};
 try{fs.mkdirSync(path.join(d,'src'));for(const n of ['prepare-neutral.cjs','provenance.json','index.html','LICENSE','package.json','package-lock.json','src/native-main.js','src/anim.js','src/shots.js','src/timeline.mjs','src/raw-adapter.js'])fs.copyFileSync(n,path.join(d,n));
 const run=(s,check=true)=>{fs.writeFileSync(f,s);return cp.spawnSync(process.execPath,[path.join(d,'prepare-neutral.cjs'),f,...(check?['--check-only']:[])],{encoding:'utf8'});};
 const ok=run(canon(r));assert.equal(ok.status,0,ok.stderr);assert.equal(JSON.parse(ok.stdout).frames,FRAMES);assert.equal(run(canon(r),false).status,0);const main=fs.readFileSync(path.join(d,'src/main.js'),'utf8');assert(!/new Audio|audio\.m4a|requestAnimationFrame\(loop\)/.test(main));assert(main.includes('EffectComposer')&&main.includes('capturePhysical')&&main.includes('renderer.render(renderPass.scene,renderPass.camera)'));
 for(const bad of [canon({...r,origem_sha256:'0'.repeat(64)}),canon({...r,script:'x'}),canon({...r,peca:{...p,motor:'zach-3d-films'}}),canon(r).replace('"schema":2','"schema":2,"schema":2')])assert.notEqual(run(bad).status,0);
 }finally{fs.rmSync(d,{recursive:true,force:true});}
});

test('physical jaws sustain aggregate half-second travel across all turnarounds',()=>{
 for(const perfil of ['compasso','alternado']){
  const c=preset({perfil}),rows=Array.from({length:FRAMES},(_,f)=>stateAt(f/FPS,c).centers);
  const travels=Array.from({length:FRAMES-30},(_,f)=>rows.slice(f+1,f+31).reduce((sum,r,k)=>sum+r.reduce((s,p,i)=>s+Math.hypot(...p.map((v,j)=>v-rows[f+k][i][j])),0),0));
  const floor=Math.min(...travels);
  assert(floor>=.70,perfil+' aggregate physical travel floor '+floor+' at '+travels.indexOf(floor));
 }
});
