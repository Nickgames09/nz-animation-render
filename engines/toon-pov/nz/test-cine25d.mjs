import assert from 'node:assert/strict';
import {cineCamera,cineOrb,smoother,cine25dProfile} from './cine25d.mjs';
assert.equal(cine25dProfile,'prova-25d-luz');
assert.equal(smoother(-1),0);assert.equal(smoother(2),1);
assert(smoother(.01)<.00002 && 1-smoother(.99)<.00002);
for(let phase=0;phase<6;phase++){
 let prev=cineCamera(phase,0,2);
 for(let f=1;f<=60;f++){
  const now=cineCamera(phase,f/30,2),orb=cineOrb(phase,f/30,2);
  assert(Object.values(now).every(Number.isFinite));
  assert(now.h>=205 && now.h<=400);
  assert(Math.abs(now.x-prev.x)<2.0 && Math.abs(now.h-prev.h)<2.2);
  assert(Math.abs(orb.x-now.x)<now.h*9/16/2*.84);
  assert(Math.abs(orb.y-now.y)<now.h/2*.84);
  prev=now;
 }
}
assert.throws(()=>cineCamera(6,0,2),/Fase/);
console.log('Câmera 2.5D: 360 amostras; órbita visível; easing simétrico; invalid phase denied');
