/* NZ: decorative fictional voxel miniature only. No technical/functional structures. */
export const DUR=14,FPS=60,T_SLAM=11.72,Y0=3;
export const phases=[
 {from:0,label:'Quintal livre'},
 {from:1.43,label:'Base cenográfica'},
 {from:3.18,label:'Prédio central'},
 {from:6.28,label:'Torres decorativas'},
 {from:9.62,label:'Detalhes e luzes'},
 {from:11.72,label:'Quintal transformado'}
];
export const blocks=[],house=[];
const add=(group,type,x,L,z)=>{const b={group,type,x,L,z,T:.1,D:.28,h0:3.4,sq:.15,spin:((blocks.length*53)%17-8)*.043};blocks.push(b);return b;};
const stat=(type,x,L,z)=>house.push({type,x,L,z});
function sched(list,a,b,d=.28,h=3.4){list.forEach((v,i)=>{v.T=a+(b-a)*i/Math.max(1,list.length-1);v.D=d;v.h0=h;});}
function rect(group,type,L,x0,x1,z0,z1){const p=[];for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)p.push(add(group,type,x,L,z));return p;}
const pad=[];for(let x=-4;x<=12;x++)for(let z=-4;z<=2;z++)pad.push(add('base',x===-4||x===12||z===-4||z===2?'cobble':'stone',x,0,z));
sched(pad,1.76,3.42,.33,2.8);
const hall=rect('hall','cobble',1,1,7,-3,1);sched(hall,3.52,3.82,.30,3.0);
for(let L=2;L<=4;L++){
 const p=[];for(let z=-3;z<=1;z++)for(let x=1;x<=7;x++){
  if(x!==1&&x!==7&&z!==-3&&z!==1)continue;
  const glass=z===1&&(x===2||x===6)&&L===3;
  const type=glass?'glass':x===4&&z===1&&L<4?'sign':L===4?'teal':'stone';
  p.push(add('hall',type,x,L,z));
 }
 sched(p,3.90+(L-2)*.63,4.40+(L-2)*.63,.29,3.8);
}
sched(rect('hall','roof',5,1,7,-3,1),5.86,6.50,.32,3.7);
function tower(g,center,L,r,type){const p=[];for(let z=-2;z<=2;z++)for(let x=-2;x<=2;x++){if(Math.hypot(x,z)>r+.02)continue;
 p.push(add(g,type,center+x,L,-1+z));}return p;}
const radius=[2.05,1.85,1.75,1.55,1.75,1.85,2.05];
for(let L=1;L<=7;L++){
 const type=L===1?'cobble':L===4?'teal':L===7?'roof':'stone';
 // Twin decorative sculptures ascend layer by layer, not simultaneously with the hall.
 const a=6.60+(L-1)*.47;const l=tower('left',-2,L,radius[L-1],type),r=tower('right',10,L,radius[L-1],type);
 sched(l,a,a+.20,.31,3.6);sched(r,a+.20,a+.45,.31,3.6);
}
// Purely decorative crest and exterior lantern blocks, no real working mechanisms.
sched(rect('details','teal',6,3,5,-2,0),10.00,10.42,.30,3.2);
const badges=[add('details','sign',1,1,2),add('details','sign',7,1,2),add('details','sign',-4,1,2),add('details','sign',12,1,2)];
sched(badges,10.58,11.12,.29,2.7);
const accent=add('details','sign',4,7,-1);Object.assign(accent,{T:T_SLAM,D:.32,h0:4.2,sq:.31,spin:0});
// Existing cottage: native wood/cobble/glass/roof assets. Not included in the progress count.
for(let z=3;z<=7;z++)for(let x=-11;x<=-7;x++)stat('cobble',x,0,z);
for(let L=1;L<=3;L++)for(let z=3;z<=7;z++)for(let x=-11;x<=-7;x++){
 if(x!==-11&&x!==-7&&z!==3&&z!==7)continue;
 let type='plank';
 if(z===7&&x===-9&&L<=2)type='roofwood';
 if(L===2&&(z===7&&(x===-10||x===-8)||x===-7&&z===5))type='houseglass';
 if(x===-11||x===-7)if(z===3||z===7)type='log';
 stat(type,x,L,z);
}
for(let z=2;z<=8;z++)for(let x=-12;x<=-6;x++)stat('roofwood',x,4+3-Math.abs(x+9),z);
for(let z=8;z<=10;z++)if(z!==8)stat('cobble',-9,0,z);
for(let x=-13;x<=-12;x++)for(let z=5;z<=9;z+=2)stat('log',x,1,z);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t;
const smooth=u=>{u=clamp(u);return u*u*(3-2*u)};
const CAM=[
 [0,-3.0,1.8,4.55,-32,34,57],
 [1.43,-1.15,.8,4.5,-24,36,69],
 [3.42,3.1,-.55,4.85,-16,32,49],
 [6.50,3.55,-.7,5.80,-5,25,46],
 [9.70,3.55,-.85,6.0,13,22,49],
 [10.65,1.6,.15,6.1,21,21,58],
 [11.72,-.45,1.0,6.05,28,20,76],
 [14,-.6,1.0,5.95,35,17,76]
];
export function cameraAt(t){
 t=clamp(t,0,DUR);let i=0;while(i<CAM.length-2&&t>CAM[i+1][0])i++;
 const a=CAM[i],b=CAM[i+1],u=smooth((t-a[0])/(b[0]-a[0]));const [x,z,y,az,el,d]=a.slice(1).map((v,j)=>lerp(v,b[j+1],u));
 const aa=az*Math.PI/180,ee=el*Math.PI/180;
 return{target:[x,y,z],position:[x+d*Math.cos(ee)*Math.sin(aa),y+d*Math.sin(ee),z+d*Math.cos(ee)*Math.cos(aa)],az,el,d};
}
export function progressAt(t){const done=blocks.reduce((n,b)=>n+(b.T<=t),0),total=blocks.length,pct=Math.round(done/total*100);let i=0;while(i<phases.length-1&&t>=phases[i+1].from)i++;return{done,total,pct,label:phases[i].label,phase:i};}
