// Nick RPG Ep.1 v5 — POV DE VERDADE (correcao QA v4 REPROVADO).
// Nick nunca inteiro: foreground grande/cortado borda inferior-direita
// (depth 1.45, turn perfil), so braco/mao/props; camera enquadra o assunto
// (Mira de frente pra camera, slime, vila). Identidade fixa, mesmo look quente.
// Golpe com contato em 2 tempos + slime squash/some. Legenda y=0.88 livre.
const { scenes, core } = TOON;
const { paint, ellipse, rrect, line, glow } = core;
const NICK={outfit:'farmer1840',colors:{shirt:'#123c4a',pants:'#241b3a',vest:'#7b2ff7'},hair:'messy',hairColor:'black',beard:null,eyes:'brown',skin:'tan',hat:null,seed:'nicknz1'};
const MIRA={outfit:'farmer1840',colors:{shirt:'#0f766e',pants:'#312e5f',vest:'#f59e0b'},hair:'messy',hairColor:'brown',beard:null,eyes:'brown',skin:'tan',hat:null,seed:'miranz1'};
function povNick(S,pose,opts){return S.char({...NICK,x:62,y:38,depth:1.45,turn:-0.85,expr:'determined',pose:pose||'hold-one',poseOpts:opts||{dx:-14,y:26}});}
function sword(c){paint(c,rrect(-2.2,-38,4.4,34,1.4),{fill:'#d9a441',ink:0.55,shade:0.25});paint(c,ellipse(0,-39,2.2,3.4),{fill:'#e8bc66',ink:0.4,shade:0.15});paint(c,rrect(-8,-5,16,3.2,1.2),{fill:'#7b2ff7',ink:0.55,shade:0.3});paint(c,rrect(-2,-2,4,10,1.2),{fill:'#3b2a1a',ink:0.55,shade:0.3});paint(c,ellipse(0,9,3.2,2.6),{fill:'#d9a441',ink:0.5,shade:0.3});}
function potion(c){glow(c,0,10,15,'#22d3ee',0.4);paint(c,rrect(-3,-7,6,7,1),{fill:'#7b2ff7',ink:0.55,shade:0.3});paint(c,ellipse(0,10,10,11),{fill:'#22d3ee',ink:0.55,shade:0.25,gloss:0.65});paint(c,ellipse(-3.4,6,2.6,4),{fill:'#cffafe',ink:0.2,gloss:0.7});}
function slimeHit(hitAt){return (c,t)=>{const tt=t||0;
  if(tt>hitAt+0.55)return;
  const hit=tt>hitAt?Math.min((tt-hitAt)/0.18,1):0;
  const b=Math.abs(Math.sin(tt*4.2)),sq=(1-b*0.16)*(1+hit*0.9),st=(1+b*0.1)*(1-hit*0.82);
  const ap=0.95+Math.min(tt/3.5,1)*0.45,x=-6,y=26*ap-b*6*ap+hit*14;
  paint(c,ellipse(x,50*ap,25*ap,5*ap),{fill:'#1c1410',ink:0,shade:0});
  glow(c,x,y,30*ap,'#34d399',0.3*(1-hit));
  paint(c,ellipse(x,y,23*sq*ap,19*st*ap),{fill:'#34d399',ink:0.6,shade:0.22,gloss:0.65});
  paint(c,ellipse(x-8*ap,y-2*ap,3.4*ap,5.2*ap*(1-hit*0.6)),{fill:'#052e22',ink:0.3});
  paint(c,ellipse(x+8*ap,y-2*ap,3.4*ap,5.2*ap*(1-hit*0.6)),{fill:'#052e22',ink:0.3});
  paint(c,ellipse(x,y+6*ap,4.6*ap,3*ap),{fill:'#065f46',ink:0.35});
  if(hit>0){for(let i=0;i<7;i++){const a=i/7*Math.PI*2;paint(c,ellipse(x+Math.cos(a)*(18+hit*22),y+Math.sin(a)*10-hit*16,3.2,2.4),{fill:'#6ee7b7',ink:0.2,gloss:0.6});}} };}
function rune(c,t){const p=1+Math.sin((t||0)*5)*0.05;glow(c,0,0,26*p,'#a855f7',0.45);
  const ring=[];for(let i=0;i<=28;i++){const a=i/28*Math.PI*2;ring.push([Math.cos(a)*13*p,Math.sin(a)*13*p]);}
  line(c,ring,{color:'#c084fc',width:1.7});
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2+0.4;line(c,[[Math.cos(a)*13*p,Math.sin(a)*13*p],[Math.cos(a)*16.5*p,Math.sin(a)*16.5*p]],{color:'#e9d5ff',width:1.5});}
  line(c,[[0,-8],[5,0],[0,8],[-5,0],[0,-8]],{color:'#e9d5ff',width:1.6});}
