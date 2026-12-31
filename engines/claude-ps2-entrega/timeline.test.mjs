import {test} from 'node:test';import assert from 'node:assert/strict';import {FPS,DURATION,FRAME_COUNT,STOP,OPEN_END,GO,ARRIVE,GATE_Z,CAR_FRONT,CAR_HEIGHT,stateAt} from './timeline.mjs';
test('percurso usa aceleração e freio suaves; só abre ao parar e não atravessa portão',()=>{
 let prev=stateAt(0),maxSpeed=0;for(let i=0;i<FRAME_COUNT;i++){const s=stateAt(i/FPS);assert.ok(s.z>=prev.z-1e-8);assert.ok(Math.abs(s.z-prev.z)<.20);maxSpeed=Math.max(maxSpeed,s.speed);if(s.z+CAR_FRONT>=GATE_Z)assert.ok(s.gate>CAR_HEIGHT+.4);if(s.t>=STOP&&s.t<GO)assert.equal(s.z,-4.2);prev=s;}
 assert.ok(maxSpeed<5.6);assert.equal(stateAt(STOP).speed,0);assert.equal(stateAt(OPEN_END).open,true);assert.equal(stateAt(ARRIVE).speed,0);assert.equal(stateAt(ARRIVE).arrived,true);assert.equal(stateAt(DURATION).progress,3);assert.equal(FRAME_COUNT,300);
});
test('câmera frontal só antes da linha do portão; seguimento posterior permanece livre da barreira',()=>{
 for(let i=0;i<FRAME_COUNT;i++){const s=stateAt(i/FPS),c=s.camera;assert.ok(Number.isFinite(c.x+c.y+c.z));if(!s.cut)assert.ok(c.z<-.3);else assert.ok(Math.abs(c.x)<2.0);assert.ok(c.y<3.4);}
});
test('bilhete de percurso usa distância verdadeira, não rotação arbitrária',()=>{
 assert.equal(stateAt(0).distance,0);assert.ok(stateAt(ARRIVE).distance>18);for(let f=1;f<FRAME_COUNT;f++){const a=stateAt((f-1)/FPS),b=stateAt(f/FPS);assert.ok(Math.abs((b.distance-a.distance)-(b.z-a.z))<1e-7);}
});
