'use strict';const {test}=require('node:test'),assert=require('node:assert/strict'),{preset,nativeState}=require('./plan-neutral.cjs');
test('closed profiles',()=>{assert.equal(preset({perfil:'horizontal'}).axis,0);assert.equal(preset({perfil:'vertical'}).axis,Math.PI/2);for(const p of [null,{perfil:'other'},{perfil:'horizontal',x:1}])assert.throws(()=>preset(p));});
for(const perfil of ['horizontal','vertical'])test(perfil+' exact native 540 state, contact and reverse',()=>{const c=preset({perfil}),a=Array.from({length:540},(_,f)=>nativeState(f/60,c));assert.equal(new Set(a.map(JSON.stringify)).size,540);for(let f=539;f>=0;f--){const q=a[f];assert.deepEqual(q,nativeState(f/60,c));assert(Math.abs(Math.hypot(...q.p)-q.R)<1e-9);assert(Math.abs(Math.hypot(q.s[0]-q.p[0],q.s[1]-q.p[1])-q.L)<1e-9);assert.equal(q.s[1],0);assert(q.s[0]>=132-1e-9&&q.s[0]<=308+1e-9);if(f){assert(Math.hypot(q.p[0]-a[f-1].p[0],q.p[1]-a[f-1].p[1])<3);assert(Math.abs(q.s[0]-a[f-1].s[0])<4);}}});
test('compiler accepts canonical closed JSON and rejects extra fields/hash/duplicate keys',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'nz-clay-test-')),f=path.join(dir,'unit-retro-collage-proof-v2-20270102.json');
 const canon=o=>o!==null&&typeof o==='object'?(Array.isArray(o)?'['+o.map(canon).join(',')+']':'{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+canon(o[k])).join(',')+'}'):JSON.stringify(o);
 const h=s=>crypto.createHash('sha256').update(s).digest('hex'),p={fps:60,motor:'reel-skills-retro-collage',parametros:{perfil:'horizontal'},tipo:'prova'},r={destino:'github-public-review',operacao:'render',origem_sha256:h(canon(p)),peca:p,pedido:{id:path.basename(f,'.json'),modo:'prova',motor:p.motor,peca:path.basename(f,'.json'),schema:1},schema:2};
 try{const run=s=>{fs.writeFileSync(f,s);return cp.spawnSync(process.execPath,[path.join(__dirname,'prepare-neutral.cjs'),f,'--check-only'],{encoding:'utf8'});};
 const ok=run(canon(r));assert.equal(ok.status,0,ok.stderr);assert.equal(JSON.parse(ok.stdout).frames,540);
 for(const bad of [canon({...r,origem_sha256:'0'.repeat(64)}),canon({...r,script:'x'}),canon(r).replace('"schema":2','"schema":2,"schema":2')])assert.notEqual(run(bad).status,0);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('actual historical clock initialization and beat seek on neutral briefing',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),s=fs.readFileSync(require('node:path').join(__dirname,'story-kit.js'),'utf8'),from=s.indexOf('  let at0 = 0;'),to=s.indexOf('  /** what the soundtrack',from);assert(from>=0&&to>from);const b={STORY:{duration:9,fps:60,beats:[{seconds:9,line:'',words:[]}]},RS:{},clamp:x=>Math.min(1,Math.max(0,x))};
 vm.runInNewContext(s.slice(from,to),b);assert.deepEqual(b.STORY.beats.map(q=>q.t),[0]);assert.equal(b.RS.makeK(0,8.5).t,8.5);assert.equal(b.RS.makeK(0,0).active,-1);
});
test('nonrepeating physical feed on projected one-pixel geometry, both axes',()=>{
 for(const perfil of ['horizontal','vertical']){
  const c=preset({perfil}),frames=Array.from({length:540},(_,f)=>nativeState(f/60,c)),period=Math.round(c.period*60);
  assert(frames.every(q=>Number.isFinite(q.feed)&&q.feed>=-48&&q.feed<=48));
  const trans=(q,x,y)=>[q.origin[0]+x*Math.cos(q.axis)-(y+q.feed)*Math.sin(q.axis),q.origin[1]+x*Math.sin(q.axis)+(y+q.feed)*Math.cos(q.axis)];
  const projected=frames.map(q=>[trans(q,...q.p),trans(q,...q.s),trans(q,-110,-150),trans(q,400,150)].flat());
  assert.equal(new Set(projected.map(p=>p.map(Math.round).join(','))).size,540);
  for(let f=period;f<540;f++)assert(Math.hypot(projected[f][0]-projected[f-period][0],projected[f][1]-projected[f-period][1])>=38-1e-8);
  for(let f=1;f<540;f++)assert(Math.abs(frames[f].feed-frames[f-1].feed-96/540)<1e-9);
  for(let f=30;f<540;f++)assert(Math.hypot(projected[f][0]-projected[f-30][0],projected[f][1]-projected[f-30][1])>58);
 }
});
