// Original Bauhaus composition using native grid/shape primitives; continuous 60Hz geometry.
const ids=['aproximar','erguer','cruzar','atravessar','chegar','sinal'];if(RS.story.beats.map(b=>b.id).join('|')!==ids.join('|'))throw Error('IDs');
const clip=x=>Math.max(0,Math.min(1,x)),E=x=>x*x*(3-2*x),ph=(t,a,b)=>E(clip((t-a)/(b-a)));
const R=1,ground=12,edges=[4,8];
const view={pole:11.25,flagBottom:9.55};
function pose(t){
 const q=Math.max(0,t),u=clip((q-3.2)/4.8);
 // Leave the stop with zero speed, cross fully before the arrival caption.
 const travel=1-(1-u)**3*(1+3*u);
 const x=2+ph(q,0,1.52)+7*travel;
 const bridgeY=15-3*ph(q,1.52,3.2),flag=clip((q-6.45)/3.13);
 return {x,y:ground-R,bridgeY,flag,rotation:(x-2)/R};
}
function frame(g,k){const p=pose(k.t);field(g);
sq(g,0,0,12,.7,C.k);sq(g,.9,2.2,10.2,.06,C.k);
num(g,'A PONTE',1,3.6,76);num(g,'DE FORMAS',1,4.9,76,C.b);
rd(g,10.4,3.6,.65,C.r);tri(g,[[9.75,5.4],[11.05,5.4],[10.4,4.45]],C.y);
for(let i=1;i<=11;i++)sq(g,i,6.1,.025,10.5,'rgba(22,19,15,.1)');
g.save();
sq(g,0,ground,4,1,C.k);sq(g,8,ground,4,1,C.k);
sq(g,4,15.7,4,.5,C.k);sq(g,4.1,12.65,.25,3.15,C.y);sq(g,7.65,12.65,.25,3.15,C.y);
tri(g,[[4.4,15.7],[5.4,15.7],[4.4,14.7]],C.y);tri(g,[[6.6,15.7],[7.6,15.7],[7.6,14.7]],C.y);
const extension=15.7-(p.bridgeY+.7);if(extension>0){sq(g,4.47,p.bridgeY+.7,.52,extension,C.k);sq(g,7.01,p.bridgeY+.7,.52,extension,C.k);sq(g,4.52,p.bridgeY+.7,.26,extension,C.y);sq(g,7.06,p.bridgeY+.7,.26,extension,C.y);}
sq(g,4,p.bridgeY,4,.7,C.b);rule(g,[4,p.bridgeY,4],8);
g.save();g.translate(p.x*G,p.y*G);g.rotate(p.rotation);rd(g,0,0,R,C.r);g.fillStyle=C.w;g.beginPath();g.moveTo(0,0);g.arc(0,0,R*G,-Math.PI/3,Math.PI/3);g.closePath();g.fill();g.strokeStyle=C.k;g.lineWidth=4;g.beginPath();g.arc(0,0,R*G,0,Math.PI*2);g.stroke();rd(g,0,0,.19,C.k);g.restore();
// Arrival sends the yellow marker up the mast while the pennant opens.
const lift=ph(k.t,6.45,8);
if(lift>0)rd(g,view.pole-.54,9.2-2.7*lift,.46*lift,C.y);
rule(g,[view.pole,7-.98*clip((k.t-8)/1.59),5+.98*clip((k.t-8)/1.59),1],7);if(p.flag>0.001){
const wave=clip((k.t-8)/1.59);
g.save();g.translate(0,-.98*wave*G);
tri(g,[[view.pole,7.05],[view.pole-4.25*p.flag,8.3],[view.pole,view.flagBottom]],C.b);tri(g,[[view.pole,7.65],[view.pole-2.1*p.flag,8.3],[view.pole,8.95]],C.y);
g.restore();
// The three original header shapes echo across the open space in the finale.
if(wave>0){
 const bloom=ph(k.t,8,9.59);
 const x=4.15+1.65*bloom;
 const size=ph(k.t,8,8.45);
 g.save();g.translate(x*G,7.7*G);g.scale(size,size);g.translate(-x*G,-7.7*G);
 rd(g,x,7.7,.64,C.r);
 sq(g,x-1.65,7.15,1.1,1.1,C.b);
 tri(g,[[x-3.45,8.25],[x-2.2,8.25],[x-2.825,7.05]],C.y);
 g.restore();
}
}
g.restore();
sq(g,1,17.1,10,.1,C.k);sq(g,1,17.1,10*clip((p.x-2)/8),.1,C.r);
for(let i=0;i<3;i++){const xx=4.1+i*1.9;let active=[k.t>=1.52,k.t>=3.2,k.t>=6.45][i];sq(g,xx,17.48,1.4,.48,active?[C.r,C.b,C.y][i]:C.w);}
}
RS.cues=()=>[];RS.define({scenes:ids.map(()=>frame),transition:'cut',transDur:0,caption:{y:1116,size:47,weight:900,mode:'line',color:C.k,key:C.r},sound:{}});
if(globalThis.NZ_BAUHAUS_TEST)globalThis.NZ_BAUHAUS_TEST={pose,R,ground,edges,view};

