// Opt-in mechanical interaction on the original Toon-POV rig. No external assets or video models.
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>x*x*(3-2*x);
export const PIVOT=Object.freeze({x:12,y:-54});
export const LENGTH=58;
const A0=-.23,A1=-.90;
export function leverState(phase,t,dur){
  const u=clamp(t/dur);
  // Resistance: first preload, then a slow pull, then a mechanical release.
  const progress=phase==='puxar'?ease(clamp((u-.08)/.84)):phase==='abrir'?1:0;
  const a=A0+(A1-A0)*progress;
  const gate=phase==='abrir'?ease(clamp((u-.04)/.73)):0;
  return {x:PIVOT.x+LENGTH*Math.sin(a),y:PIVOT.y-LENGTH*Math.cos(a),a,progress,gate};
}
export function leverPose(A,F,target){
  const hs=F.B.hs,s=A.scale,mirror=F.mirror?-1:1;
  const ox=A.x+F.mx+F.sway*.5+F.tremble*.6,oy=A.y+F.my;
  return {w:9,x:(target.x-ox)*mirror/(s*hs)-12*Math.sin(F.phi),y:((target.y-oy)/s-F.B.shJ)/hs,ha:180,bend:0,hand:'grip'};
}
export function leverCamera(phase,t,dur){
 const keys={aproximar:[{x:-75,y:-83,h:245,rot:-.4},{x:-9,y:-85,h:225,rot:0}],hesitar:[{x:-9,y:-90,h:220,rot:0},{x:-2,y:-87,h:206,rot:.4}],puxar:[{x:-4,y:-88,h:201,rot:.4},{x:-9,y:-86,h:198,rot:-.4}],abrir:[{x:18,y:-102,h:226,rot:0},{x:37,y:-106,h:317,rot:.4}]}[phase];
 if(!keys)throw Error('Fase da alavanca desconhecida');
 const k=ease(clamp(t/dur));return Object.fromEntries(Object.keys(keys[0]).map(key=>[key,keys[0][key]+(keys[1][key]-keys[0][key])*k]));
}
function line(c,x,y,ex,ey,width,fill){c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.lineWidth=width;c.lineCap='round';c.strokeStyle=fill;c.stroke()}
function shaft(c,x,y,ex,ey){line(c,x,y,ex,ey,9,'#27282a');line(c,x,y,ex,ey,5,'#915a3b');line(c,x-1,y-1,ex-1,ey-1,1.8,'#c49a69')}
function handle(c,span=18){line(c,-span/2-4,0,span/2+4,0,8,'#252629');line(c,-span/2-3,-.5,span/2+3,-.5,5,'#b28453');for(let i=-1;i<=1;i++)line(c,i*4,-2,i*4+.8,2,1,'#6b4535')}
export function leverBody(S,p,A){
 // Register at the same depth as the rig. Camera transform is captured for the actual rendered context.
 const matrices=new WeakMap();
 // stage registration happens before S.char; this layer can be registered before actor creation via callback below.
 const stand=(c,t)=>{
  matrices.set(c,{m:c.getTransform(),t});
  c.save();c.fillStyle='#272b2b';c.beginPath();c.roundRect(PIVOT.x-16,-7,32,9,3);c.fill();c.fillStyle='#667269';c.strokeStyle='#292d2b';c.lineWidth=2.5;c.beginPath();c.roundRect(PIVOT.x-8,-54,16,50,4);c.fill();c.stroke();c.beginPath();c.arc(PIVOT.x,PIVOT.y,9,0,2*Math.PI);c.fillStyle='#42352c';c.fill();c.stroke();c.beginPath();c.arc(PIVOT.x,PIVOT.y,3.5,0,2*Math.PI);c.fillStyle='#d2a56d';c.fill();
  if(p.alavanca!=='puxar'){const s=leverState(p.alavanca,t,S.dur);shaft(c,PIVOT.x,PIVOT.y,s.x,s.y);c.translate(s.x,s.y);handle(c)}
  c.restore();
 };
 S.draw(stand,{depth:.9999});
 if(p.alavanca!=='puxar')return;
 // Native hold-both rig aligns the grip to the moving handle; compute target every native frame.
 for(let i=0;i<p.frames;i++){const t=i/30;A.pose('hold-both',t,.001,leverPose(A,A.frame(t),leverState('puxar',t,S.dur)));}
 A.hold((c,t,info)=>{
   const m=matrices.get(c);
   // The shaft is anchored to the fixed hinge, rather than translated with the character.
   // Layout probes use an independent context; they measure the actual handle only.
   if(m&&Math.abs(m.t-t)<1e-5){const world=m.m.transformPoint({x:PIVOT.x,y:PIVOT.y});const q=c.getTransform().inverse().transformPoint(world);shaft(c,q.x,q.y,0,0);}
   handle(c,info.span||18);
 },{hand:'both',grip:'wrap',anchors:[[-9,0],[9,0]],name:'alavanca',box:[-14,-5,14,5],ha:180});
}
export function drawLeverHud(c,t,dur,phase,W,H){
 const s=leverState(phase,t,dur),x=W*.082,y=H*.069,w=W*.27,h=H*.068;
 c.save();c.strokeStyle='#8fae80';c.fillStyle='#202b2aee';c.lineWidth=4;c.beginPath();c.roundRect(x,y,w,h,17);c.fill();c.stroke();c.textAlign='left';c.textBaseline='middle';c.font='47px ToonHead';c.fillStyle='#fff8da';c.fillText('NV. 1',x+18,y+36);c.font='34px ToonHead';c.fillStyle='#d5e1c0';c.fillText(`${Math.round(20*s.gate)} / 100 XP`,x+18,y+75);c.fillStyle='#53614e';c.fillRect(x+18,y+h-25,w-36,12);c.fillStyle='#fac85a';c.fillRect(x+18,y+h-25,(w-36)*.2*s.gate,12);
 if(phase==='abrir'&&s.gate>.42){c.textAlign='center';c.font='54px ToonHead';c.fillStyle='#fff4cd';c.strokeStyle='#20211f';c.lineWidth=9;const text='+20 XP';c.strokeText(text,W*.5,H*.23);c.fillText(text,W*.5,H*.23);c.font='46px ToonHead';c.strokeText('ÁREA DESBLOQUEADA',W*.5,H*.28);c.fillText('ÁREA DESBLOQUEADA',W*.5,H*.28);}
 c.restore();
}
