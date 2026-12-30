// Original NZ motion library. Angles in radians; offsets in body-height units.
const tau=2*Math.PI;
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export const motions=Object.freeze(['idle','walk','run','jump','surprise','strike','wave']);
export function pose(name,t,{speed=1,intensity=1}={}){
 if(!motions.includes(name)||!Number.isFinite(t)||!Number.isFinite(speed)||speed<=0||!Number.isFinite(intensity)||intensity<0||intensity>1) throw new RangeError('Invalid motion parameters');
 t=Math.max(0,t)*speed;
 const p={x:0,y:0,torso:0,head:0,leftShoulder:0,rightShoulder:0,leftElbow:0,rightElbow:0,leftHip:0,rightHip:0,leftKnee:0,rightKnee:0,blink:0,mouth:0};
 const phase=tau*t*(name==='run'?2.5:1.4), s=Math.sin(phase);
 if(name==='walk'||name==='run'){
 const a=name==='run'?.85:.45;
 Object.assign(p,{y:-Math.abs(Math.cos(phase))*.035,torso:name==='run'?.18:.04,leftHip:a*s,rightHip:-a*s,leftKnee:Math.max(0,-s)*a,rightKnee:Math.max(0,s)*a,leftShoulder:-a*s,rightShoulder:a*s,leftElbow:.25,rightElbow:.25});
 }else if(name==='jump'){
 const u=clamp(t);p.y=-.35*4*u*(1-u);p.leftKnee=p.rightKnee=.7*Math.sin(Math.PI*u);p.leftShoulder=p.rightShoulder=-.8*Math.sin(Math.PI*u);
 }else if(name==='strike'){
 const wind=smooth(t/.25),hit=smooth((t-.25)/.2),recover=smooth((t-.45)/.55);
 p.rightShoulder=(-1.1*wind+2.2*hit)*(1-recover);p.rightElbow=(.9*wind-.7*hit)*(1-recover);p.torso=(-.2*wind+.45*hit)*(1-recover);
 }else if(name==='surprise'){
 const a=Math.sin(Math.PI*clamp(t));p.head=-.18*a;p.leftShoulder=-.7*a;p.rightShoulder=.7*a;p.mouth=a;
 }else if(name==='wave'){
 const a=smooth(t/.2)*(1-smooth((t-1.5)/.3));p.rightShoulder=-1.5*a;p.rightElbow=(.6+.35*Math.sin(tau*3*t))*a;
 }else{p.y=.006*Math.sin(tau*.5*t);p.torso=.015*Math.sin(tau*.5*t);}
 const b=t%3.7;p.blink=Math.max(0,1-Math.abs(b-2.8)/.09);
 for(const k of Object.keys(p))p[k]*=intensity;
 return p;
}
