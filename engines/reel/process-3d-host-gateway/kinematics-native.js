const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,q)=>a+(b-a)*q;
const smooth=x=>{const v=clamp(x);return v*v*v*(v*(6*v-15)+10)};
function ik(a,b,L,M,side){const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);if(d>=L+M||d<=Math.abs(L-M))throw Error("unreachable joint");const x=dx/d,y=dy/d,l=(L*L-M*M+d*d)/(2*d),h=Math.sqrt(Math.max(0,L*L-l*l));return {a,b,e:[a[0]+x*l-side*y*h,a[1]+y*l+side*x*h]};}
