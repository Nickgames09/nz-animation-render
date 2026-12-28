// Time in seconds; normalized offsets, independent of art and renderer.
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
export function actionEnvelope(t,{start=0,anticipation=.25,attack=.15,recovery=.6}={}){
 if(![t,start,anticipation,attack,recovery].every(Number.isFinite)||Math.min(anticipation,attack,recovery)<=0)throw new RangeError('Invalid action timing');
 const u=t-start;
 if(u<0)return {effort:0,recoil:0,impact:0};
 if(u<anticipation)return {effort:-.25*ease(u/anticipation),recoil:0,impact:0};
 if(u<anticipation+attack)return {effort:-.25+1.25*ease((u-anticipation)/attack),recoil:0,impact:0};
 const v=(u-anticipation-attack)/recovery;
 if(v>=1)return {effort:0,recoil:0,impact:0};
 return {effort:1-ease(v),recoil:Math.sin(Math.PI*2*v)*Math.pow(1-v,2),impact:Math.max(0,1-v*8)};
}
export function followThrough(t,{start=0,amplitude=1,frequency=3,damping=5}={}){
 if(![t,start,amplitude,frequency,damping].every(Number.isFinite)||frequency<=0||damping<=0)throw new RangeError('Invalid spring');
 const u=Math.max(0,t-start);
 return amplitude*Math.sin(2*Math.PI*frequency*u)*Math.exp(-damping*u);
}
