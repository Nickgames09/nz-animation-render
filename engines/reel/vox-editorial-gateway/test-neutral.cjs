'use strict';const {test}=require('node:test'),assert=require('node:assert/strict'),{preset,nativeState}=require('./plan-neutral.cjs');
test('closed profiles',()=>{assert.equal(preset({perfil:'simples'}).count,1);assert.equal(preset({perfil:'duplo'}).count,2);for(const p of [null,{perfil:'none'},{perfil:'simples',x:1}])assert.throws(()=>preset(p));});
for(const perfil of ['simples','duplo'])test(perfil+' native route contact 540 states and exact reverse',()=>{const c=preset({perfil}),a=Array.from({length:540},(_,f)=>nativeState(f/60,c));assert.equal(new Set(a.map(JSON.stringify)).size,540);for(let f=539;f>=0;f--){const q=a[f];assert.deepEqual(q,nativeState(f/60,c));for(const p of q.items){assert(Math.abs(Math.hypot(p.x-q.cx,p.y-q.cy)-q.R)<1e-9);assert(p.x-q.r>14&&p.x+q.r<706&&p.y-q.r>50&&p.y+q.r<1230);}if(q.items.length===2)assert(Math.hypot(q.items[0].x-q.items[1].x,q.items[0].y-q.items[1].y)>2*q.r);if(f)assert(Math.hypot(q.items[0].x-a[f-1].items[0].x,q.items[0].y-a[f-1].items[0].y)<5);}});
test('compiler accepts canonical closed JSON and rejects extra fields/hash/duplicate keys',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'nz-clay-test-')),f=path.join(dir,'unit-vox-editorial-proof-v2-20270102.json');
 const canon=o=>o!==null&&typeof o==='object'?(Array.isArray(o)?'['+o.map(canon).join(',')+']':'{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+canon(o[k])).join(',')+'}'):JSON.stringify(o);
 const h=s=>crypto.createHash('sha256').update(s).digest('hex'),p={fps:60,motor:'reel-skills-vox-editorial',parametros:{perfil:'simples'},tipo:'prova'},r={destino:'github-public-review',operacao:'render',origem_sha256:h(canon(p)),peca:p,pedido:{id:path.basename(f,'.json'),modo:'prova',motor:p.motor,peca:path.basename(f,'.json'),schema:1},schema:2};
 try{const run=s=>{fs.writeFileSync(f,s);return cp.spawnSync(process.execPath,[path.join(__dirname,'prepare-neutral.cjs'),f,'--check-only'],{encoding:'utf8'});};
 const ok=run(canon(r));assert.equal(ok.status,0,ok.stderr);assert.equal(JSON.parse(ok.stdout).frames,540);
 for(const bad of [canon({...r,origem_sha256:'0'.repeat(64)}),canon({...r,script:'x'}),canon(r).replace('"schema":2','"schema":2,"schema":2')])assert.notEqual(run(bad).status,0);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('actual historical clock initialization and beat seek on neutral briefing',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),s=fs.readFileSync(require('node:path').join(__dirname,'story-kit.js'),'utf8'),from=s.indexOf('  let at0 = 0;'),to=s.indexOf('  /** what the soundtrack',from);assert(from>=0&&to>from);const b={STORY:{duration:9,fps:60,beats:[{seconds:9,line:'',words:[]}]},RS:{},clamp:x=>Math.min(1,Math.max(0,x))};
 vm.runInNewContext(s.slice(from,to),b);assert.deepEqual(b.STORY.beats.map(q=>q.t),[0]);assert.equal(b.RS.makeK(0,8.5).t,8.5);assert.equal(b.RS.makeK(0,0).active,-1);
});
