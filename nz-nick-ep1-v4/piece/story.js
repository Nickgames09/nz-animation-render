// Nick RPG Ep.1 v4 — correcoes QA v3: opacidade total (sem look lamp), slime no chao
// de frente vindo pra camera (grip hook, mao baixa), antebracos conectados (dx curto).
// runa desenhada (sem disco), HUD na zona segura, sujeito maior, cenarios variados.
// Motor toon-pov original como base; identidade NZ teal/roxo/dourado por cima.
const { scenes, core } = TOON;
const { paint, ellipse, rrect, line, glow } = core;
const NICK={outfit:'farmer1840',colors:{shirt:'#123c4a',pants:'#241b3a',vest:'#7b2ff7'},hair:'messy',hairColor:'black',beard:null,eyes:'brown',skin:'tan',hat:null,seed:'nicknz1'};
const MIRA={outfit:'farmer1840',colors:{shirt:'#0f766e',pants:'#312e5f',vest:'#f59e0b'},hair:'messy',hairColor:'brown',beard:null,eyes:'brown',skin:'tan',hat:null,seed:'miranz1'};
function sword(c){paint(c,rrect(-2.2,-38,4.4,34,1.4),{fill:'#d9a441',ink:0.55,shade:0.25});paint(c,ellipse(0,-39,2.2,3.4),{fill:'#e8bc66',ink:0.4,shade:0.15});paint(c,rrect(-8,-5,16,3.2,1.2),{fill:'#7b2ff7',ink:0.55,shade:0.3});paint(c,rrect(-2,-2,4,10,1.2),{fill:'#3b2a1a',ink:0.55,shade:0.3});paint(c,ellipse(0,9,3.2,2.6),{fill:'#d9a441',ink:0.5,shade:0.3});}
function potion(c){glow(c,0,10,15,'#22d3ee',0.4);paint(c,rrect(-3,-7,6,7,1),{fill:'#7b2ff7',ink:0.55,shade:0.3});paint(c,ellipse(0,10,10,11),{fill:'#22d3ee',ink:0.55,shade:0.25,gloss:0.65});paint(c,ellipse(-3.4,6,2.6,4),{fill:'#cffafe',ink:0.2,gloss:0.7});}
// Slime NO CHAO de frente vindo pra camera: grip hook mantem em pe, mao baixa da
// Mira atras dele; cresce com t (aproxima), squash pulando, sombra de contato no chao.
function slime(c,t){const tt=t||0,b=Math.abs(Math.sin(tt*4.2)),sq=1-b*0.16,st=1+b*0.1;
  const ap=0.82+Math.min(tt/4.5,1)*0.38,x=6,y=30*ap-b*6*ap;
  paint(c,ellipse(x,50*ap,25*ap*(2-sq)*0.9,5*ap),{fill:'#1c1410',ink:0,shade:0});
  glow(c,x,y,30*ap,'#34d399',0.3);
  paint(c,ellipse(x,y,23*sq*ap,19*st*ap),{fill:'#34d399',ink:0.6,shade:0.22,gloss:0.65});
  paint(c,ellipse(x,y+11*st*ap,18*sq*ap,8*ap),{fill:'#10b981',ink:0.35,shade:0.3});
  paint(c,ellipse(x-8*ap,y-9*st*ap,7*ap,4*ap),{fill:'#a7f3d0',ink:0.15,gloss:0.7});
  paint(c,ellipse(x-8*ap,y-2*ap,3.4*ap,5.2*ap),{fill:'#052e22',ink:0.3});
  paint(c,ellipse(x+8*ap,y-2*ap,3.4*ap,5.2*ap),{fill:'#052e22',ink:0.3});
  paint(c,ellipse(x-9*ap,y-4*ap,1.2*ap,1.8*ap),{fill:'#ffffff',ink:0.1});
  paint(c,ellipse(x+7*ap,y-4*ap,1.2*ap,1.8*ap),{fill:'#ffffff',ink:0.1});
  paint(c,ellipse(x,y+6*ap,4.6*ap,3*ap),{fill:'#065f46',ink:0.35});
  paint(c,ellipse(x-15*sq*ap,y+4*ap,3.6*ap,2.4*ap),{fill:'#f9a8d4',ink:0.2,gloss:0.5});
  paint(c,ellipse(x+15*sq*ap,y+4*ap,3.6*ap,2.4*ap),{fill:'#f9a8d4',ink:0.2,gloss:0.5});
  line(c,[[x-21*sq*ap,y+2*ap],[x-27*sq*ap,y-(3+b*4)*ap]],{color:'#059669',width:2.6});
  line(c,[[x+21*sq*ap,y+2*ap],[x+27*sq*ap,y-(3+b*4)*ap]],{color:'#059669',width:2.6});}
