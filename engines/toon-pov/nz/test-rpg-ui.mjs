import assert from 'node:assert/strict';
import {rpgUiFrame, rpgUiLayout, drawRpgUI} from './rpg-ui.mjs';
const u={tipo:'ficha',classes:['guerreiro','mago','arqueiro','oculta'],bloqueadas:['oculta'],selecionar:'oculta',entrada:.5,saida:4.5};
assert.equal(rpgUiFrame(u,.4,5),null);
assert.equal(rpgUiFrame(u,4.5,5),null);
assert.equal(rpgUiFrame(u,1,5).selected,'guerreiro');
assert.equal(rpgUiFrame(u,4.15,5).selected,'oculta');
assert.deepEqual(rpgUiFrame(u,2.1,5),rpgUiFrame(u,2.1,5));
assert.notEqual(rpgUiFrame(u,2.1,5).pulse,rpgUiFrame(u,2.7,5).pulse);
const xp={tipo:'xp',nivel:2,atual:80,ganho:40,meta:100};
assert.equal(rpgUiFrame(xp,.2,4).level,2);
assert.equal(rpgUiFrame(xp,3.7,4).level,3);
assert.equal(rpgUiFrame(xp,3.7,4).xp,20);
for(const tipo of ['ficha','xp','item','inventario','custo','missao']){
 const a=rpgUiLayout(tipo,1080,1920);
 assert(a.x>=54 && a.x+a.w<=1080*.87,'direita livre para UI da plataforma');
 assert(a.y>=80 && a.y+a.h<1920*.72,'legenda e final livres');
}
const quest={tipo:'missao',evento:'etapa',titulo:'Proteja a ponte',atual:2,meta:3};
assert.equal(rpgUiFrame(quest,3.7,4).progress,2/3);
assert.equal(typeof drawRpgUI,'function');
console.log('estado, animação, XP e área segura: OK');
