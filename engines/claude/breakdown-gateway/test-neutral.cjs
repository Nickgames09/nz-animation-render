'use strict';const {test}=require('node:test'),assert=require('node:assert/strict'),{preset,motionAt,labelAt}=require('./timeline-neutral.cjs');
test('closed two distinct technical layer profiles',()=>{const a=preset({perfil:'axial'}),b=preset({perfil:'alternado'});assert.notDeepEqual(a.order,b.order);assert.notDeepEqual(a.aperture,b.aperture);for(const p of [null,{perfil:'bad'},{perfil:'axial',script:'x'}])assert.throws(()=>preset(p));});
for(const perfil of ['axial','alternado'])test(perfil+' 480 independent states, exact reverse and nonintersecting clearances',()=>{
 const c=preset({perfil}),a=Array.from({length:480},(_,f)=>motionAt(f/60,c));assert.equal(new Set(a.map(JSON.stringify)).size,480);for(let f=479;f>=0;f--){const q=a[f];assert.deepEqual(q,motionAt(f/60,c));assert(q.gaps.every(v=>v>=0));if(f)assert(q.gaps.every((v,i)=>v>=a[f-1].gaps[i]&&v-a[f-1].gaps[i]<.01));}assert(a[0].gaps.every(v=>v===0));assert(a.at(-1).gaps.every(v=>v>.70));assert(Math.abs(a.at(-1).rotationY-a[0].rotationY)>50);
});
test('all six technical labels monotonic and fully visible before end',()=>{for(let i=0;i<6;i++){const q=Array.from({length:480},(_,f)=>labelAt(f/60,i));assert.equal(q[0].leader,0);assert.equal(q.at(-1).leader,1);assert.equal(q.at(-1).text,1);for(let f=1;f<480;f++)assert(q[f].leader>=q[f-1].leader&&q[f].text>=q[f-1].text);}});
test('canonical compiler, exact native fragments, no old model, syntax and tamper',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'nz-breakdown-test-')),f=path.join(dir,'unit-breakdown-test.json');const canon=o=>o!==null&&typeof o==='object'?(Array.isArray(o)?'['+o.map(canon).join(',')+']':'{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+canon(o[k])).join(',')+'}'):JSON.stringify(o),h=b=>crypto.createHash('sha256').update(b).digest('hex');
 const p={fps:60,motor:'breakdown',parametros:{perfil:'axial'},tipo:'prova'},r={destino:'github-public-review',operacao:'render',origem_sha256:h(canon(p)),peca:p,pedido:{id:path.basename(f,'.json'),modo:'prova',motor:p.motor,peca:path.basename(f,'.json'),schema:1},schema:2};
 try{for(const n of ['prepare-neutral.cjs','timeline-neutral.cjs','leader-routing.cjs','scene-neutral.js','provenance.json','native-header.html','native-geometry.js','native-lighting.js','native-leader.js','native-camera-bounds.js','LICENSE','package.json','package-lock.json'])fs.copyFileSync(path.join(__dirname,n),path.join(dir,n));
 const run=(s,check=true)=>{fs.writeFileSync(f,s);return cp.spawnSync(process.execPath,[path.join(dir,'prepare-neutral.cjs'),f,...(check?['--check-only']:[])],{encoding:'utf8'});};
 const ok=run(canon(r));assert.equal(ok.status,0,ok.stderr);assert.equal(JSON.parse(ok.stdout).frames,480);assert.equal(run(canon(r),false).status,0);
 const html=fs.readFileSync(path.join(dir,'scene.html'),'utf8');assert(!/3,582|13\.9 Wh|3\.88 V|Li-ion|battery|const back = part|const inner = part|phone\.|PW \/ 2/.test(html));assert(html.includes('MÓDULO')&&html.includes('window.seek=renderAt')&&html.includes('<meta charset="utf-8">'));
 const js=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];fs.writeFileSync(path.join(dir,'check.mjs'),js);assert.equal(cp.spawnSync(process.execPath,['--check',path.join(dir,'check.mjs')]).status,0);
 for(const bad of [canon({...r,origem_sha256:'0'.repeat(64)}),canon({...r,script:'x'}),canon(r).replace('"schema":2','"schema":2,"schema":2')])assert.notEqual(run(bad).status,0);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('actual V1 leader collision and V2 continuous shared-corridor routing across both profiles',()=>{
 const {geometry}=require('./projection-audit.cjs'),{leaderRoute}=require('./leader-routing.cjs');
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),intersect=(a,b,c,d)=>cross(a,b,c)*cross(a,b,d)<-1e-7&&cross(c,d,a)*cross(c,d,b)<-1e-7;
 const actual=[[575.4061762740307,1088.488894158028],[561.4444692652012,1012.0389622670509],[582.0281940888113,805.777485227265],[567.8612861847004,1026.952523423366],[556.8820468922356,813.0655449873558],[577.1187219312056,692.4186281652893]];
 const v1=geometry(307/60,preset({perfil:'axial'}),.34).p;
 for(let i=0;i<6;i++)assert(Math.hypot(actual[i][0]-v1[i][0],actual[i][1]-v1[i][1])<.000002,'analytical diagnostic calibration');
 assert(intersect(actual[4],[595,585],actual[5],[612.1187219312056,420]));
 for(const perfil of ['axial','alternado']){
  const c=preset({perfil}),order=geometry(6.4,c,.08).p.map((v,i)=>[v[1],i]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  for(let f=240;f<480;f++){
   const {p}=geometry(f/60,c,.08),routes=[];
   for(let i=0;i<6;i++){if(i)assert(p[order[i]][1]-p[order[i-1]][1]>24);const a=p[order[i]];assert(a[0]<586);const progress=labelAt(f/60,i).leader;const path=leaderRoute(...a,420+165*i,progress);assert.deepEqual(path[0],a);if(progress===1)assert.deepEqual(path.at(-1),[700,420+165*i]);if(progress>.01)routes.push(path);}
   for(let i=0;i<routes.length;i++)for(let j=i+1;j<routes.length;j++)for(let a=1;a<routes[i].length;a++)for(let b=1;b<routes[j].length;b++)assert(!intersect(routes[i][a-1],routes[i][a],routes[j][b-1],routes[j][b]));
  }
 }
});
test('compiled native scene explicitly selects new safe physical anchor and common corridor',()=>{
 const s=require('node:fs').readFileSync(require('node:path').join(__dirname,'scene-neutral.js'),'utf8');
 assert(s.includes('-l*.08')&&s.includes('l*.08'));
 assert(s.includes('leaderRoute(ax,ay,ey,a)'));
});