function mapa(c){paint(c,rrect(-15,-10,30,21,2),{fill:'#f5e6c8',ink:0.55,shade:0.2});line(c,[[-10,5],[-5,0],[0,-2],[6,-5],[10,-7]],{color:'#b45309',width:1.4});paint(c,ellipse(-8,3,3.6,3.6),{fill:'#0f766e',ink:0.4});paint(c,ellipse(9,-5,3,3),{fill:'#7b2ff7',ink:0.4});}
scenes.acorda=(S)=>{S.look('morning');S.set('cabin',{lampLit:true});const n=povNick(S,'hands-up');n.expr('shock','acordei',0.22);S.callout('NICK LV 1',{at:'Onde',y:0.16,size:0.09});S.fx('dust',{count:20});S.captions({y:0.88});S.cam.frame(n,{shot:'ms',move:'in',amt:0.1});};
scenes.hud=(S)=>{S.look('morning');S.set('studio',{color:['#150a2e','#3b1470'],bokeh:true});const n=povNick(S,'hands-up');S.callout('CLASSE: ???',{at:'Nível',y:0.16,size:0.1});S.fx('dust',{count:24});S.captions({y:0.88});S.cam.frame(n,{shot:'ms',move:'in',amt:0.1});};
scenes.mira=(S)=>{S.look('morning');S.set('cabin',{lampLit:false});const m=S.char({...MIRA,x:-18,turn:0.05,expr:'surprised',pose:'hands-up'});m.expr('worried','classe',0.3);m.look(0.1,-0.05,0);povNick(S,'down');S.callout('MIRA LV 5 · CURANDEIRA',{at:'Nick',y:0.16,size:0.064});S.fx('shafts',{x:-130,y:-140,angle:24,amt:0.3});S.captions({y:0.88});S.cam.frame(m,{shot:'mcu',move:'in',amt:0.09});};
scenes.vila=(S)=>{S.look('morning');const A=S.set('river',{tents:2,look:'morning'});const m=S.char({...MIRA,x:-24,y:A.bank+12,turn:0.3,expr:'worried',pose:'hips'});m.expr('determined','ajuda',0.35);m.look(0.5,-0.1,0);povNick(S,'down');S.callout('VILA INICIAL',{at:'vila',y:0.16,size:0.082});S.captions({y:0.88});S.cam.frame(m,{shot:'ms',move:'in',amt:0.08});};
scenes.espada=(S)=>{S.look('morning');S.set('river',{tents:2,look:'morning'});const n=povNick(S,'hold-one',{dx:-16,y:20});n.hold(sword,{hand:'R',grip:'wrap',angle:-35,name:'espada'});n.pose('hold-one','espada',0.3,{dx:-18,y:12});S.callout('HP 100 · MOCHILA VAZIA',{at:'espada',y:0.16,size:0.064});S.captions({y:0.88});S.cam.frame(n,{shot:'ms',move:'in',amt:0.08});};
scenes.quest=(S)=>{S.look('morning');S.set('cabin',{lampLit:false});const m=S.char({...MIRA,x:-20,turn:0.1,expr:'determined',pose:'hold-one',poseOpts:{dx:18,y:30}});m.hold(mapa,{hand:'R',grip:'wrap',angle:0,name:'mapa'});m.look(0.2,0.1,0);povNick(S,'down');S.callout('QUEST: PROTEGER A PONTE',{at:'Quest',y:0.16,size:0.064});S.captions({y:0.88});S.cam.frame(m,{shot:'mcu',move:'in',amt:0.08});};
scenes.slime=(S)=>{S.look('dusk');const A=S.set('river',{tents:0,look:'dusk'});const m=S.char({...MIRA,x:-52,y:A.bank+12,turn:0.4,expr:'surprised',pose:'hands-up'});m.hold(slimeHit(99),{hand:'R',grip:'hook',name:'slime'});const n=povNick(S,'hold-one',{dx:-16,y:22});n.hold(sword,{hand:'R',grip:'wrap',angle:-50,name:'espada'});S.callout('SLIME LV 2',{at:'Cuidado',y:0.16,size:0.09});S.captions({y:0.88});S.cam.frame(m,{shot:'ms',move:'in',amt:0.07});};
scenes.luta=(S)=>{S.look('dusk');const A=S.set('river',{tents:0,look:'dusk'});const m=S.char({...MIRA,x:-58,y:A.bank+12,turn:0.4,expr:'surprised',pose:'hands-up'});m.hold(slimeHit(2.6),{hand:'R',grip:'hook',name:'slime'});const n=povNick(S,'hold-one',{dx:-12,y:6});n.hold(sword,{hand:'R',grip:'wrap',angle:-95,name:'espada'});n.pose('hold-one','gelatina',0.22,{dx:-20,y:2});n.pose('hold-one','Toma',0.16,{dx:-26,y:30});S.fx('glints',{area:[-200,A.water.top,200,A.water.bottom],count:14});S.captions({y:0.88});S.cam.frame(m,{shot:'ms',move:'in',amt:0.1});};
scenes.xp=(S)=>{S.look('golden');const A=S.set('river',{tents:0,look:'golden'});const n=povNick(S,'hold-one',{dx:-14,y:8});n.hold(sword,{hand:'R',grip:'wrap',angle:-70,name:'espada'});S.callout('+40 XP · XP 40/100',{at:'Um',y:0.16,size:0.074});S.fx('glints',{area:[-200,A.water.top,200,A.water.bottom],count:12});S.captions({y:0.88});S.cam.frame(n,{shot:'ms',move:'in',amt:0.08});};
scenes.pocao=(S)=>{S.look('morning');const A=S.set('store',{prices:['POÇÃO','ESPADA','MAPA'],scale:false});const m=S.char({...MIRA,x:-30,y:A.customer.y,turn:0.15,expr:'grin',pose:'hips'});const n=povNick(S,'hold-one',{dx:-18,y:24});n.hold(potion,{hand:'R',grip:'wrap',angle:0,name:'pocao'});S.callout('INVENTÁRIO: POÇÃO x1',{at:'Ele',y:0.16,size:0.064});S.captions({y:0.88});S.cam.frame(m,{shot:'ms',move:'in',amt:0.07});};
scenes.mapa=(S)=>{S.look('golden');S.set('studio',{color:['#0b2e35','#14532d'],bokeh:true});const n=povNick(S,'hold-one',{dx:-18,y:22});n.hold(mapa,{hand:'R',grip:'wrap',angle:0,name:'mapa'});S.callout('MAPA: VILA INICIAL ✓',{at:'Mapa',y:0.16,size:0.074});S.fx('dust',{count:18});S.captions({y:0.88});S.cam.frame(n,{shot:'ms',move:'in',amt:0.07});};
scenes.simbolo=(S)=>{S.look('morning');S.set('cabin',{lampLit:true});const m=S.char({...MIRA,x:-34,turn:0.2,expr:'surprised',pose:'hands-up'});const n=povNick(S,'hold-one',{dx:-18,y:20});n.hold(rune,{hand:'R',grip:'wrap',angle:0,name:'runa'});S.callout('✦ SÍMBOLO DESCONHECIDO',{at:'Esse',y:0.16,size:0.064});S.captions({y:0.88});S.cam.frame(m,{shot:'ms',move:'in',amt:0.09});};
scenes.custo=(S)=>{S.look('morning');S.set('studio',{color:['#1a0525','#4a0e4e'],bokeh:true});const n=povNick(S,'hold-one',{dx:-18,y:20});n.hold(rune,{hand:'R',grip:'wrap',angle:0,name:'runa'});S.callout('HP 100 → 82',{at:'A',y:0.16,size:0.09});S.fx('dust',{count:24});S.captions({y:0.88});S.cam.frame(n,{shot:'ms',move:'in',amt:0.1});};
scenes.escolha=(S)=>{S.look('golden');const A=S.set('river',{tents:2,look:'golden'});const m=S.char({...MIRA,x:-36,y:A.bank+12,turn:0.2,expr:'determined',pose:'hips'});const n=povNick(S,'hold-one',{dx:-16,y:16});n.hold(rune,{hand:'R',grip:'wrap',angle:0,name:'runa'});S.callout('USAR x GUARDAR?',{at:'Que',y:0.16,size:0.082});S.fx('glints',{area:[-200,A.water.top,200,A.water.bottom],count:10});S.captions({y:0.88});S.cam.frame(m,{shot:'ms',move:'out',amt:0.06});};
