import {test} from 'node:test';import assert from 'node:assert/strict';import {checkShots} from '../shot-gate.mjs';
const names=['geral-frente','obliquo-esq','obliquo-dir'];
function fixture(){const layout={transitionFrames:40,shots:names.map((camera,i)=>({camera,inicio:i*80,fim:(i+1)*80,cameraXYZ:[3*i,5,20,0,3,0]}))};return Array.from({length:240},(_,i)=>{const shot=layout.shots[Math.floor(i/80)];let xyz=shot.cameraXYZ,transition=null;for(let k=1;k<3;k++){let a=layout.shots[k-1],b=layout.shots[k],lo=b.inicio-20,hi=b.inicio+20;if(i>=lo&&i<hi){const w=(i-lo)/(hi-lo),u=w*w*(3-2*w);xyz=a.cameraXYZ.map((x,j)=>x+(b.cameraXYZ[j]-x)*u);transition={from:a.camera,to:b.camera,u}}}
return {t:i/60,layout,camera_id:shot.camera,camera_inicio:shot.inicio,camera_fim:shot.fim,camera_xyz:xyz,camera_transition:transition,props:{obstacleProps:.2},propsFrame:{minObstacle:.2},actingCamera:[0,1].map(j=>({head:[0,.001*i,0],left:[.001*i,0,0],right:[0,.001*i,0],worldHead:[.001*i,0,0],worldLeft:[.001*i,0,0],worldRight:[.001*i,0,0]}))}})}
test('3 exact cuts',()=>assert.equal(checkShots(fixture()).shots.length,3));
test('reject unexpected camera switch',()=>{let r=fixture();r[33].camera_id='obliquo-esq';assert.throws(()=>checkShots(r))});
test('reject world jump at cut',()=>{let r=fixture();r[80].actingCamera[0].worldLeft=[9,0,0];assert.throws(()=>checkShots(r))});
test('reject weak pose in one shot',()=>{let r=fixture();for(let i=80;i<160;i++)for(const k of ['head','left','right'])r[i].actingCamera[1][k]=[0,0,0];assert.throws(()=>checkShots(r))});
test('reject collision with scenery',()=>{let r=fixture();r[90].propsFrame.minObstacle=.01;assert.throws(()=>checkShots(r))});

test('reject hard cut',()=>{let r=fixture();r[80].camera_xyz=r[80].layout.shots[1].cameraXYZ;r[80].camera_transition=null;assert.throws(()=>checkShots(r))});
