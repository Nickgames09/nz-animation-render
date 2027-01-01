const assert=require('node:assert/strict');
function verifyStates(states,params){
 assert.equal(states.length,540);const {angle0,damping,length}=params;assert.ok(Number.isFinite(angle0)&&angle0>=.48&&angle0<=.54&&Number.isFinite(damping)&&damping>=.10&&damping<=.12&&Number.isInteger(length)&&length>=390&&length<=410);
 const w=3.05,d=Math.sqrt(w*w-damping*damping),E=q=>.5*q.v*q.v+.5*w*w*q.a*q.a;
 let bbox=[Infinity,Infinity,-Infinity,-Infinity],maxDerivativeError=0;
 for(let i=0;i<540;i++){
 const t=i/60,q=states[i];assert.equal(Object.keys(q).sort().join(','),'a,t,v,x,y');assert.ok(Object.values(q).every(Number.isFinite));assert.ok(Math.abs(q.t-t)<1e-10);
 const a=angle0*Math.exp(-damping*t)*(Math.cos(d*t)+damping/d*Math.sin(d*t)),v=-angle0*Math.exp(-damping*t)*(w*w/d)*Math.sin(d*t);
 assert.ok(Math.abs(q.a-a)<1e-10&&Math.abs(q.v-v)<1e-10&&Math.abs(q.a)<=angle0+1e-12);
 assert.ok(Math.abs(q.x-(360+length*Math.sin(q.a)))<1e-8&&Math.abs(q.y-(348+length*Math.cos(q.a)))<1e-8&&Math.abs(Math.hypot(q.x-360,q.y-348)-length)<1e-8);
 if(i)assert.ok(E(q)<=E(states[i-1])+1e-10);
 if(i>0&&i<539){const err=Math.abs((states[i+1].a-states[i-1].a)*30-q.v);maxDerivativeError=Math.max(maxDerivativeError,err);assert.ok(err<.001)}
 for(const x of [-54,54])for(const y of [length-126,length+126]){const X=360+x*Math.cos(q.a)+y*Math.sin(q.a),Y=348-x*Math.sin(q.a)+y*Math.cos(q.a);assert.ok(X>0&&X<720&&Y>275&&Y<960);bbox=[Math.min(bbox[0],X),Math.min(bbox[1],Y),Math.max(bbox[2],X),Math.max(bbox[3],Y)]}
 }
 const residual=E(states[539])/E(states[0]);assert.ok(residual<.2);
 return {samples:540,params,bbox,energy_fraction:residual,max_derivative_error:maxDerivativeError};
}
module.exports={verifyStates};
