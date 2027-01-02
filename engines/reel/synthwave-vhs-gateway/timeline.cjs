'use strict';
const N=540,FPS=60,profiles=['direita','esquerda'];
function state(i,profile){
 if(!Number.isInteger(i)||i<0||i>=N||!profiles.includes(profile))throw Error('closed state');
 const p=i/(N-1),x=profile==='direita'?116+488*p:604-488*p;
 const foot=730-0.23*(x-360),w=188,h=166,y=foot-h/2;
 return {x,y,foot,w,h,slope:-.23,t:i/FPS};
}
function corners(q){return [[q.x-q.w/2,q.foot-q.h+q.slope*(-q.w/2)],[q.x+q.w/2,q.foot-q.h+q.slope*(q.w/2)],[q.x+q.w/2,q.foot+q.slope*(q.w/2)],[q.x-q.w/2,q.foot+q.slope*(-q.w/2)]];}
module.exports={state,corners,N,FPS,profiles};
