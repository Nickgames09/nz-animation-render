// NZ closed acting profiles; historical Lima drawing, regador and garden retained.
const P=RS.story.cartoon,ids=['observar','pegar','agir','posicionar','soltar','finalizar'];if(RS.story.beats.map(b=>b.id).join('|')!==ids.join('|'))throw Error('brief mismatch');
const CFG={guardar:{dx:110,back:0,dropY:775.5,tilt:false,shelf:true},examinar:{dx:0,back:0,dropY:805.5,tilt:true,shelf:false},transportar:{dx:135,back:-66,dropY:805.5,tilt:false,shelf:false}}[P.acao];if(!CFG)throw Error('unknown closed route');
const X0=160,CARRY=680,FLOOR=805.5,ANKLE=GROUND-27.5,ARM=[63,61],LEG=[64,63],GRIP=[-104.25,-12.25]; // true cubic at t=.5
const s=(t,a,b)=>smooth(t,a,b),mix=(a,b,u)=>[lerp(a[0],b[0],u),lerp(a[1],b[1],u)],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function ik(a,b,la,lb,side){const d=dist(a,b);if(!(d>Math.abs(la-lb)+.01&&d<la+lb-.01))throw Error('IK out of reach '+d.toFixed(3));const ux=(b[0]-a[0])/d,uy=(b[1]-a[1])/d,m=(la*la-lb*lb+d*d)/(2*d),n=Math.sqrt(Math.max(0,la*la-m*m))*side;return[a[0]+ux*m-uy*n,a[1]+uy*m+ux*n]}
function gait(t,begin,end,origin,dx){const steps=dx<0?4:8,u=s(t,begin,end),p=u*steps,phase=Math.min(steps-1,Math.floor(p)),f=p-phase;let feet=[];for(let j=0;j<2;j++){let anchor=origin+(j?48:-48),y=ANKLE,planted=true;for(let k=j;k<steps;k+=2){if(k<phase||(u===1)){anchor+=2*dx/steps;}else if(k===phase){const q=f*f*(3-2*f);anchor+=2*dx/steps*q;y-=21*Math.sin(Math.PI*f);planted=f<1e-9||f>1-1e-9;} }feet.push({point:[anchor,y],planted:dx===0?true:planted});}if(dx===0)feet=feet.map((o,j)=>({point:[origin+(j?48:-48),ANKLE],planted:true}));return{x:origin+dx*u,feet,bob:dx?3*Math.sin(Math.PI*(p%1)):0}}
function motion(t){
 const approach=s(t,1.12,2.15),rise=s(t,2.3,3.2),lower=s(t,5.32,6.55),release=s(t,6.55,6.98),stand=s(t,6.98,7.35),walk=gait(t,3.2,5.32,X0,CFG.dx),returnWalk=gait(t,7.35,8.3,X0+CFG.dx,CFG.back),back=t>=7.35;
 const bx=back?returnWalk.x:walk.x,feet=back?returnWalk.feet:walk.feet,crouch=approach*(1-rise)+(CFG.shelf?.54:1)*lower*(1-stand),by=661+45*crouch+(back?returnWalk.bob:walk.bob),celebrate=s(t,8.10,9.10);
 let angle=CFG.tilt? .35*Math.sin(2*Math.PI*s(t,3.24,5.22)):0;const canX=X0+220+CFG.dx*s(t,3.2,5.32),canY=lerp(lerp(FLOOR,CARRY,rise),CFG.dropY,lower),can=[canX,canY],handle=transform(GRIP,can,angle),spout=transform([109,-29],can,angle);
 const shoulder=[bx+68,by-20],free=[bx+90,by+45],reach=s(t,1.45,2.3),wave=[bx+142,by-66+14*Math.sin(t*8)],grasp=mix(free,handle,reach),ungrasp=mix(grasp,free,release),hand=mix(ungrasp,wave,celebrate),elbow=ik(shoulder,hand,...ARM,+1);
 const leftS=[bx-65,by-17],leftH=[bx-91-8*celebrate,by+54-106*celebrate+7*Math.sin(t*5)*celebrate],leftE=ik(leftS,leftH,...ARM,-1);
 const legs=feet.map((f,j)=>{const side=j?1:-1,hip=[bx+side*39,by+66],knee=ik(hip,f.point,...LEG,side>0?-1:1);return{side,hip,knee,foot:f.point,planted:f.planted}});
 const headTilt=.085*Math.sin(Math.PI*clamp(t/1.12))+.033*Math.sin(t*2.4)*s(t,1.12,1.7),grip=t>=2.3&&t<=6.55,cam=1+.018*s(t,1.25,3.4)-.018*s(t,6.35,8.55);return {bx,by,crouch,celebrate,headTilt,can,angle,handle,spout,shoulder,elbow,hand,leftS,leftE,leftH,legs,grip,cam,water:0,lift:rise,release,action:P.acao};
}
function support(g,m,t){
 // Station is separate from actual body of prop and never touches the actor.
 if(CFG.shelf){const x=448,y=835,w=195;shape(g,roundPath(x,y,w,17,6),'#a67a4f',7);for(const q of [x+17,x+w-36])shape(g,roundPath(q,y+16,18,14,4),'#805936',5);}
 else {const x=X0+220+CFG.dx;ellipse(g,x,GROUND+4,61,7,'#82b75b',3);}
 // original starting location indicated subtly, no extra props or pseudo-contact.
 if(CFG.dx)ellipse(g,X0+220,GROUND+4,61,7,'#92c879',3);
}
function frame(g,k){const t=k.t,m=motion(t);backdrop(g,t);g.save();g.translate(360,640);g.scale(m.cam,m.cam);g.translate(-360,-640);support(g,m,t);
 g.save();g.globalAlpha=.20;ellipse(g,m.bx,GROUND+3,93,16,'#355645',1);ellipse(g,m.can[0],GROUND-4,46,11,'#355645',1);g.restore();
 heroBody(g,m,t);watering(g,m.can,m.angle,t);limb(g,m.shoulder,m.elbow,m.hand,26,SLEEVE);ellipse(g,...m.hand,19,18,SKIN,6);
 g.restore();}
RS.cues=()=>[];RS.define({init(){},scenes:ids.map(()=>frame),transition:'cut',transDur:0,caption:{font:F,size:48,weight:800,y:1042,color:'#fff',hi:C.yellow,stroke:INK,sw:10,maxw:620},sound:{}});globalThis.nzCartoonState=motion;
