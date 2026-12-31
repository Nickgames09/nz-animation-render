import assert from 'node:assert/strict';
import {blocking,framing,sceneObject,propGrip} from './direction.mjs';
const crowd=[{id:'nick',x:44,atuacao:[[0,'correr',-52,1.5]]},{id:'mira',x:-38,atuacao:[]}];
const y=blocking(crowd);
assert(y[0].x-y[1].x>=84);
assert(y[0].atuacao[0][2]-y[1].x>=84);
assert(y[0].atuacao[0][2]<y[0].x,'movement must remain visible');
assert.equal(crowd[0].atuacao[0][2],-52,'source must remain unchanged');
assert.deepEqual(blocking([{id:'nick',x:2,atuacao:[]}]),[{id:'nick',x:2,atuacao:[]}]);
assert(framing({plano:'ws',move:'left'},2).fill>=.60);
assert.equal(framing({plano:'xcu',move:'in'},1).shot,'xcu');
assert.equal(sceneObject({acao:'sino_certo'}).nome,'sino');
assert.equal(sceneObject({acao:'ouvir_eco'}),null);
assert.equal(sceneObject({objeto_cena:{nome:'sino',x:30,y:-100,escala:1.2}}).x,30);
assert.deepEqual(propGrip({objeto:'mapa'}).anchors,[[-26,0],[26,0]]);
assert.equal(propGrip({objeto:'mapa'}).grip,'pinch');
console.log('blocking, framing, prop grip PASS');
// A narrativa RPG não pode herdar o olho de baleia nem o barco dos outros temas.
const {storyBackdrop}=await import('./direction.mjs');
assert.equal(storyBackdrop({fundo:'olho',acao:'ver_classe_oculta'},true),'telhados');
assert.equal(storyBackdrop({fundo:'olho',acao:'simbolo_mao'},true),'torre');
assert.equal(storyBackdrop({fundo:'nuvens',acao:'mira_resgata'},true),'ponte');
assert.equal(storyBackdrop({fundo:'olho',acao:'qualquer'},false),'olho');
assert.equal(storyBackdrop({fundo:'nuvens',acao:'cair_nuvens',queda:75},true),'nuvens');
console.log('contexto do cenário RPG: OK');
const rescue=blocking([{id:'mira',x:-32,pose:'reach',atuacao:[]},{id:'nick',x:32,pose:'reach',atuacao:[]}],'mira_resgata');
assert.equal(rescue[0].opcoes.side,'right');
assert.equal(rescue[1].opcoes.side,'left');
assert(rescue[0].opcoes.fore===0 && rescue[1].opcoes.fore===0,'reach in the plane of the scene');
console.log('mãos voltadas para o parceiro: OK');

const {propPose}=await import('./direction.mjs');
const map={objeto:'mapa',pose:'hold-both',opcoes:{w:41,y:-12},atuacao:[[1,'pose','hold-both',.4,{y:-12}]]};
assert(propPose(map).opcoes.y>=18);
assert(propPose(map).atuacao[0][4].y>=18);
assert.equal(map.opcoes.y,-12);
assert.equal(propGrip({objeto:'simbolo'}).grip,'rest');
console.log('mapa sem ocultar rosto, símbolo sobre palma: OK');

// Regressão opt-in da alavanca, sem render.
import "./test-lever.mjs";
