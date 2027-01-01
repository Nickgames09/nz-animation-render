// Original NZ generic technical contact fixture, no episode, external assets, voice, music or camera fake motion.
// Same six overlapping native pose targets as the analytic source-level candidate.
window.TOON.scenes.fixture = (S) => {
  S.look('day');
  S.draw(ctx => {
    ctx.fillStyle='#e6e2d4';ctx.fillRect(-2000,-1500,4000,3000);
    ctx.fillStyle='#818f87';ctx.fillRect(-2000,0,4000,2);
    ctx.fillStyle='#c4c7bf';ctx.fillRect(-2000,2,4000,500);
    ctx.fillStyle='#999';ctx.fillRect(65,-58,18,58);
  },{depth:.5});
  const a=S.char({seed:'neutral-physics-fixture',x:0,y:0,scale:1,height:176,body:'average',outfit:'tee',colors:{shirt:'#447e7c',pants:'#354956'},pose:'hold-one',poseOpts:{dx:21,y:23,bend:0},idle:0,spring:false,turn:0});
  a.pose('hold-one',0,.85,{dx:13,y:33,bend:0});
  a.pose('hold-one',.62,1.15,{dx:26,y:6,bend:0});
  a.pose('hold-one',1.65,1.05,{dx:32,y:12,bend:0});
  a.pose('hold-one',2.55,1.28,{dx:17,y:34,bend:0});
  a.pose('hold-one',3.62,1.15,{dx:29,y:9,bend:0});
  a.pose('hold-one',4.6,1.62,{dx:18,y:32,bend:0});
  a.hold(ctx=>{ctx.fillStyle='#cf9855';ctx.fillRect(-5,-22,10,25)},
    {hand:'R',grip:'wrap',anchor:[0,0],rotate:false,at:-10,until:10,name:'generic-token'});
  S.subject(a);
  // Same fixed projection as the analytic proof; 1280/5.1 world height, no camera animation.
  S.cam.set({x:(360-285)/5.1,y:(640-1030)/5.1,h:1280/5.1,rot:0});
};
