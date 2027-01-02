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
 const keys={aproximar:[{x:-75,y:-83,h:245,rot:-.4},{x:-9,y:-85,h:225,rot:0}],hesitar:[{x:-9,y:-98,h:220,rot:0},{x:-2,y:-95,h:206,rot:.4}],puxar:[{x:-4,y:-96,h:201,rot:.4},{x:-9,y:-94,h:198,rot:-.4}],abrir:[{x:5,y:-102,h:255,rot:0},{x:8,y:-106,h:340,rot:.4}]}[phase];
 if(!keys)throw Error('Fase da alavanca desconhecida');
 const k=ease(clamp(t/dur));return Object.fromEntries(Object.keys(keys[0]).map(key=>[key,keys[0][key]+(keys[1][key]-keys[0][key])*k]));
}
function line(c,x,y,ex,ey,width,fill){c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.lineWidth=width;c.lineCap='round';c.strokeStyle=fill;c.stroke()}
function shaft(c,x,y,ex,ey){line(c,x,y,ex,ey,9,'#27282a');line(c,x,y,ex,ey,5,'#915a3b');line(c,x-1,y-1,ex-1,ey-1,1.8,'#c49a69')}
function handle(c,span=18){line(c,-span/2-4,0,span/2+4,0,8,'#252629');line(c,-span/2-3,-.5,span/2+3,-.5,5,'#b28453');for(let i=-1;i<=1;i++)line(c,i*4,-2,i*4+.8,2,1,'#6b4535')}
// Same four-phase story/hinge/gate; only actual contact continuity and release are refined.
export const CONTACT=Object.freeze({touch:2.27,release:.18,releaseUntil:.43});
export const attachedAt=(phase,t)=>phase==='puxar'||phase==='hesitar'&&t>=CONTACT.touch||phase==='abrir'&&t<CONTACT.release;
function poseTarget(A,t,dur,phase,at=t-1/30,blend=1/30){
 A.pose('hold-both',at,blend,leverPose(A,A.frame(t),leverState(phase,t,dur)));
}
export function leverBody(S,p,A){
 const matrices=new WeakMap();
 const phase=p.alavanca;
 const stand=(c,t)=>{
  matrices.set(c,{m:c.getTransform(),t});
  c.save();c.fillStyle='#272b2b';c.beginPath();c.roundRect(PIVOT.x-16,-7,32,9,3);c.fill();
  c.fillStyle='#667269';c.strokeStyle='#292d2b';c.lineWidth=2.5;c.beginPath();c.roundRect(PIVOT.x-8,-54,16,50,4);c.fill();c.stroke();
  c.beginPath();c.arc(PIVOT.x,PIVOT.y,9,0,2*Math.PI);c.fillStyle='#42352c';c.fill();c.stroke();
  c.beginPath();c.arc(PIVOT.x,PIVOT.y,3.5,0,2*Math.PI);c.fillStyle='#d2a56d';c.fill();
  if(!attachedAt(phase,t)){const s=leverState(phase,t,S.dur);shaft(c,PIVOT.x,PIVOT.y,s.x,s.y);c.translate(s.x,s.y);handle(c)}
  c.restore();
 };
 S.draw(stand,{depth:.9999});
 if(phase==='aproximar')return;
 const holdOpts={hand:'both',grip:'wrap',anchors:[[-9,0],[9,0]],name:'alavanca',box:[-14,-5,14,5],ha:180};
 if(phase==='hesitar')holdOpts.at=1.88;
 if(phase==='abrir')holdOpts.until=CONTACT.releaseUntil;
 A.hold((c,t,info)=>{
   // Native prop placement remains parented to actual hand grips only during actual contact.
   if(!attachedAt(phase,t))return;
   const m=matrices.get(c);
   if(m&&Math.abs(m.t-t)<1e-5){const world=m.m.transformPoint({x:PIVOT.x,y:PIVOT.y});const q=c.getTransform().inverse().transformPoint(world);shaft(c,q.x,q.y,0,0);}
   handle(c,info.span||18);
 },holdOpts);
 if(phase==='hesitar'){
   // Preserve original reach/hesitation. Finish the original two-hand grasp before the cut.
   poseTarget(A,CONTACT.touch,S.dur,phase,1.92,.33);
   for(let n=Math.ceil(CONTACT.touch*30);n<p.frames;n++){let t=n/30;poseTarget(A,t,S.dur,phase)}
 }else if(phase==='puxar'){
   // A plain native easing curve with continuous frame targets; no spring overshoot on a fixed grip.
   for(let n=0;n<p.frames;n++){const t=n/30;poseTarget(A,t,S.dur,phase);}
 }else if(phase==='abrir'){
   // Carry the previous grip over the cut, then open/release over 0.43 s. The stone gate still follows leverState.
   for(let n=0;n<=Math.ceil(CONTACT.release*30);n++){let t=n/30;poseTarget(A,t,S.dur,phase)}
   A.pose('down',CONTACT.release,.43,{});
 }
}
// Match the native runtime transform at depth=1; headBox is the real posed rig.
export function screenPoint(cam,x,y,W,H){
 const a=(cam.rot||0)*Math.PI/180,k=H/cam.h,dx=x-cam.x,dy=y-cam.y;
 return [W*.5+k*(dx*Math.cos(a)-dy*Math.sin(a)),H*.5+k*(dx*Math.sin(a)+dy*Math.cos(a))];
}
export function nickAnchorLayout(head,cam,W,H){
 const corners=[screenPoint(cam,head.x0,head.y0,W,H),screenPoint(cam,head.x1,head.y0,W,H),screenPoint(cam,head.x0,head.y1,W,H),screenPoint(cam,head.x1,head.y1,W,H)];
 const minX=Math.min(...corners.map(q=>q[0])),maxX=Math.max(...corners.map(q=>q[0])),minY=Math.min(...corners.map(q=>q[1]));
 const w=W*.26,h=H*.034,gap=H*.008;
 const x=Math.max(W*.06,Math.min(W*.94-w,(minX+maxX-w)/2)),y=minY-gap-h;
 // Prefer above head. If head is already at the upper safe boundary, put label beside it.
 const inside=y>=H*.06;
 const sideX=maxX+w+gap<W*.94?maxX+gap:minX-w-gap;
 return {x:inside?x:Math.max(W*.06,Math.min(W*.94-w,sideX)),y:inside?y:Math.max(H*.06,minY),w,h,head:{minX,maxX,minY},above:inside};
}
// Event-only, contextual HUD. Keep the approved name/level anchor; no fixed upper XP panel or progress bar.
const boxOverlap=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;
function projectBox(cam,x0,y0,x1,y1,W,H,pad=0){
 const q=[[x0,y0],[x1,y0],[x0,y1],[x1,y1]].map(([x,y])=>screenPoint(cam,x,y,W,H));
 const xs=q.map(v=>v[0]),ys=q.map(v=>v[1]),x=Math.min(...xs)-pad,y=Math.min(...ys)-pad;
 return {x,y,w:Math.max(...xs)+pad-x,h:Math.max(...ys)+pad-y};
}
export function leverHudLayout(A,cam,W,H,phase,t,dur){
 const s=leverState(phase,t,dur),tag=nickAnchorLayout(A.headBox(t),cam,W,H);
 // Reward only after the gate has opened; no continuous 0-XP message. Caption remains untouched.
 if(phase!=='abrir'||s.gate<.9)return {tag,reward:null};
 const F=A.frame(t),B=F.B,head=A.headBox(t),scale=A.scale;
 const cx=A.x+F.mx+F.sway*.5+F.tremble*.6;
 // Opening/release completed before this event. Conservative bound of standing torso, lowered arms, boots.
 const half=(Math.max(B.sw,B.hw)+Math.max(B.ua,B.fa)*.4+10)*scale;
 const obstacles=[
  projectBox(cam,Math.min(head.x0,cx-half),Math.min(head.y0,A.y-170*scale),Math.max(head.x1,cx+half),A.y+3*scale,W,H,12),
  projectBox(cam,Math.min(PIVOT.x,s.x-14)-6,Math.min(PIVOT.y,s.y)-6,Math.max(PIVOT.x,s.x+14)+6,1,W,H,12),
  {...tag,x:tag.x-9,y:tag.y-9,w:tag.w+18,h:tag.h+18}
 ];
 const anchor=screenPoint(cam,82,-145,W,H);
 const layouts=[
  {w:W*.29,h:H*.078,lines:['+20 XP','ÁREA LIBERADA'],fonts:[53,38]},
  // Narrow contextual alternative preserves readable font sizes by wrapping, not shrinking.
  {w:W*.215,h:H*.102,lines:['+20 XP','ÁREA','LIBERADA'],fonts:[53,38,38]}
 ];
 for(const l of layouts){
  const upper=H*.45-l.h-12;
  const yy=Math.max(H*.18,Math.min(upper,anchor[1]-l.h*.5));
  const candidates=[
   {x:Math.max(W*.06,Math.min(W*.94-l.w,anchor[0]-l.w*.5)),y:yy},
   {x:W*.94-l.w,y:yy},{x:W*.06,y:yy},
   {x:W*.94-l.w,y:H*.18},{x:W*.06,y:H*.18},
   {x:W*.86-l.w,y:H*.49},{x:W*.06,y:H*.49}
  ];
  for(const p of candidates){
   const q={...p,...l};const r=q.y+q.h>H*.45?W*.86:W*.94;
   if(q.x<W*.06||q.x+q.w>r+1e-6||q.y<H*.17||q.y+q.h>H*.72||obstacles.some(o=>boxOverlap(q,o)))continue;
   return {tag,reward:q};
  }
 }
 throw Error('NZ alavanca: recompensa contextual sem área segura');
}
export function drawLeverHud(c,t,dur,phase,W,H,A,cam){
 const {tag,reward}=leverHudLayout(A,cam,W,H,phase,t,dur);
 c.save();c.strokeStyle='#95b195';c.fillStyle='#222e2bea';c.lineWidth=3;
 c.beginPath();c.roundRect(tag.x,tag.y,tag.w,tag.h,12);c.fill();c.stroke();
 c.textAlign='center';c.textBaseline='middle';c.font='43px ToonHead';c.fillStyle='#fff7da';
 c.fillText('NICK · NV.1',tag.x+tag.w/2,tag.y+tag.h/2,tag.w-14);
 if(reward){
  const {x,y,w,h,lines,fonts}=reward;
  // Single event notification next to the stone gate; no bar, no repeated class/panel.
  c.fillStyle='#202b2ae6';c.beginPath();c.roundRect(x,y,w,h,16);c.fill();c.stroke();
  for(let i=0;i<lines.length;i++){
   c.font=fonts[i]+'px ToonHead';c.fillStyle=i===0?'#ffda77':'#fff8da';
   c.fillText(lines[i],x+w/2,y+h*(i+.5)/lines.length,w-16);
  }
 }
 c.restore();
}
