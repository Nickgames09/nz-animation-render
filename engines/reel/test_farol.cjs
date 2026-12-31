const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'farol.js'),'utf8');
const plan=JSON.parse(fs.readFileSync(path.join(__dirname,'farol.json'),'utf8'));
const box={RS:{story:{beats:plan.planos},define:d=>box.dir=d}};
vm.runInNewContext(source,box);
assert.equal(box.dir.three,true);assert.equal(box.dir.step,30);assert.equal(box.dir.scenes.length,6);
assert.deepEqual(plan.planos.map(p=>p.frames),[54,54,54,54,54,66]);
assert.equal(plan.planos.reduce((a,p)=>a+p.frames,0),336);
const ids=box.parts.map(p=>p.id);assert.equal(new Set(ids).size,ids.length);assert(ids.length>=20);
const instants=Array.from({length:336},(_,n)=>Math.floor(n/30*box.dir.step+1e-6)/box.dir.step);assert.equal(new Set(instants).size,336);
for(const p of box.parts){
  assert(p.at>=0&&p.at+p.dur<7.2);
  assert(p.w>0&&p.d>0&&p.h>0);
  const before=box.partPose(p,Math.max(0,p.at-.01));if(p.at>0)assert.equal(before.visible,false);
  const after=box.partPose(p,p.at+p.dur+.3);assert(after.visible);assert(Math.abs(after.x-p.x)<1e-8&&Math.abs(after.y-p.y)<1e-8&&Math.abs(after.z-p.z)<1e-8&&Math.abs(after.ry-(p.ry||0))<1e-8);
}
let worst=0;
for(let n=0;n<336;n++){
  const t=n/30,c=box.cameraPose(t),boat=box.boatPose(t);
  assert(Object.values(c).every(Number.isFinite));assert(Object.values(boat).every(v=>typeof v==='boolean'||Number.isFinite(v)));
  assert(c.dist>=10&&c.dist<=21);assert(c.fov>=32&&c.fov<=42);
  for(const p of box.parts){const q=box.partPose(p,t);assert(Object.values(q).every(v=>typeof v==='boolean'||Number.isFinite(v)));if(q.visible){assert(q.y>=p.y-1e-7);worst=Math.max(worst,q.y-p.y)}}
}
assert(worst>1.5);
assert.equal(box.boatPose(0).visible,false);assert(box.boatPose(11.19).visible);assert(box.boatPose(11.19).x<box.boatPose(9.1).x);
assert(box.beaconLevel(7.1)===0);assert(box.beaconLevel(9)>0.9);
for(const t of [1.8,3.6,5.4,7.2,9]){
  const a=box.cameraPose(t-1e-5),b=box.cameraPose(t+1e-5);assert(Object.keys(a).every(k=>Math.abs(a[k]-b[k])<.001),'camera continuous');
}
console.log('336 instantes reais; '+ids.length+' encaixes com assentamento; 5 fronteiras de câmera contínua; luz e barco verificadas');
