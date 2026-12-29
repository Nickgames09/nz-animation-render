// Original RPG episode fragment: unknown rune drains Nick's HP.
// Reuse engine APIs, not 1890 story beats or its props.
const { scenes, core } = TOON;
const { paint, ellipse, rrect, line, glow } = core;
const NICK = {outfit:'farmerVest', colors:{shirt:'#138b99',vest:'#46305f',pants:'#263c54'},hair:'messy',hairColor:'brown',beard:'none',eyes:'brown',skin:'tan',hat:null,seed:'nick-native',body:'slim',headScale:1.05};
const MIRA = {outfit:'dress',colors:{shirt:'#e4d5b2',vest:'#1b756b',coat:'#1b756b',pants:'#2c3a44'},fem:true,hair:'bun',hairColor:'brown',beard:'none',eyes:'hazel',skin:'light',hat:null,seed:'mira-native',body:'slim'};

const {poly,circle,flat,span,rgba} = core;
function shard(c,x,y,r,t,active=false){
  c.save();c.translate(x,y);
  if(active) glow(c,0,0,r*3,'#ad7cff',0.5+Math.sin(t*8)*0.12);
  paint(c,poly([[0,-r], [r*.60,-r*.40],[r*.42,r*.54],[0,r*.83],[-r*.55,r*.35],[-r*.68,-r*.36]]),{fill:'#7759bd',shade:.28,gloss:.55,ink:.65});
  flat(c,poly([[0,-r], [r*.60,-r*.4],[0,.05*r],[-r*.68,-r*.36]]),{fill:'#bcaaff'});
  line(c,[[0,-r*.65],[-r*.15,-r*.10],[r*.20,r*.15],[0,r*.55]],{color:'#f2e6ff',width:r*.12});
  c.restore();
}
const heldShard=(c,t,info)=>{
  // Exact pinch edges coincide with both native hand anchors.
  const w=info.span||22,h=w*.86;
  paint(c,poly([[-w/2,0],[0,-h/2],[w/2,0],[w*.28,h*.43],[0,h*.55],[-w*.28,h*.43]]),{fill:'#7759bd',shade:.18,gloss:.38,ink:.48});
  flat(c,poly([[-w/2,0],[0,-h/2],[w/2,0],[0,h*.05]]),'#beabff');
  line(c,[[0,-h*.32],[-w*.12,-h*.05],[w*.14,h*.10],[0,h*.31]],{color:'#f3e8ff',width:w*.045});
};
scenes.achado=(S)=>{
  S.look('dusk');
  const A=S.set('camp',{tents:1,fire:false,river:false,clear:true});
  const nick=S.char({...NICK,x:-23,y:A.ground+12,turn:.65,stance:'crouch',expr:'neutral',pose:'down'});
  nick.expr('awe','cristal',.24).look(.55,.45,0);
  nick.pose('think','cristal',.5);
  S.prop('rock',{x:22,y:A.ground+12,scale:.50,depth:1});
  S.draw((c,t)=>shard(c,22,A.ground-5,9,t,false),{depth:1.003});
  S.cam.frame([nick,[11,A.ground-15,33,A.ground+8]],{shot:'fs',fill:.62,move:'in',amt:.06});
  S.captions({y:.74});
};
scenes.toque=(S)=>{
  S.look('night');
  S.set('studio',{color:['#170f2b','#422165'],bokeh:true});
  const h=S.char({kind:'hands',pose:'hold',poseOpts:{w:.30,y:.58},size:.19,outfit:'farmerVest',skin:'tan',colors:NICK.colors});
  h.hold(heldShard,{hand:'both',grip:'pinch',name:'cristal-rúnico'});
  S.fx('glints',{area:[-65,-100,65,30],count:18});
  S.cam.move({from:{x:0,y:-90,h:220,rot:-1},to:{x:0,y:-90,h:205,rot:1}});
  S.captions({y:.74});
};
scenes.perda=(S)=>{
  S.look('night');
  S.set('studio',{color:['#200d2b','#591c49'],bokeh:true});
  const nick=S.char({...NICK,turn:.25,expr:'shock',pose:'hands-up'});
  nick.expr('worried','vida',.26).pose('chest','vida',.35).head({tilt:-4},'vida',.23);
  nick.look(.0,.38,0).look(.02,-.21,'82',.2);
  S.draw((c,t)=>glow(c,0,-95,70*(1+.20*Math.sin(t*10)),'#db56c0',.55),{depth:1.002});
  S.callout('HP 82',{at:'82',y:.13,size:.10});
  S.captions({y:.71});
  S.cam.frame(nick,{shot:'cu',fill:.49,move:'out',amt:.09});
};
scenes.aviso=(S)=>{
  S.look('dusk');
  const A=S.set('camp',{tents:1,fire:false,river:false,clear:true});
  const nick=S.char({...NICK,x:27,y:A.ground+12,turn:-.25,stance:'crouch',expr:'worried',pose:'chest'});
  const mira=S.char({...MIRA,x:-40,y:A.ground+12,turn:.46,expr:'shock',pose:'down',scale:.94});
  mira.move({to:[-27,A.ground+12],t0:0,t1:.55,gait:'run'});
  mira.expr('worried','Mira',.20).pose('reach','tocasse',.38);
  nick.look(-.4,.1,0).expr('tired','Mira',.3);
  S.captions({y:.73});
  S.cam.frame([mira,nick],{shot:'fs',fill:.62,move:'in',amt:.08});
};