const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const T=require(path.resolve(process.argv[2])),runtime=fs.readFileSync(process.argv[3],'utf8'),helpers=fs.readFileSync(process.argv[4],'utf8'),{state}=require(path.resolve(process.argv[5])),{findProbes}=require(path.resolve(process.argv[6]));
const c={THREE:T,RS:{W:720,H:1280,TAU:Math.PI*2},window:{}};vm.createContext(c);vm.runInNewContext(runtime,c);c.R3=c.window.R3;
vm.runInNewContext('let T=THREE,M={},env=null;\n'+helpers+'\nglobalThis.makeOrb=orb;globalThis.makeRing=ring;globalThis.materials={gl,pearl,glass};',c);
const scene=new T.Scene(),q0=state('deriva-paralela',0),mats=c.materials;
const beads=q0.beads.map((p,i)=>c.makeOrb(scene,[mats.pearl('#fff3f8'),mats.gl('#38d6f5'),mats.gl('#7a5cff')][i],...p.c,p.r));
const ring=c.makeRing(scene,q0.ring.r,q0.ring.tube,mats.glass('#bff2ff',.38),...q0.ring.c);const objs=[...beads,ring];
assert.equal(beads[0].material.iridescence,1);assert.equal(beads[1].material.clearcoat,1);assert.equal(ring.material.transparent,true);assert.equal(ring.material.depthWrite,false);
for(const [i,p] of q0.beads.entries()){beads[i].geometry.computeBoundingBox();const v=beads[i].geometry.boundingBox.getSize(new T.Vector3());assert(Math.max(...v.toArray().map(x=>Math.abs(x-p.r*2)))<1e-6);}
assert.equal(ring.geometry.parameters.radius,q0.ring.r);assert.equal(ring.geometry.parameters.tube,q0.ring.tube);
let projection_checks=0,max_screen=0,opaque_ray_checks=0,groups=[0,0];const v=new T.Vector3(),rc=new T.Raycaster();
for(const key of ['deriva-paralela','deriva-obliqua']){const cam=new T.PerspectiveCamera(36,720/1280,.1,100),counts=[0,0];
 for(let i=0;i<540;i++){const q=state(key,i/60);cam.position.fromArray(q.camera);cam.lookAt(...q.target);cam.updateMatrixWorld(true);
  beads.forEach((m,j)=>m.position.fromArray(q.beads[j].c));ring.position.fromArray(q.ring.c);ring.rotation.set(...q.ring.rot);scene.updateMatrixWorld(true);
  for(const m of objs){m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){v.set(x,y,z).applyMatrix4(m.matrixWorld).project(cam);max_screen=Math.max(max_screen,Math.abs(v.x),Math.abs(v.y));assert(Math.abs(v.x)<.98&&Math.abs(v.y)<.98&&Math.abs(v.z)<1,'framing '+key+' '+i);projection_checks++;}}
  for(const p of findProbes(T,q,cam)){counts[p.front===1?0:1]++;rc.setFromCamera({x:(p.x+.5)/720*2-1,y:1-(p.y+.5)/1280*2},cam);const hits=rc.intersectObjects(beads,false);const ids=[...new Set(hits.map(h=>beads.indexOf(h.object)))];assert(ids[0]===p.front&&ids[1]===p.back,'native mesh ray depth');opaque_ray_checks++;}
 }
 assert(counts.every(v=>v>60),'each opaque pair has a measured overlap window');groups=groups.map((v,i)=>v+counts[i]);
}
assert(projection_checks===34560&&opaque_ray_checks>240&&groups.every(v=>v>120));
console.log(JSON.stringify({projection_checks,max_screen,opaque_ray_checks,groups,native_materials:4}));
