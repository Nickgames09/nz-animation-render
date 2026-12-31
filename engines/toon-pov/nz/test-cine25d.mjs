import assert from 'node:assert/strict';
import {cineCamera,cineOrb,smoother,cine25dProfile,cineTravel} from './cine25d.mjs';
assert.equal(cine25dProfile,'prova-25d-luz');
assert.equal(smoother(-1),0);assert.equal(smoother(2),1);
assert(smoother(.01)<.00002 && 1-smoother(.99)<.00002);
for(let phase=0;phase<6;phase++){
 let prev=cineCamera(phase,0,2);
 for(let f=1;f<=60;f++){
  const now=cineCamera(phase,f/30,2),orb=cineOrb(phase,f/30,2);
  assert(Object.values(now).every(Number.isFinite));
  assert(now.h>=205 && now.h<=400);
  assert(Math.abs(now.x-prev.x)*1920/now.h<=25 && Math.abs(now.h-prev.h)*1920/now.h<=25);
  assert(Math.abs(orb.x-now.x)<now.h*9/16/2*.84);
  assert(Math.abs(orb.y-now.y)<now.h/2*.84);
  prev=now;
 }
}
assert.throws(()=>cineCamera(6,0,2),/Fase/);
console.log('Câmera 2.5D: 360 amostras; órbita visível; easing simétrico; invalid phase denied');

const duo=[{x:-92,atuacao:[[0,"andar",0,1.9]]},{x:0,atuacao:[[0,"andar",92,1.9]]}];
assert.deepEqual(cineTravel(duo),duo);
assert.throws(()=>cineTravel([{...duo[0]},{x:0,atuacao:[[0,"andar",50,1.9]]}]),/coordenado/);

assert.doesNotThrow(()=>cineTravel([{x:-100,atuacao:[[.16,"andar",-8,1.76]]},{x:0,atuacao:[[0,"andar",92,1.92]]}]))
