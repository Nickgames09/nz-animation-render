const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path'),crypto=require('crypto');
const p=path.resolve(process.argv[2]);assert.equal(crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),'170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa');const T=require(p),c={THREE:T,RS:{TAU:2*Math.PI}};c.window=c;vm.createContext(c);
const here=__dirname;vm.runInContext(fs.readFileSync(path.join(here,'r3-helpers.js'),'utf8'),c);
if(fs.existsSync(path.join(here,'candidate.js')))vm.runInContext(fs.readFileSync(path.join(here,'candidate.js'),'utf8').replace('// TOON_HELPERS_INSERT',fs.readFileSync(path.join(here,'toon-helpers.js'),'utf8')),c);
assert.ok(c.NZ_ARM,'closed calibration API');
for(const profile of ['bloco','cilindro']){const cfg={version:1,profile,fps:60,duration:9},p=c.NZ_ARM.compile(cfg),g=c.NZ_ARM.build(p,true),q=c.NZ_ARM.check(p,g);assert.equal(q.frames,540);assert.equal(q.reverse,540);assert.equal(q.occluded,0);assert.equal(q.celBands,4);assert.equal(q.outline,true);assert.ok(q.gripFrames>300&&q.supportFrames>180);assert.ok(q.maxLinkError<1e-6&&q.maxGripError<1e-6&&q.maxSupportError<1e-6&&q.maxGroundError<1e-6);console.log(JSON.stringify(q))}
for(const x of [null,{}, {version:1,profile:'bloco',fps:30,duration:9},{version:1,profile:'unknown',fps:60,duration:9},{version:1,profile:'bloco',fps:60,duration:9,code:'no'}])assert.throws(()=>c.NZ_ARM.compile(x))
// Regression of real V2 converted FULL freeze f328..368: actual projected mesh points, no camera movement.
for(const profile of ['bloco','cilindro']){
 const p=c.NZ_ARM.compile({version:1,profile,fps:60,duration:9}),g=c.NZ_ARM.build(p,true),names=['j1','j2','beam','jawL','jawR','link1','link2','piece'],rows={};
 const project=x=>{const q=x.clone().project(g.camera);return [(q.x+1)*360,(1-q.y)*640]};
 for(let f=320;f<=400;f++){const pose=c.NZ_ARM.apply(p,g,f);rows[f]={pose,centers:Object.fromEntries(names.map(n=>[n,project(g[n].getWorldPosition(new T.Vector3()))])),vertices:Object.fromEntries(names.map(n=>{const m=g[n],p=m.geometry.attributes.position;return[n,Array.from({length:p.count},(_,j)=>project(m.localToWorld(new T.Vector3(p.getX(j),p.getY(j),p.getZ(j)))))]}))};}
 const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),cent=(a,b)=>Object.fromEntries(names.map(n=>[n,d(rows[a].centers[n],rows[b].centers[n])])),vertices=(a,b)=>Object.fromEntries(names.map(n=>[n,rows[a].vertices[n].reduce((s,q,i)=>s+d(q,rows[b].vertices[n][i]),0)/rows[a].vertices[n].length]));
 const metrics={profile,range:[328,368],centers:cent(328,368),postSupportCenters:cent(338,368),meanVertexDisplacement:vertices(338,368)};
 console.log('release-projection',JSON.stringify(metrics));
 assert.ok(metrics.postSupportCenters.j2>=55,'wrist must visibly rise after deposit during measured freeze');
 assert.ok(metrics.postSupportCenters.beam>=55&&metrics.postSupportCenters.link2>=25,'whole mechanical chain must move');
 assert.ok(Math.min(metrics.postSupportCenters.jawL,metrics.postSupportCenters.jawR)>=55,'both jaw centers must move after support');
 assert.ok(metrics.meanVertexDisplacement.link2>=25&&metrics.meanVertexDisplacement.beam>=55,'actual vertices must move not a declared target');
 assert.ok(metrics.postSupportCenters.piece<=1e-6,'deposited sample must stay planted');
 for(let f=337;f<=400;f++){assert.deepEqual(rows[f].pose.cam,rows[337].pose.cam);assert.deepEqual(rows[f].pose.look,rows[337].pose.look);}
}
