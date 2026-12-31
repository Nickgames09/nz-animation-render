const K=.30,BASE_R=.68,BASE_VOL=5*(4*Math.PI/3)*BASE_R**3,H=.16,N=Math.round(BASE_VOL/H**3),cache=new Map();
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,u)=>a+(b-a)*u;
const initial=[[-2.35,1.65,-.12],[-1.65,-1.25,.20],[0,2.45,-.20],[1.62,-1.20,.16],[2.35,1.72,-.10]],final=[[-2.20,-.90,.20],[-1.45,1.95,-.18],[0,2.75,.12],[1.40,-1.55,-.12],[2.25,1.00,.14]];
function smin(a,b){const h=Math.max(K-Math.abs(a-b),0)/K;return Math.min(a,b)-h*h*K*.25;}
function centers(t){const enter=ease(t/3),u=clamp((t-5.65)/3.35),leave=u*u*(2-u),ph=-1.0+Math.max(0,t-2.65)*1.35;
 return initial.map((a,i)=>{const chain=[-1.63+i*.815,.60+.58*Math.sin(i*1.17+ph),.19*Math.cos(i*.91+ph)];const b=chain.map((v,j)=>mix(a[j],v,enter));return b.map((v,j)=>mix(v,final[i][j],leave));});}
function volumeRadius(c){const vals=[];
 // Smooth-min translation invariance: map(p,r) = smooth-min_i(|p-c_i|) - r.
 // Sample a fixed lattice and solve threshold by order statistic. This is a volume proxy, not hydrodynamics.
 let xmin=Math.floor((Math.min(...c.map(b=>b[0]))-1.22)/H),xmax=Math.ceil((Math.max(...c.map(b=>b[0]))+1.22)/H),ymin=Math.floor((Math.min(...c.map(b=>b[1]))-1.22)/H),ymax=Math.ceil((Math.max(...c.map(b=>b[1]))+1.22)/H),zmin=Math.floor((Math.min(...c.map(b=>b[2]))-1.22)/H),zmax=Math.ceil((Math.max(...c.map(b=>b[2]))+1.22)/H);
 for(let i=xmin;i<=xmax;i++)for(let j=ymin;j<=ymax;j++)for(let k=zmin;k<=zmax;k++){const x=(i+.5)*H,y=(j+.5)*H,z=(k+.5)*H;let d=1e5;
 for(const b of c){const a=x-b[0],v=y-b[1],w=z-b[2];d=smin(d,Math.sqrt(a*a+v*v+w*w));}if(d<1.19)vals.push(d);}
 vals.sort((a,b)=>a-b);if(vals.length<N+2)throw Error("volume lattice bounded");const r=(vals[N-1]+vals[N])/2;let count=0;for(const d of vals){if(d<r)count++;else break;}return {r,volume:count*H**3};}
function auditVolume(c,r){const H2=.13,lo=[0,1,2].map(j=>Math.floor((Math.min(...c.map(b=>b[j]))-1.16)/H2)),hi=[0,1,2].map(j=>Math.ceil((Math.max(...c.map(b=>b[j]))+1.16)/H2));let count=0;
 for(let i=lo[0];i<=hi[0];i++)for(let j=lo[1];j<=hi[1];j++)for(let k=lo[2];k<=hi[2];k++){const x=(i+.21)*H2,y=(j+.69)*H2,z=(k+.37)*H2;let d=1e5;for(const b of c){const dx=x-b[0],dy=y-b[1],dz=z-b[2];d=smin(d,Math.sqrt(dx*dx+dy*dy+dz*dz));}if(d<r)count++;}
 return count*H2**3;}
function contactComponents(c,r){const parents=c.map((_,i)=>i),root=i=>parents[i]===i?i:root(parents[i]);let edges=0;for(let i=0;i<c.length;i++)for(let j=i+1;j<c.length;j++){if(Math.hypot(...c[i].map((v,k)=>v-c[j][k]))<=2*r+K*.22){const a=root(i),b=root(j);parents[a]=b;edges++;}}return {components:new Set(parents.map((_,i)=>root(i))).size,edges};}
function state(t){const f=Math.max(0,Math.min(539,Math.round(t*60)));if(cache.has(f))return cache.get(f);t=f/60;const c=centers(t),{r,volume}=volumeRadius(c),blobs=c.map(v=>({x:v[0],y:v[1],z:v[2],r})),contact=contactComponents(c,r),bounds=[Math.min(...c.map(b=>b[0]-r)),Math.min(...c.map(b=>b[1]-r)),Math.max(...c.map(b=>b[0]+r)),Math.max(...c.map(b=>b[1]+r))];
 const q={t,f,blobs,r,volume,auditVolume:auditVolume(c,r),bounds,...contact};cache.set(f,q);return q;}
module.exports={state,BASE_VOL,K};