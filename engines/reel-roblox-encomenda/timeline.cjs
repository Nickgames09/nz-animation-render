const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,u)=>a+(b-a)*u;
const START=-3.6,END=-1.3,BX=1.3,WALK=3.2,DT=WALK/6,YA=1.1,YB=-1.1,S=.45;
const ax=t=>t>=WALK?END:mix(START,END,ease(t/WALK));
function foot(t,j){const side=j===0?-1:1,z=-side*.52*S*Math.sin(YA);let x=START+side*.52*S*Math.cos(YA),y=.12,swing=false;
for(let i=j;i<6;i+=2){const a=i*DT,b=(i+1)*DT,goal=ax(b)+side*.52*S*Math.cos(YA)+(i<4?.06:0);if(t>=b){x=goal;continue;}if(t>a){const u=clamp((t-a)/DT);x=mix(x,goal,ease(u));y=.12+.16*Math.sin(Math.PI*u)**2;swing=true;}break;}return {x,y,z,swing};}
const fixed=j=>{const side=j===0?-1:1;return {x:BX+side*.52*S*Math.cos(YB),y:.12,z:-side*.52*S*Math.sin(YB),swing:false}};
function state(t){t=Math.max(0,Math.min(539/60,t));const x=ax(t),aGrip=t<=5.3,bGrip=t>=4.65;
 const transfer=ease((t-3.45)/1.23),pass=ease((t-5.3)/1.15),boxX=t<3.45?x+.74:mix(END+.74,0,transfer)+.56*pass,boxY=1.42+.035*Math.sin(t*6)*(1-ease((t-2.8)/.4))+.10*ease((t-6.5)/.7);
 const pose={t,a:{x,y:0,yaw:YA,feet:[foot(t,0),foot(t,1)],grip:aGrip},b:{x:BX,y:0,yaw:YB,feet:[fixed(0),fixed(1)],grip:bGrip},box:{x:boxX,y:boxY,z:.0},both:aGrip&&bGrip,camX:-.5+1.1*ease(t/9),camY:4.3+.5*ease(t/9),camZ:19.0-5.0*ease(t/5.3),targetX:-1.15+1.15*ease(t/5.3),targetY:1.85};
 return pose;}
module.exports={state,S};