// Runa DESENHADA ao redor do punho: anel de tracos + glifo, centro transparente.
function rune(c,t){const p=1+Math.sin((t||0)*5)*0.05;glow(c,0,0,26*p,'#a855f7',0.45);
  const ring=[];for(let i=0;i<=28;i++){const a=i/28*Math.PI*2;ring.push([Math.cos(a)*13*p,Math.sin(a)*13*p]);}
  line(c,ring,{color:'#c084fc',width:1.7});
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2+0.4;line(c,[[Math.cos(a)*13*p,Math.sin(a)*13*p],[Math.cos(a)*16.5*p,Math.sin(a)*16.5*p]],{color:'#e9d5ff',width:1.5});}
  line(c,[[0,-8],[5,0],[0,8],[-5,0],[0,-8]],{color:'#e9d5ff',width:1.6});
  line(c,[[0,-8],[0,8]],{color:'#c084fc',width:1.3});}
function mapa(c){paint(c,rrect(-15,-10,30,21,2),{fill:'#f5e6c8',ink:0.55,shade:0.2});line(c,[[-10,5],[-5,0],[0,-2],[6,-5],[10,-7]],{color:'#b45309',width:1.4});paint(c,ellipse(-8,3,3.6,3.6),{fill:'#0f766e',ink:0.4});paint(c,ellipse(9,-5,3,3),{fill:'#7b2ff7',ink:0.4});paint(c,ellipse(0,-2,1.8,1.8),{fill:'#b45309',ink:0.3});}
scenes.acorda=(S)=>{S.look('night');S.set('studio',{color:['#071a2e','#123c4a'],bokeh:true});const n=S.char({...NICK,turn:0.18,expr:'sleep',pose:'down'});n.expr('shock','acordei',0.22);n.look(0,0.55,0).look(0.05,-0.05,'acordei',0.2);S.callout('NICK LV 1',{at:'Onde',y:0.2,size:0.09});S.captions({y:0.74});S.cam.frame(n,{shot:'cu',move:'in',amt:0.12});};
scenes.hud=(S)=>{S.look('night');S.set('studio',{color:['#150a2e','#3b1470'],bokeh:true});const n=S.char({...NICK,turn:0.1,expr:'surprised',pose:'hands-up'});n.expr('worried','classe',0.3);n.look(0.05,-0.15,0);S.callout('CLASSE: ???',{at:'Nível',y:0.2,size:0.09});S.fx('dust',{count:24});S.captions({y:0.74});S.cam.frame(n,{shot:'cu',move:'in',amt:0.1});};
scenes.mira=(S)=>{S.look('morning');S.set('cabin',{lampLit:false});const m=S.char({...MIRA,turn:-0.25,expr:'surprised',pose:'hands-up'});m.expr('worried','classe',0.3);m.look(0.05,-0.1,0);S.callout('MIRA LV 5 · CURANDEIRA',{at:'Nick',y:0.2,size:0.064});S.fx('shafts',{x:-130,y:-140,angle:24,amt:0.3});S.fx('dust',{count:20});S.captions({y:0.72});S.cam.frame(m,{shot:'mcu',move:'in',amt:0.09});};
scenes.vila=(S)=>{S.look('morning');const A=S.set('river',{tents:2,look:'morning'});const m=S.char({...MIRA,x:0,y:A.bank+12,turn:0.35,expr:'worried',pose:'hips'});m.expr('determined','ajuda',0.35);m.look(0.5,-0.1,0).look(0.05,0,'vila',0.25);S.callout('VILA INICIAL',{at:'vila',y:0.2,size:0.082});S.captions({y:0.7});S.cam.frame(m,{shot:'mcu',move:'in',amt:0.08});};
scenes.espada=(S)=>{S.look('morning');const A=S.set('river',{tents:2,look:'morning'});const n=S.char({...NICK,x:0,y:A.bank+12,turn:0.2,expr:'neutral',pose:'hold-one',poseOpts:{dx:17,y:40}});n.hold(sword,{hand:'R',grip:'wrap',angle:-40,name:'espada'});n.expr('determined','espada',0.3);n.look(0.4,0.25,0);S.callout('HP 100 · MOCHILA VAZIA',{at:'espada',y:0.2,size:0.064});S.captions({y:0.7});S.cam.frame(n,{shot:'mcu',move:'in',amt:0.08});};
scenes.quest=(S)=>{S.look('morning');S.set('cabin',{lampLit:false});const m=S.char({...MIRA,turn:-0.15,expr:'determined',pose:'hold-one',poseOpts:{dx:16,y:40}});m.hold(mapa,{hand:'R',grip:'wrap',angle:0,name:'mapa'});m.look(0.3,0.2,0);S.callout('QUEST: PROTEGER A PONTE',{at:'Quest',y:0.2,size:0.064});S.fx('dust',{count:16});S.captions({y:0.7});S.cam.frame(m,{shot:'mcu',move:'in',amt:0.08});};
scenes.slime=(S)=>{S.look('dusk');const A=S.set('river',{tents:0,look:'dusk'});const m=S.char({...MIRA,x:-38,y:A.bank+12,turn:0.15,expr:'surprised',pose:'hold-one',poseOpts:{dx:16,y:52}});m.hold(slime,{hand:'R',grip:'hook',name:'slime'});m.expr('worried','slime',0.25);m.look(0.35,0.45,0);S.callout('SLIME LV 2',{at:'Cuidado',y:0.2,size:0.09});S.captions({y:0.68});S.cam.frame(m,{shot:'ms',move:'in',amt:0.07});};
scenes.luta=(S)=>{S.look('dusk');const A=S.set('river',{tents:0,look:'dusk'});const n=S.char({...NICK,x:0,y:A.bank+12,turn:0.2,expr:'determined',pose:'hold-one',poseOpts:{dx:17,y:40}});n.hold(sword,{hand:'R',grip:'wrap',angle:-40,name:'espada'});n.pose('hold-one','Toma',0.28,{dx:19,y:34});n.expr('grin','Toma',0.3);n.look(0.55,0.15,0);S.fx('glints',{area:[-200,A.water.top,200,A.water.bottom],count:14});S.captions({y:0.7});S.cam.frame(n,{shot:'mcu',move:'in',amt:0.1});};
scenes.xp=(S)=>{S.look('golden');const A=S.set('river',{tents:0,look:'golden'});const n=S.char({...NICK,x:0,y:A.bank+12,turn:0.3,expr:'determined',pose:'cheer'});n.expr('grin','quarenta',0.3);n.look(0.05,-0.1,0);S.callout('+40 XP · XP 40/100',{at:'Um',y:0.2,size:0.074});S.fx('glints',{area:[-200,A.water.top,200,A.water.bottom],count:12});S.captions({y:0.7});S.cam.frame(n,{shot:'mcu',move:'in',amt:0.08});};
scenes.pocao=(S)=>{S.look('morning');const A=S.set('store',{prices:['POÇÃO','ESPADA','MAPA'],scale:false});const m=S.char({...MIRA,x:A.customer.x,y:A.customer.y,depth:1.002,turn:0.2,expr:'grin',pose:'hold-one',poseOpts:{dx:16,y:40}});m.hold(potion,{hand:'R',grip:'wrap',angle:0,name:'pocao'});m.expr('determined','rápido',0.3);S.callout('INVENTÁRIO: POÇÃO x1',{at:'Ele',y:0.2,size:0.064});S.captions({y:0.7});S.cam.frame(m,{shot:'mcu',move:'in',amt:0.07});};
scenes.mapa=(S)=>{S.look('golden');S.set('studio',{color:['#0b2e35','#14532d'],bokeh:true});const n=S.char({...NICK,turn:0.2,expr:'neutral',pose:'hold-one',poseOpts:{dx:16,y:40}});n.hold(mapa,{hand:'R',grip:'wrap',angle:0,name:'mapa'});n.expr('worried','falhando',0.3);n.look(0.35,0.25,0);S.callout('MAPA: VILA INICIAL ✓',{at:'Mapa',y:0.2,size:0.074});S.fx('dust',{count:18});S.captions({y:0.7});S.cam.frame(n,{shot:'mcu',move:'in',amt:0.07});};
// Simbolo: look night (opaco), sem lamp/fx light que lavava o Nick.
scenes.simbolo=(S)=>{S.look('night');S.set('cabin',{lampLit:true});const n=S.char({...NICK,turn:0.2,expr:'surprised',pose:'hold-one',poseOpts:{dx:16,y:40}});n.hold(rune,{hand:'R',grip:'wrap',angle:0,name:'runa'});n.look(0.45,0.3,0);S.fx('dust',{count:18});S.callout('✦ SÍMBOLO DESCONHECIDO',{at:'Esse',y:0.2,size:0.064});S.captions({y:0.72});S.cam.frame(n,{shot:'mcu',move:'in',amt:0.09});};
scenes.custo=(S)=>{S.look('night');S.set('studio',{color:['#1a0525','#4a0e4e'],bokeh:true});const n=S.char({...NICK,turn:0.2,expr:'worried',pose:'hold-one',poseOpts:{dx:16,y:40}});n.hold(rune,{hand:'R',grip:'wrap',angle:0,name:'runa'});n.expr('shock','HP',0.3);n.look(0.45,0.25,0);S.callout('HP 100 → 82',{at:'A',y:0.2,size:0.09});S.fx('dust',{count:24});S.captions({y:0.74});S.cam.frame(n,{shot:'cu',move:'in',amt:0.1});};
scenes.escolha=(S)=>{S.look('golden');const A=S.set('river',{tents:2,look:'golden'});const n=S.char({...NICK,x:0,y:A.bank+12,turn:0.3,expr:'determined',pose:'hips'});n.expr('grin','classe',0.3);n.look(0.05,-0.05,0);S.callout('USAR x GUARDAR?',{at:'Que',y:0.2,size:0.082});S.fx('glints',{area:[-200,A.water.top,200,A.water.bottom],count:10});S.captions({y:0.7});S.cam.frame(n,{shot:'mcu',move:'out',amt:0.06});};
