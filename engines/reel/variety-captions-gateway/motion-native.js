const L=[0];for(let i=1;i<V.length;i++)L.push(L.at(-1)+Math.hypot(V[i][0]-V[i-1][0],V[i][1]-V[i-1][1]));const LEN=L.at(-1),END=575/60;
const ease=x=>x*x*(3-2*x),ph=(t,a,b)=>ease(clamp((t-a)/(b-a)));
function point(s){let d=clamp(s)*LEN,i=0;while(i<9&&L[i+1]<d)i++;let a=V[i],b=V[i+1],q=(d-L[i])/(L[i+1]-L[i]);return {p:[lerp(a[0],b[0],q),lerp(a[1],b[1],q)],i};}
function pose(t){let q=clamp((t-1.18)/(9.2-1.18)),v=point(q),lift=ph(t,9.2,END),approach=ph(t,0,1.18);let tip=t<1.18?[lerp(138,V[0][0],approach),lerp(390,V[0][1],approach)]:[v.p[0]+46*lift,v.p[1]-22*lift];return {q,v,tip,contact:t>=1.18&&t<=9.2,hover:t<1.18?1-approach:lift};}
