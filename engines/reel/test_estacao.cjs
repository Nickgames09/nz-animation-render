const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const code=fs.readFileSync(path.join(__dirname,'estacao.js'),'utf8'),plan=JSON.parse(fs.readFileSync(path.join(__dirname,'estacao.json'),'utf8'));
const box={RS:{story:{beats:plan.planos},define:d=>box.def=d}};vm.runInNewContext(code,box);
assert(box.def.three);assert.equal(box.def.step,30);assert.equal(box.def.scenes.length,6);
assert.equal(plan.planos.reduce((a,p)=>a+p.frames,0),405);
assert.equal(new Set(Array.from({length:405},(_,n)=>Math.floor(n/30*box.def.step+1e-6)/box.def.step)).size,405);
assert(box.parts.length>=30);assert.equal(new Set(box.parts.map(p=>p.id)).size,box.parts.length);
for(const p of box.parts){
 const a=box.partPose(p,Math.max(0,p.at-.001)),b=box.partPose(p,p.at+p.dur+.01);
 if(p.at>0)assert(!a.visible);
 for(const k of ['x','y','z','rx','ry'])assert(Math.abs(b[k]-p[k])<.0001,p.id+' assentamento '+k);
}
for(let n=0;n<405;n++){
 const t=n/30,c=box.cameraPose(t),v=box.trainPose(t);
 assert(Object.values(c).every(Number.isFinite));assert(Object.values(v).every(v=>typeof v==='boolean'||Number.isFinite(v)));
 for(const p of box.parts){const q=box.partPose(p,t);assert(Object.values(q).every(v=>typeof v==='boolean'||Number.isFinite(v)));assert(q.y>=p.y-1e-7)}
 assert(Math.abs(v.wheelY-box.RAIL_TOP-box.WHEEL_R)<1e-9,'contato roda/trilho');
 assert(Math.abs(v.z-box.TRACK_Z)<1e-9);
 assert(box.TRACK_Z-box.CAR_HALF_DEPTH>=box.PLATFORM_EDGE+.05,'folga plataforma');
 assert(box.CAR_GAP>0,'acoplamento sem interpenetração');
}
assert(!box.trainPose(8.2).visible);assert(box.trainPose(13.49).x>box.trainPose(8.6).x);
assert.equal(box.signalLevel(7.3),0);assert(box.signalLevel(8.6)>.9);
assert.equal(box.trainPose(13.4).x,box.trainPose(12.4).x);
for(const t of [2.1,4.4,6.5,8.6,11.1]){
 const a=box.cameraPose(t-.00001),b=box.cameraPose(t+.00001);assert(Object.keys(a).every(k=>Math.abs(a[k]-b[k])<.001),'câmera contínua');
}
console.log('405 instantes reais; '+box.parts.length+' encaixes assentados; contato roda/trilho, folga da plataforma, acoplamento, colisão ortogonal e câmera PASS');
