'use strict';const {test}=require('node:test'),assert=require('node:assert/strict'),{preset,nativeState}=require('./plan-neutral.cjs');
test('closed profiles',()=>{assert.equal(preset({perfil:'horizontal'}).axis,0);assert.equal(preset({perfil:'vertical'}).axis,Math.PI/2);for(const p of [null,{perfil:'other'},{perfil:'horizontal',x:1}])assert.throws(()=>preset(p));});
for(const perfil of ['horizontal','vertical'])test(perfil+' exact native 540 state, contact and reverse',()=>{const c=preset({perfil}),a=Array.from({length:540},(_,f)=>nativeState(f/60,c));assert.equal(new Set(a.map(JSON.stringify)).size,540);for(let f=539;f>=0;f--){const q=a[f];assert.deepEqual(q,nativeState(f/60,c));assert(Math.abs(Math.hypot(...q.p)-q.R)<1e-9);assert(Math.abs(Math.hypot(q.s[0]-q.p[0],q.s[1]-q.p[1])-q.L)<1e-9);assert.equal(q.s[1],0);assert(q.s[0]>=132-1e-9&&q.s[0]<=308+1e-9);if(f){assert(Math.hypot(q.p[0]-a[f-1].p[0],q.p[1]-a[f-1].p[1])<3);assert(Math.abs(q.s[0]-a[f-1].s[0])<4);}}});
test('compiler accepts canonical closed JSON and rejects extra fields/hash/duplicate keys',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'nz-clay-test-')),f=path.join(dir,'unit-retro-collage-proof-v4-20270102.json');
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
  for(let f=1;f<540;f++)assert(Math.abs(frames[f].feed-frames[f-1].feed-91/512)<1e-9);
  for(let f=30;f<540;f++)assert(Math.hypot(projected[f][0]-projected[f-30][0],projected[f][1]-projected[f-30][1])>58);
 }
});
test('native Canvas transform exact guide contact under Float32 affine matrix representation',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),source=fs.readFileSync(require('node:path').join(__dirname,'scene-neutral.js'),'utf8');
 // Execute the actual native transform and contact expressions, not a rewritten state approximation.
 const select=(a,b)=>{const i=source.indexOf(a);assert(i>=0);const j=source.indexOf(b,i);assert(j>i);return source.slice(i,j);};
 const code=select('g.save();g.translate(...q.origin);g.rotate(q.axis);const fixedM=g.getTransform();','\n')+'\n'+
   select('g.translate(0,q.feed);','g.fillStyle')+'\nconst M=g.getTransform();\n'+
   select('const anchor=(x,y)=>',',p=anchor(...q.p)')+';\nconst o=anchor(0,0);\n'+
   select('const fixed=(x,y)=>','\n st=')+'\nglobalThis.result={bedContacts,bedTravel};';
 // Native Canvas matrices may be stored as Float32 before DOMPoint performs double arithmetic.
 class M {constructor(){this.v=new Float32Array([1,0,0,1,0,0]);}save(){}translate(x,y){const [a,b,c,d,e,f]=this.v;this.v[4]=e+a*x+c*y;this.v[5]=f+b*x+d*y;}rotate(t){const [a,b,c,d]=this.v,u=Math.cos(t),v=Math.sin(t);this.v[0]=a*u+c*v;this.v[1]=b*u+d*v;this.v[2]=c*u-a*v;this.v[3]=d*u-b*v;}getTransform(){const [a,b,c,d,e,f]=this.v;return{transformPoint:p=>({x:a*p.x+c*p.y+e,y:b*p.x+d*p.y+f})};}}
 class DOMPoint {constructor(x,y){this.x=x;this.y=y;}}
 for(const perfil of ['horizontal','vertical']){const c=preset({perfil});for(let f=0;f<540;f++){const q=nativeState(f/60,c),sandbox={q,g:new M(),DOMPoint,dist:(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])};vm.runInNewContext(code,sandbox);assert(sandbox.result.bedContacts.every(x=>Math.abs(x)<1e-8),perfil+' frame '+f+' contact '+sandbox.result.bedContacts);assert(Math.abs(sandbox.result.bedTravel-Math.abs(q.feed))<1e-8);}}
});
test('actual generated HTML declares UTF-8 before external source and binds title bytes',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),d=fs.mkdtempSync(path.join(os.tmpdir(),'nz-retro-utf8-'));
 const canonical=o=>o!==null&&typeof o==='object'?(Array.isArray(o)?'['+o.map(canonical).join(',')+']':'{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+canonical(o[k])).join(',')+'}'):JSON.stringify(o);
 const h=b=>crypto.createHash('sha256').update(b).digest('hex');
 try{
  for(const n of ['prepare-neutral.cjs','plan-neutral.cjs','provenance.json','retro-native.js','story-kit.js','chrome.mjs','LICENSE','scene-neutral.js'])fs.copyFileSync(path.join(__dirname,n),path.join(d,n));
  const id='unit-retro-charset-test',file=path.join(d,id+'.json'),peca={motor:'reel-skills-retro-collage',fps:60,tipo:'prova',parametros:{perfil:'horizontal'}};
  fs.writeFileSync(file,canonical({schema:2,destino:'github-public-review',operacao:'render',peca,pedido:{schema:1,id,motor:peca.motor,peca:id,modo:'prova'},origem_sha256:h(canonical(peca))}));
  cp.execFileSync(process.execPath,[path.join(d,'prepare-neutral.cjs'),file]);
  const decoder=new TextDecoder('utf-8',{fatal:true}),htmlRaw=fs.readFileSync(path.join(d,'index.html')),sourceRaw=fs.readFileSync(path.join(d,'render-scene.js')),html=decoder.decode(htmlRaw),source=decoder.decode(sourceRaw),r=JSON.parse(fs.readFileSync(path.join(d,'out','receipt.json'),'utf8'));
  const meta=html.indexOf('<meta charset="utf-8">'),script=html.indexOf('<script src="render-scene.js">');
  assert(meta>=0&&script>meta&&meta<1024,'external local HTML must declare UTF-8 before source');
  const intended='PRANCHA T\u00c9CNICA';assert(source.includes(intended));assert(sourceRaw.includes(Buffer.from(intended,'utf8')));assert(!source.includes('PRANCHA T\u00c3\u2030CNICA'));
  assert.equal(r.source_sha256,h(sourceRaw));assert.equal(r.html_sha256,h(htmlRaw));
 }finally{fs.rmSync(d,{recursive:true,force:true});}
});
