const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,q)=>a+(b-a)*q;
const smooth=x=>{const v=clamp(x);return v*v*v*(v*(6*v-15)+10)};
function ik(a,b,L,M,side){
 const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);
 if(d>=L+M||d<=Math.abs(L-M))throw Error("unreachable joint");
 const x=dx/d,y=dy/d,l=(L*L-M*M+d*d)/(2*d),h=Math.sqrt(Math.max(0,L*L-l*l));
 return {a,b,e:[a[0]+x*l-side*y*h,a[1]+y*l+side*x*h],L,M};
}
function bez(a,b,c,d,t){const q=1-t;return q*q*q*a+3*q*q*t*b+3*q*t*t*c+t*t*t*d;}
function state(t){
 if(!Number.isFinite(t)||t<0||t>=8)throw Error("invalid t");
 const u=clamp((t-1.05)/4),d=5.8*smooth(u),x=-3.2+d,blend=smooth((t-1.05)/.45)*(1-smooth((t-4.60)/.45));
 const stride=1.35,stancePortion=.58,bob=.06*Math.sin(d/stride*Math.PI*2)**2*blend;
 const feet=[0,.5].map((offset,j)=>{const z=d/stride+offset,phase=z-Math.floor(z),stance=phase<stancePortion,q=clamp((phase-stancePortion)/(1-stancePortion)),local=.36*stride-phase*stride+(stance?0:stride*smooth(q)),lift=stance?0:.24*Math.sin(Math.PI*q);return {x:mix(j===0?-.24:.24,local,blend),y:.08+blend*lift,stance:stance||blend===0};});
 const legs=[0,1].map(j=>ik([j===0?-.15:.15,1.35+bob],[feet[j].x,feet[j].y],.78,.76,j===0?-1:1));
 const swing=.24*Math.sin(d/stride*2*Math.PI)*blend;
 const catchPrep=smooth((t-4.25)/.8),place=smooth((t-5.05)/1.15),release=smooth((t-6.2)/.6);
 const rightBase=[.56+swing,1.54+bob],reach=[mix(rightBase[0],.72,catchPrep),mix(rightBase[1],2.42,catchPrep)];
 const right=[mix(mix(reach[0],.03,place),.54,release),mix(mix(reach[1],2.77,place),1.55,release)];
 const left=[-.55-swing,1.54+bob+.18*smooth((t-6.55)/.6)*Math.sin((t-6.55)*5)];
 const hands=[left,right],arms=[0,1].map(j=>ik([j===0?-.22:.22,1.93+bob],hands[j],.53,.54,j===0?1:-1));
 let hat,attached=false;
 if(t<.8)hat={x:x+.03,y:2.90+bob,z:.12,angle:0,onHead:true};
 else if(t<5.05){const p=clamp((t-.8)/4.25);hat={x:bez(-3.17,-.7,2.5,3.32,p),y:bez(2.90,4.68,3.70,2.55,p),z:.12,angle:.35*Math.sin(p*Math.PI*3)*(1-p),onHead:false};}
 else if(t<6.2){attached=true;hat={x:x+right[0],y:right[1]+.13,z:.12,angle:.12*(1-place),onHead:false};}
 else hat={x:x+.03,y:2.90+bob,z:.12,angle:0,onHead:true};
 return {x,d,blend,bob,feet,legs,hands,arms,hat,attached,smile:smooth((t-5.30)/.7),cameraX:x+.38+.04*t};
}
module.exports={state};
