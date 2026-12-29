// Native Toon POV proof — adapted from the approved NZ 1890 piece.
// All people, expressions, walking, hands, props' grips and camera use the upstream API.
const { scenes, core } = TOON;
const { paint, ellipse, rrect, line, glow } = core;
const NICK = {outfit:'farmerVest', colors:{shirt:'#138b99',vest:'#46305f',pants:'#263c54'},hair:'messy',hairColor:'brown',beard:'none',eyes:'brown',skin:'tan',hat:null,seed:'nick-native',body:'slim',headScale:1.05};
const MIRA = {outfit:'dress',colors:{shirt:'#e4d5b2',vest:'#1b756b',coat:'#1b756b',pants:'#2c3a44'},fem:true,hair:'bun',hairColor:'brown',beard:'none',eyes:'hazel',skin:'light',hat:null,seed:'mira-native',body:'slim'};
function oilLamp(lit) {
  return (c, t) => {
    const flicker = lit ? 1 + Math.sin(t * 11) * 0.05 + Math.sin(t * 23) * 0.03 : 1;
    if (lit) glow(c, 0, 21, 26 * flicker, '#56e4cd', 0.55);
    // alça: do corpo até o ponto de pegada na origem
    line(c, [[-7, 30], [-7, 14], [-4, 4], [0, 0], [4, 4], [7, 14], [7, 30]], { color: '#4a3826', width: 1.3 });
    // chaminé de vidro
    paint(c, rrect(-5.5, 10, 11, 20, 4), { fill: lit ? '#a5f3d8' : '#cfd8dc', ink: 0.55, shade: 0.2, gloss: 0.5 });
    if (lit) {
      paint(c, ellipse(0, 21, 2.4 * flicker, 5 * flicker), { fill: '#27c4ab', ink: 0.25, shade: 0.1 });
      paint(c, ellipse(0, 22.5, 1.2, 2.8 * flicker), { fill: '#e7fff9', ink: 0.15, shade: 0.05 });
    }
    // gargalo, reservatório de óleo e base
    paint(c, rrect(-3, 28, 6, 5, 1), { fill: '#8a6428', ink: 0.45, shade: 0.3 });
    paint(c, ellipse(0, 34, 9.5, 5.5), { fill: '#c9973f', ink: 0.55, shade: 0.3, gloss: 0.5 });
    paint(c, rrect(-8.5, 38, 17, 4, 2), { fill: '#8a6428', ink: 0.5, shade: 0.35 });
  };
}


scenes.acorda = (S) => {
  S.look('night');
  S.set('studio',{color:['#15122e','#453360'],bokeh:true});
  const nick=S.char({...NICK,turn:0.18,expr:'sleep',pose:'down'});
  nick.expr('shock','acordei',0.25).expr('worried','mundo',0.3);
  nick.look(0,0.5,0).look(0.1,-0.05,'acordei',0.2);
  nick.head({nod:-2},'acordei',0.35);
  S.captions({y:0.72});
  S.cam.frame(nick,{shot:'cu',move:'in',amt:0.10});
};
scenes.missao = (S) => {
  S.look('lamp');
  S.set('cabin',{table:false,chair:false,lampLit:true,door:{x:-140,open:0.45}});
  const mira=S.char({...MIRA,x:-34,y:0,turn:0.46,expr:'worried',pose:'point',scale:0.92});
  const nick=S.char({...NICK,x:32,y:0,turn:-0.35,expr:'neutral',pose:'hold-one',poseOpts:{dx:26,y:34}});
  nick.hold(oilLamp(true),{hand:'R',grip:'hook',name:'lanterna-magica'});
  mira.look(0.6,0,0).expr('determined','missão',0.3).pose('point','ponte',0.3);
  nick.expr('awe','missão',0.3).look(0.3,0.35,0).look(-0.3,0,'ponte',0.3);
  S.fx('dust',{count:16});
  S.captions({y:0.72});
  S.cam.frame([mira,nick],{shot:'ms',move:'in',amt:0.06});
};
scenes.caminho = (S) => {
  S.look('golden');
  const A=S.set('river',{tents:0,look:'golden',rocks:true,fg:true});
  const nick=S.char({...NICK,x:-18,y:A.bank+12,turn:0.65,expr:'determined',pose:'hold-one',poseOpts:{dx:26,y:34}});
  nick.hold(oilLamp(true),{hand:'R',grip:'hook',name:'lanterna-magica'});
  nick.move({to:[18,A.bank+12],t0:0.15,t1:2.2,gait:'walk'});
  nick.look(0.45,-0.1,0).expr('hope','seguir',0.3);
  S.fx('glints',{area:[-200,A.water.top,200,A.water.bottom],count:10});
  S.captions({y:0.72});
  S.cam.frame(nick,{shot:'fs',fill:0.57,move:'out',amt:0.06});
};