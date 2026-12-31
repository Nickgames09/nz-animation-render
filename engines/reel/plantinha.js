// NZ generic chalkboard test; original plant diagrams. Pinned chalk helpers supply textured strokes/board.
const ids=['pergunta','semente','agua','raiz','broto','esquema'];
if(RS.story.beats.map(b=>b.id).join('|')!==ids.join('|'))throw Error('brief divergente');
const q=(t,a,b)=>seg(t,a,b);let t;
const soil=(x,y,begin,end)=>{ch([[x-106,y],[x-49,y-5],[x+17,y+4],[x+104,y-1]],q(t,begin,end),C.w,4,31);};
const drop=(x,y,a,b)=>ch(closed([[x,y-24],[x-13,y-4],[x-9,y+12],[x,y+17],[x+10,y+9],[x+13,y-4]]),q(t,a,b),C.b,5,27);
const scene=draw((g,k)=>{t=k.t;
write('COMO NASCE',60,115,49,q(t,0,.58),C.w);write('UMA PLANTINHA?',60,184,53,q(t,.26,.95),C.y);ch([[58,209],[654,210]],q(t,0,1.1),C.y,5,5);
write('1. SEMENTE',362,325,34,q(t,1.1,1.75),C.y);write('absorve água',362,378,28,q(t,1.38,2.35),C.b);
soil(185,439,.78,1.23);ch(ring(176,389,60,35),q(t,1.04,1.83),C.w,7,10);ch([[129,390],[157,376],[188,383],[222,404]],q(t,1.52,2.18),C.r,5,20);
drop(126,277,1.32,1.94);drop(175,254,1.55,2.25);drop(222,288,1.76,2.50);arrow(183,303,180,341,q(t,2.18,2.92),C.b,5);ch([[60,476],[660,476]],q(t,2.6,3.12),C.w,3,52);
write('2. RAIZ',362,577,35,q(t,3.0,3.7),C.y);write('absorve água',362,631,28,q(t,3.5,4.35),C.b);write('e sais minerais',362,671,25,q(t,4.05,4.95),C.b);
soil(185,637,3.02,3.45);ch(ring(176,603,47,26),q(t,3.15,3.64),C.w,6,61);ch([[181,607],[190,644],[182,678],[200,714],[191,752]],q(t,3.52,4.88),GREEN,7,63);
ch([[183,674],[155,693],[131,714]],q(t,4.19,4.9),GREEN,5,64);ch([[196,707],[226,719],[247,735]],q(t,4.53,5.23),GREEN,5,65);ch([[175,605],[160,569],[166,535]],q(t,4.62,5.42),GREEN,6,74);ch([[60,790],[660,790]],q(t,5.25,5.65),C.w,3,72);
write('3. BROTO',362,900,35,q(t,5.55,6.2),C.y);write('cresce para',362,952,28,q(t,6.0,6.8),GREEN);write('a luz',362,992,28,q(t,6.65,7.3),GREEN);
soil(185,1085,5.7,6.25);ch([[187,1084],[185,1010],[194,936],[180,866]],q(t,5.88,7.03),GREEN,8,81);
ch(closed([[191,962],[227,907],[282,910],[265,948],[191,962]]),q(t,6.52,7.5),GREEN,6,83);ch([[191,962],[253,924]],q(t,7.02,7.66),GREEN,4,85);
ch(closed([[185,1007],[141,953],[90,961],[122,998],[185,1007]]),q(t,6.83,7.86),GREEN,6,84);ch([[185,1007],[121,974]],q(t,7.45,8.02),GREEN,4,86);
ch([[186,1085],[189,1128],[168,1161]],q(t,7.36,8.03),GREEN,5,87);ch([[189,1128],[223,1146]],q(t,7.62,8.19),GREEN,5,88);
arrow(308,1037,308,861,q(t,8.05,8.99),C.y,6);write('Esquema simplificado',360,1214,23,q(t,8.15,9),C.w,{align:'center'});
});


let stage,stageG;
function camera(t){const p=clamp(t*60/539),z=1+.10*Math.sin(Math.PI*p)+.02*p;return{x:(720-720*z)*.5+4*Math.sin(2*Math.PI*p),y:(1280-1280*z)*(.05+.9*p),z}}
function frame(g,k){
 stageG.setTransform(1,0,0,1,0,0);stageG.globalAlpha=1;stageG.globalCompositeOperation='source-over';stageG.clearRect(0,0,720,1280);scene(stageG,k);
 const a=camera(k.t);g.drawImage(stage,a.x,a.y,720*a.z,1280*a.z)
}
RS.cues=()=>[];RS.define({init(){stage=RS.mk(720,1280);stageG=stage.getContext('2d')},scenes:ids.map(()=>frame),transition:'cut',transDur:0,caption:()=>{},sound:{}});
if(globalThis.NZ_CHALK_TEST)globalThis.NZ_CHALK_TEST={camera,ids};
