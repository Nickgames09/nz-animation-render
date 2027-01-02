'use strict';const assert=require('node:assert/strict'),{test}=require('node:test'),{preset,nativeState}=require('./plan-neutral.cjs');
test('closed two profiles',()=>{for(const p of ['longitudinal','transversal']) assert.equal(typeof preset({perfil:p}).axis,'string');for(const p of [{perfil:'other'},{perfil:'longitudinal',x:1},null]) assert.throws(()=>preset(p));});
for(const perfil of ['longitudinal','transversal'])test(perfil+' exact 540 native states and contact/volume continuity',()=>{
 const c=preset({perfil}),a=Array.from({length:540},(_,f)=>nativeState(f/60,c));assert.equal(new Set(a.map(JSON.stringify)).size,540);let pressed=0,approach=0,maxStep=0;
 for(let i=0;i<540;i++){const q=a[i];assert.equal(JSON.stringify(q),JSON.stringify(nativeState(i/60,c)));assert(q.s>=.57-1e-12&&q.s<=1&&q.gap>=0&&q.gap<=.72+1e-12);assert(Math.abs(q.rs*q.rs*q.s-1)<1e-12);assert(Math.abs(q.y-.81*q.s-1.1)<1e-12);assert(Math.abs(q.padY-.10-q.top-q.gap)<1e-12);assert(q.rs*.79<1.225);assert(Math.abs(q.x)+1.225<=(c.axis==='x'?2.8:1.3));assert(Math.abs(q.z)+1.225<=(c.axis==='z'?2.8:1.3));if(q.s<1-1e-8){pressed++;assert.equal(q.gap,0);}if(q.gap>0)approach++;
 if(i)maxStep=Math.max(maxStep,Math.hypot(q.x-a[i-1].x,q.z-a[i-1].z),Math.abs(q.padY-a[i-1].padY));}
 assert(pressed>180&&approach>100&&maxStep<.08);for(let f=539;f>=0;f--)assert.deepEqual(a[f],nativeState(f/60,c));
 assert(Math.max(...a.map(q=>q.rs))-Math.min(...a.map(q=>q.rs))>.3);assert(Math.max(...a.map(q=>q.x+q.z))-Math.min(...a.map(q=>q.x+q.z))>2.4);
});
test('compiler accepts canonical closed JSON and rejects extra fields/hash/duplicate keys',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'nz-clay-test-')),f=path.join(dir,'unit-claymation-proof-v2-20270102.json');
 const canon=o=>o!==null&&typeof o==='object'?(Array.isArray(o)?'['+o.map(canon).join(',')+']':'{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+canon(o[k])).join(',')+'}'):JSON.stringify(o);
 const h=s=>crypto.createHash('sha256').update(s).digest('hex'),p={fps:60,motor:'reel-skills-claymation',parametros:{perfil:'longitudinal'},tipo:'prova'},r={destino:'github-public-review',operacao:'render',origem_sha256:h(canon(p)),peca:p,pedido:{id:path.basename(f,'.json'),modo:'prova',motor:p.motor,peca:path.basename(f,'.json'),schema:1},schema:2};
 try{const run=s=>{fs.writeFileSync(f,s);return cp.spawnSync(process.execPath,[path.join(__dirname,'prepare-neutral.cjs'),f,'--check-only'],{encoding:'utf8'});};
 const ok=run(canon(r));assert.equal(ok.status,0,ok.stderr);assert.equal(JSON.parse(ok.stdout).frames,540);
 for(const bad of [canon({...r,origem_sha256:'0'.repeat(64)}),canon({...r,script:'x'}),canon(r).replace('"schema":2','"schema":2,"schema":2')])assert.notEqual(run(bad).status,0);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('actual historical clock initialization and beat seek on neutral briefing',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),s=fs.readFileSync(require('node:path').join(__dirname,'story-kit.js'),'utf8'),from=s.indexOf('  let at0 = 0;'),to=s.indexOf('  /** what the soundtrack',from);assert(from>=0&&to>from);const b={STORY:{duration:9,fps:60,beats:[0,3,6].map(t=>({t,seconds:3,line:'',words:[]}))},RS:{},clamp:x=>Math.min(1,Math.max(0,x))};
 vm.runInNewContext(s.slice(from,to),b);assert.deepEqual(b.STORY.beats.map(q=>q.t),[0,3,6]);assert.equal(b.RS.makeK(2,2.5).t,8.5);assert.equal(b.RS.makeK(0,0).active,-1);
});
