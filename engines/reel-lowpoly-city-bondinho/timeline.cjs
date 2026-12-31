const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,q)=>a+(b-a)*q;
const smooth=x=>{const v=clamp(x);return v*v*v*(v*(6*v-15)+10)};
function cable(u){return {x:0,y:5.5+4.5*u-3.2*u*(1-u),z:14-30*u}}
function state(t){
 if(!Number.isFinite(t)||t<0||t>=9)throw Error("t outside proof");
 const v=clamp((t-.25)/7.45),u=t<.25?.08:t>=7.70?.92:mix(.08,.92,smooth(v)),p=cable(u);
 const wheels=[-.013,.013].map(d=>{const a=cable(u+d);return {...a,u:u+d,y:a.y+.205}});
 const sway=.028*Math.sin(v*Math.PI*4)*Math.sin(v*Math.PI);
 const end=smooth((t-7.1)/1.8);
 return {t,u,x:0,z:p.z,cableY:p.y,roofY:p.y-.46,wheels,sway,arrived:t>=7.7,
 cameraX:1.72+.22*smooth(t/9),cameraY:p.y+1.15+1.15*end,cameraZ:p.z+8.3+.95*end,targetY:p.y-1.12,targetZ:p.z-.22-.55*end};
}
module.exports={state,cable};
