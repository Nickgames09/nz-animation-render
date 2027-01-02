import {test} from 'node:test';import assert from 'node:assert/strict';import {checkMotion} from '../motion-gate.mjs';
const fixture=()=>Array.from({length:240},(_,i)=>({t:i/60,acting:[0,1].map(j=>({head:[.01*i/60,0,0],left:[.001*i,.03*j,0],right:[0,.001*i,0],feetL:[j,0,0],feetR:[j+.1,0,0]}))}));
test('clear continuous motion',()=>assert.equal(checkMotion(fixture()).frames,240));
test('reject stationary',()=>{const r=fixture();for(const x of r)x.acting[0].left=x.acting[0].right=x.acting[0].head=[0,0,0];assert.throws(()=>checkMotion(r))});
test('reject hand jump',()=>{const r=fixture();r[40].acting[0].right=[.5,0,0];assert.throws(()=>checkMotion(r))});
test('reject foot drift',()=>{const r=fixture();r[120].acting[0].feetL[0]+=.005;assert.throws(()=>checkMotion(r))});
test('reject missing state',()=>assert.throws(()=>checkMotion(fixture().slice(1))));
