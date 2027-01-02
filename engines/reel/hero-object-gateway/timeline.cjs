// Reuses historical 480f quintic contact/clearance/camera interpolation.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const u=clamp(x);return u*u*u*(u*(6*u-15)+10)};
const mix=(a,b,q)=>a+(b-a)*q;
const P=Object.freeze({'avance-curto':Object.freeze({start:102,contact:220,lift:240,end:321,slide:349,finish:468,initial:1.61,upper:1.76,travel:.82,angle0:.20,angle1:.60}),'recuo-longo':Object.freeze({start:144,contact:250,lift:274,end:347,slide:362,finish:469,initial:1.68,upper:1.79,travel:-1.05,angle0:.45,angle1:.08})});
const round=v=>Math.round(v*1e9)/1e9;
function state(t,ciclo){
 if(!Number.isFinite(t)||t<0||t>=8||!Object.hasOwn(P,ciclo))throw Error('time/profile outside proof');
 const k=P[ciclo],f=round(t*60),contact=.385,p=t/8;
 const down=smooth((f-k.start)/(k.contact-k.start)),up=smooth((f-k.lift)/(k.end-k.lift));
 const height=f<k.contact?mix(k.initial,contact,down):f<k.lift?contact:mix(contact,k.upper,up);
 return {frame:f,height:round(height),contact,mark:f>=k.contact,slide:round(k.travel*smooth((f-k.slide)/(k.finish-k.slide))),angle:round(mix(k.angle0,k.angle1,p)),radius:round(mix(17,16.2,p)),camY:round(mix(7.6,9,smooth((f-306)/162))),targetY:round(mix(1.6,1.38,smooth((f-306)/162)))};
}
module.exports={state,P};
