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
 const transfer=ease((t-3.45)/1.23),pass=ease((t-5.3)/1.15),boxX=t<3.45?x+.74:mix(END+.74,0,transfer)+.56*pass,boxY=1.62+.035*Math.sin(t*6)*(1-ease((t-2.8)/.4))+.10*ease((t-6.5)/.7);
 const af=[foot(t,0),foot(t,1)],bf=[fixed(0),fixed(1)],ap=pelvis(x,YA,af,t,true),bp=pelvis(BX,YB,bf,t,false);
 const pose={t,a:{x,...ap,yaw:YA,feet:af,grip:aGrip},b:{x:BX,...bp,yaw:YB,feet:bf,grip:bGrip},box:{x:boxX,y:boxY,z:.0},both:aGrip&&bGrip,camX:-8.7+9.8*ease(t/4.5),camY:3.5+.55*ease(t/5),camZ:16-2.5*ease(t/5.3),targetX:-1.3+1.3*ease(t/4.5),targetY:1.75};
 return pose;}
module.exports={state,S};