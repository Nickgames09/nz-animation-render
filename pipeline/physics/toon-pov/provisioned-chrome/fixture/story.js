// Original NZ diagnostic fixture, no external assets, soundtrack, voice or narrative episode.
window.TOON.scenes.fixture = (S) => {
  S.look('day');
  S.draw((ctx) => {
    ctx.fillStyle='#e4ded1';ctx.fillRect(-2000,-1500,4000,3000);
    ctx.fillStyle='#c5d4cf';ctx.fillRect(-2000,0,4000,500);
  },{depth:.5});
  const a=S.char({seed:'nz-native-check-neutral',x:0,y:0,scale:1,height:176,body:'average',outfit:'tee',colors:{shirt:'#447e7c',pants:'#354956'},pose:'down',idle:0,spring:false});
  a.look(.25,0,.4,.45);a.look(-.25,0,1.35,.45);
  S.subject(a);
  S.cam.set(S.view([a],{shot:'fs',fill:.58,at:.43}));
};
