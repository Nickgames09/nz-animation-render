const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,u)=>a+(b-a)*u;
const START=-3.6,END=-1.3,BX=1.3,WALK=3.2,DT=WALK/6,YA=1.1,YB=-1.1,S=.45;
const ax=t=>t>=WALK?END:mix(START,END,ease(t/WALK));
function foot(t,j){const side=j===0?-1:1,z=-side*.52*S*Math.sin(YA);let x=START+side*.52*S*Math.cos(YA),y=.12,swing=false;
for(let i=j;i<6;i+=2){const a=i*DT,b=(i+1)*DT,goal=ax(b+(i<5?DT*.40:0))+side*.52*S*Math.cos(YA)+(i<4?.04:0);if(t>=b){x=goal;continue;}if(t>a){const u=clamp((t-a)/DT);x=mix(x,goal,ease(u));y=.12+.16*Math.sin(Math.PI*u)**2;swing=true;}break;}return {x,y,z,swing};}
const fixed=j=>{const side=j===0?-1:1;return {x:BX+side*.52*S*Math.cos(YB),y:.12,z:-side*.52*S*Math.sin(YB),swing:false}};
function pelvis(x,yaw,feet,t,walking){
 const sw=feet.findIndex(f=>f.swing),z=sw<0?0:feet[1-sw].z*.34*Math.sin(Math.PI*((t%DT)/DT))**2;
 const limits=feet.map((f,j)=>{const sign=j===0?-1:1,hx=x+sign*.52*S*Math.cos(yaw),hz=z-sign*.52*S*Math.sin(yaw),r=Math.hypot(hx-f.x,hz-f.z);return f.y+.10+Math.sqrt(Math.max(.01,.969**2-r*r))-2.05*S;});
 const low=Math.min(...limits),soft=low-Math.log(limits.reduce((a,b)=>a+Math.exp(-55*(b-low)),0))/55;
 return {y:soft,z};}
function state(t){t=Math.max(0,Math.min(539/60,t));const x=ax(t),aGrip=t<=5.3,bGrip=t>=4.65;
 const transfer=ease((t-3.45)/1.23),pass=ease((t-5.3)/1.15),u=clamp((t-7.0)/2),settle=u*u*(2-u),boxX=t<3.45?x+.85:mix(END+.85,0,transfer)+.45*pass-.03*settle,boxY=1.62+.035*Math.sin(t*6)*(1-ease((t-2.8)/.4))+.10*ease((t-6.5)/.7)-.11*settle,boxZ=.24*settle,boxRot=.16*settle;
 const af=[foot(t,0),foot(t,1)],bf=[fixed(0),fixed(1)],ap=pelvis(x,YA,af,t,true),bp=pelvis(BX,YB,bf,t,false);
 const pose={t,a:{x,...ap,yaw:YA,feet:af,grip:aGrip},b:{x:BX,...bp,yaw:YB,feet:bf,grip:bGrip,cradle:t>=7},box:{x:boxX,y:boxY,z:boxZ,rot:boxRot},both:aGrip&&bGrip,camX:-8.7+9.8*ease(t/4.5),camY:3.5+.55*ease(t/5),camZ:16-2.5*ease(t/5.3)-.85*ease((t-4.8)/1.75),targetX:-1.3+1.3*ease(t/4.5),targetY:1.75};
 return pose;}
function gripPoint(q,isA,secondary=false){const o=q.box,lx=isA?-.42:.42,ly=secondary?-.14:0,lz=secondary?.19:-.16,co=Math.cos(o.rot),si=Math.sin(o.rot);return [o.x+lx*co+lz*si,o.y+ly,o.z-lx*si+lz*co];}
function world(actor,x,y,z){const c=Math.cos(actor.yaw),s=Math.sin(actor.yaw);return [actor.x+x*c+z*s,actor.y+y,actor.z-x*s+z*c];}
function armPlan(q,isA,j){
 const a=isA?q.a:q.b,side=j===0?-1:1,idx=isA?1:0,shoulder=world(a,side*1.5*S,3.95*S,0);
 const rest=[shoulder[0]+.11*Math.sin(q.t*6.9+j*Math.PI)*(isA&&q.t<3.2?1:0),shoulder[1]-.87,shoulder[2]+.10*Math.sin(q.t*3+j)];
 let blend=j===idx?(isA?1-ease((q.t-5.30)/.62):ease((q.t-3.75)/.90)):0,target=gripPoint(q,isA,false),contact=j===idx&&(isA?a.grip:q.b.grip);
 if(!isA&&j!==idx){blend=ease((q.t-6.35)/.65);target=gripPoint(q,false,true);contact=q.b.cradle;}
 if(isA&&j!==idx&&q.t>=6.55){const wave=ease((q.t-6.55)/.60)*(1-ease((q.t-8.35)/.82)),angle=(2.28+.23*Math.sin((q.t-7.0)*8.8))*wave;rest[0]=shoulder[0]-.48*Math.sin(angle);rest[1]=shoulder[1]-.87*Math.cos(angle);rest[2]=shoulder[2]+.27*Math.sin(angle);}
 const end=rest.map((v,k)=>mix(v,target[k],blend));const bend=[isA?-.9:.9,-.30,j===0?(isA?.65:-.65):(isA?-.65:.65)];return {shoulder,end,target,contact,blend,bend};
}
function boxBodyClear(a,o){const ax=[Math.cos(a.yaw),-Math.sin(a.yaw)],az=[Math.sin(a.yaw),Math.cos(a.yaw)],bx=[Math.cos(o.rot),-Math.sin(o.rot)],bz=[Math.sin(o.rot),Math.cos(o.rot)],v=[o.x-a.x,o.z-a.z],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],proj=(u,x,z,hx,hz)=>Math.abs(dot(u,x))*hx+Math.abs(dot(u,z))*hz;
 return Math.max(...[ax,az,bx,bz].map(u=>Math.abs(dot(v,u))-proj(u,ax,az,.48,.265)-proj(u,bx,bz,.34,.31)));}
function norm3(v){const n=Math.hypot(...v);return v.map(x=>x/n)}
function dot3(a,b){return a.reduce((s,v,i)=>s+v*b[i],0)}
function sub3(a,b){return a.map((v,i)=>v-b[i])}
function sum3(a,b){return a.map((v,i)=>v+b[i])}
function mul3(a,t){return a.map(v=>v*t)}
function elbowPlan(p){const a=p.shoulder,b=p.end,d=sub3(b,a),dist=Math.hypot(...d),axis=norm3(d),along=(.54**2-.52**2+dist*dist)/(2*dist),bend=norm3(sub3(p.bend,mul3(axis,dot3(p.bend,axis))));return sum3(sum3(a,mul3(axis,along)),mul3(bend,Math.sqrt(.54**2-along**2)));}
function boxSDF(p,o){const x=p[0]-o.x,y=p[1]-o.y,z=p[2]-o.z,c=Math.cos(o.rot),s=Math.sin(o.rot),a=[Math.abs(x*c-z*s)-.33,Math.abs(y)-.27,Math.abs(x*s+z*c)-.30];return Math.hypot(...a.map(v=>Math.max(v,0)))+Math.min(Math.max(...a),0);}
function forearmClearance(start,mid,end,o){let min=Infinity;for(const [a,b,n] of [[start,mid,10],[mid,end,8]])for(let k=0;k<=n;k++){const u=k/10,v=a.map((x,j)=>x+(b[j]-x)*u);min=Math.min(min,boxSDF(v,o));}return min;}
module.exports={state,S,armPlan,gripPoint,boxBodyClear,elbowPlan,forearmClearance};