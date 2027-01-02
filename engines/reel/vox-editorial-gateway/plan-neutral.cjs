'use strict';
const profiles={simples:{count:1,direction:1,period:4.5},duplo:{count:2,direction:-1,period:5.2}};
function preset(p){if(!p||Object.getPrototypeOf(p)!==Object.prototype||Object.keys(p).length!==1||!Object.hasOwn(profiles,p.perfil))throw Error('closed preset');return {...profiles[p.perfil]};}
function nativeState(t,c){if(!Number.isFinite(t)||t<0||t>=9)throw Error('time');const R=175,r=68,cx=360,cy=650,a=c.direction*t*2*Math.PI/c.period+.22;return {t,R,r,cx,cy,items:Array.from({length:c.count},(_,i)=>{const q=a+i*Math.PI;return {x:cx+R*Math.cos(q),y:cy+R*Math.sin(q),angle:q}})};}
module.exports={preset,nativeState};
