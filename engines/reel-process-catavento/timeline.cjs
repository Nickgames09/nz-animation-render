const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,q)=>a+(b-a)*q;
const smooth=x=>{const v=clamp(x);return v*v*v*(v*(6*v-15)+10)};
function ik(a,b,L,M,side){const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);if(d>=L+M||d<=Math.abs(L-M))throw Error("unreachable joint");const x=dx/d,y=dy/d,l=(L*L-M*M+d*d)/(2*d),h=Math.sqrt(Math.max(0,L*L-l*l));return {a,b,e:[a[0]+x*l-side*y*h,a[1]+y*l+side*x*h]};}
function state(t){
 if(!Number.isFinite(t)||t<0||t>=9)throw Error("time outside scene");
 const offsets=[0,1,2,3].map(i=>.93*(1-smooth((t-.18-i*.53)/1.55)));
 const capZ=t>=4.85?.195:mix(1.55,.195,smooth((t-3.32)/1.53));
 const u=Math.max(0,t-5.0),D=1.1,w=5.4,q=clamp(u/D),angle=u<D?w*D*(q*q*q-.5*q*q*q*q):w*(u-D*.5);
 const point=.24+.70*smooth((t-.25)/1.0)-.34*smooth((t-5.2)/1.1)+.26*smooth((t-7.1)/1.2);
 const a=[.32,.54],b=[mix(.52,.92,point),mix(.27,.93,point)],arm=ik(a,b,.42,.41,-1);
 return {t,offsets,capZ,angle,arm,headTilt:.10*Math.sin(t*2.1)+.08*point,
  cameraX:.45*Math.sin(t*.37),cameraZ:24-.9*t/9,glint:t*.6,step:t<3.32?1:t<5?2:3};
}
module.exports={state};
