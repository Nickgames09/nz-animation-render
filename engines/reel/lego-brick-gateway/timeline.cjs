const FPS=60,N=540, H=.6,P=.5;
const clamp=n=>Math.max(0,Math.min(1,n)),ease=n=>{n=clamp(n);return n*n*(3-2*n)},rnd=n=>Math.round(n*1e8)/1e8;
function setup(key){
 if(!['ponte-estreita','ponte-larga'].includes(key))throw Error('closed bridge preset');
 const span=key==='ponte-estreita'?1.5:2,beam=key==='ponte-estreita'?8:10,parts=[];
 for(let l=0;l<3;l++)for(const x of [-span,span])parts.push({a:2,b:4,h:H,x,z:0,y:H*(l+.5),color:l===0?'#1463b8':l===1?'#f2f1ea':'#cf1f22',supports:l?[parts.length-2]:[]});
 parts.push({a:beam,b:4,h:H,x:0,z:0,y:2.1,color:'#f6c518',supports:[4,5]});
 for(const x of [-span,span])parts.push({a:2,b:2,h:H,x,z:0,y:2.7,color:'#1463b8',supports:[6]});
 return parts.map((p,i)=>({...p,i,start:i*.88,fall:.76,bounce:.11}));
}
function state(key,t){
 const bounded=clamp(t/9)*9,parts=setup(key).map(p=>{
  const age=bounded-p.start,q=clamp(age/p.fall),r=clamp((age-p.fall)/p.bounce);
  const dy=9.3*(1-q*q)+.11*Math.sin(Math.PI*r)*(1-r);
  return {...p,visible:age>=-1e-9,settled:age>=p.fall+p.bounce-1e-9,cy:rnd(p.y+Math.max(0,dy))};
 });
 // Continuous inspection around the physical assembly, with a gentle push after the first landing.
 const yaw=.67+bounded*.067+(key==='ponte-larga'?.11:0),radius=17.5-.14*bounded,cy=6.1+.065*bounded;
 return {parts,camera:[rnd(Math.sin(yaw)*radius),rnd(cy),rnd(Math.cos(yaw)*radius)],target:[0,1.65,0],fov:35};
}
module.exports={setup,state,FPS,N,H,P};
