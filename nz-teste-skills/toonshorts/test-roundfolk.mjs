import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';

const dir=resolve(process.env.NZ_ROUNDFOLK_FIXTURE ?? '.');
const film=readFileSync(resolve(dir,'src/film.js'),'utf8');
const folk=readFileSync(resolve(dir,'src/folk.js'),'utf8');

test('os dois atores e a relíquia recebem contornos, não o cenário todo',()=>{
  for (const name of ['nick','mira','relic']) assert.match(film,new RegExp('outline\\('+name+'\\)'));
});
test('fase de passada segue distância e peso chega a zero sem salto',()=>{
  const start=film.indexOf('const V0='), end=film.indexOf('function hopAt');
  const api=vm.runInNewContext(film.slice(start,end)+';({nickX,nickGait})',{clamp:(x)=>Math.max(0,Math.min(1,x))});
  assert.equal(api.nickGait(0.85).weight,1);
  for (const t of [.95,1.05,1.15,1.24]) {
    const a=api.nickGait(t), b=api.nickGait(t+0.0001);
    const v=(api.nickX(t+0.0001)-api.nickX(t))/0.0001;
    assert.ok(Math.abs(a.weight-v)<.001);
    assert.ok(Math.abs((b.time-a.time)/.0001-v)<.001);
  }
  assert.equal(api.nickGait(1.25).weight,0);
  assert.equal(api.nickGait(1.26).time,api.nickGait(1.25).time);
  assert.match(folk,/gaitTime\s*\?\?/);
  assert.match(folk,/gaitWeight/);
  assert.match(film,/gaitTime:\s*gait\.time,\s*gaitWeight:\s*gait\.weight/);
});
test('a captura alinha a origem da empunhadura à mão sem deslocamento falso',()=>{
  assert.match(film,/const gripBlend\s*=\s*sstep\(4\.35,4\.85,t\)/);
  assert.match(film,/handPos\(nick,1,hpos\)/);
  assert.match(film,/relic\.position\.lerp\(hpos,gripBlend\)/);
  assert.doesNotMatch(film,/hpos\.[xyz]\s*\+=/);
  assert.match(film,/CylinderGeometry\(\.023,\.023,\.16\)/);
});
