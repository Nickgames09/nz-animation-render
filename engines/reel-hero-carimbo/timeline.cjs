const clamp=(x)=>Math.max(0,Math.min(1,x));
const smooth=(x)=>{const u=clamp(x);return u*u*u*(u*(6*u-15)+10)};
const mix=(a,b,q)=>a+(b-a)*q;
function state(t){
 if(!Number.isFinite(t)||t<0||t>=8)throw Error("time outside proof");
 const contact=.385,down=smooth((t-2.35)/1.6),up=smooth((t-4.23)/1.28);
 const height=t<3.95?mix(1.55,contact,down):t<4.23?contact:mix(contact,1.82,up);
 const slide=1.15*smooth((t-5.55)/2.22),p=t/8;
 return {t,height,contact,mark:t>=3.95,slide,angle:mix(.22,.58,p),radius:mix(17.0,16.2,p),camY:mix(7.6,9.0,smooth((t-5.1)/2.7)),targetY:mix(1.6,1.38,smooth((t-5.1)/2.7))};
}
module.exports={state};
