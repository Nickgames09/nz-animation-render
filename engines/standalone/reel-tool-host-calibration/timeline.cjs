const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,u)=>a+(b-a)*u,SCALE=.68,FLOOR=1007,TRAY=942;
const profiles=Object.freeze({'curso-curto':Object.freeze({lift:80,shift:12,tools:[{w:72,h:22,dx:20},{w:68,h:24,dx:18},{w:48,h:32,dx:15}]}),'curso-longo':Object.freeze({lift:86,shift:16,tools:[{w:80,h:16,dx:24},{w:64,h:26,dx:17},{w:50,h:34,dx:15}]})});
function solve(a,b,l1,l2,dir){const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>l1+l2-.08||d<Math.abs(l1-l2)+.08)throw Error("unreachable "+d);const ux=dx/d,uy=dy/d,u=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-u*u)),mid={x:a.x+ux*u-dir*uy*h,y:a.y+uy*u+dir*ux*h};return {start:a,mid,end:b,d,angle:Math.acos((l1*l1+l2*l2-d*d)/(2*l1*l2))*180/Math.PI};}
function armAngles(l,side){const a=Math.atan2((l.mid.x-l.start.x)*side,l.mid.y-l.start.y)*180/Math.PI,b=Math.atan2((l.end.x-l.mid.x)*side,l.end.y-l.mid.y)*180/Math.PI;return [a,b-a];}
function state(t,profile){if(!Object.hasOwn(profiles,profile))throw Error('calibration profile');const cfg=profiles[profile],tools=cfg.tools;t=Math.max(0,Math.min(539/60,t));const index=Math.min(2,Math.floor(t/3)),u=t-index*3,tool=tools[index],restY=TRAY-tool.h/2;
 const pick=ease((u-.08)/.37),lift=ease((u-.45)/.85)*(1-ease((u-1.55)/.98)),release=ease((u-2.53)/.47),attached=u>=.45&&u<=2.53;
 const gripY=restY-cfg.lift*lift,gripX=248-cfg.shift*lift,rot=-.28*lift-.13*lift*Math.sin(Math.PI*ease((u-.45)/2.08));
 const shift=6*pick*(1-lift)*(1-release),rootX=150+shift,feet=[{x:128,y:991},{x:172,y:991}];
 const limit=Math.max(...feet.map((f,i)=>{const hx=rootX+(i?16:-16),dx=f.x-hx;return f.y-Math.sqrt(35.5**2-dx*dx)})),rootY=Math.max(955.8,limit);
 const legs=feet.map((f,i)=>solve({x:rootX+(i?16:-16),y:rootY},f,18,18,i?1:-1));
 const shoulderR={x:rootX+62*SCALE,y:rootY-122*SCALE},shoulderL={x:rootX-62*SCALE,y:rootY-122*SCALE};
 const blend=pick*(1-release),handR={x:mix(rootX+69,gripX,blend),y:mix(rootY-25,gripY,blend)},handL={x:rootX-65-10*lift,y:rootY-29-22*lift};
 const right=solve(shoulderR,handR,62*SCALE,58*SCALE,1),left=solve(shoulderL,handL,62*SCALE,58*SCALE,-1);
 return rounded({t,profile,index,u,rootX,rootY,legs,feet,right,left,rightAngles:armAngles(right,1),leftAngles:armAngles(left,-1),object:{gx:gripX,gy:gripY,rot,w:tool.w,h:tool.h,dx:tool.dx},trayY:TRAY,attached,comMargin:Math.min(rootX-feet[0].x,feet[1].x-rootX),lift,pick,release});}
function rounded(v){if(typeof v==='number')return Math.round(v*1e9)/1e9;if(Array.isArray(v))return v.map(rounded);if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,rounded(x)]));return v;}
module.exports={state,SCALE,FLOOR};