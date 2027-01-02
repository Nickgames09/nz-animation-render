'use strict';
const N=540,FPS=60,profiles=['avanco','retorno'],R=x=>Number(x.toFixed(9));
function state(i,profile){
 if(!Number.isInteger(i)||i<0||i>=N||!profiles.includes(profile))throw Error('closed state');
 const p=i/(N-1),sg=profile==='avanco'?1:-1,z=R(sg*(-2.6+5.2*p)),x=R(.38*Math.sin(p*Math.PI*2)),yaw=R(sg*(-.22+1.35*p)),az=.53+.12*Math.sin(p*Math.PI*2);
 const camera=[R(x+6.2*Math.sin(az)),R(3.45+.16*Math.sin(p*3.1)),R(z+6.2*Math.cos(az))];
 const target=[x,R(.88+.08*Math.sin(p*2.1)),R(z+.08)];
 return {i,x,z,yaw,camera,target};
}
module.exports={state,N,FPS,profiles};
