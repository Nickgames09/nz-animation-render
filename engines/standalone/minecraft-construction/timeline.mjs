// Fresh abstract progressive specimen; no architectural design or old creative scene.
// Generic native drop law h0*(1-p*p), shrink .5+.5*p and damped bounce adapted
// to fixed horizontal footprint and exact non-penetrating support contact.
export const FPS=60,N=540,DUR=9,PRESETS=['faixa','espelho'];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),R=v=>Number(v.toFixed(9)),smooth=p=>{p=clamp(p,0,1);return p*p*(3-2*p)};
function plan(profile){if(!PRESETS.includes(profile))throw Error('closed profile');
 const blocks=[];const add=(x,L,z)=>{const i=blocks.length;blocks.push({i,x:profile==='faixa'?x:-x,L,z,T:R(.34+i*.36),D:.34,h0:2.05,sq:.18});};
 for(let L=0;L<2;L++)for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++)add(x,L,z);
 for(const [x,z] of [[-1,0],[0,-1],[0,0],[0,1],[1,0]])add(x,2,z);
 add(0,3,0);return blocks;
}
export function blockPose(b,t){
 const u=t-(b.T-b.D);if(u<0)return null;
 let yOff=0,sy=1,sxz=1;
 if(t<b.T){const p=clamp(u/b.D,0,1);yOff=b.h0*(1-p*p);sy=sxz=.5+.5*p;}
 else {const v=t-b.T;if(v<.32){const blend=smooth(v/.035)*(1-smooth((v-.23)/.09));const sq=b.sq*Math.exp(-v*15)*Math.cos(v*36)*blend;sy=1-sq;yOff=v<.16?.20*Math.sin(Math.PI*v/.16):0;}}
 return {i:b.i,x:b.x,z:b.z,L:b.L,base:R(b.L+yOff),sy:R(sy),sxz:R(sxz),settled:t>=b.T+.32};
}
export function state(t,profile){
 t=clamp(t,0,DUR);const p=t/DUR,sg=profile==='faixa'?1:-1,az=.42+sg*.38*p;
 const camera=[R(10.9*Math.sin(az)),R(6.15+.25*Math.sin(Math.PI*p)),R(10.9*Math.cos(az))];
 const target=[0,R(1.75+.23*p),0];
 const blocks=plan(profile).map(b=>blockPose(b,t));
 return {t:R(t),camera,target,blocks};
}
export {plan};
// InstancedMesh writes Float32 matrices. Round the actual center one Float32
// ULP upward only when the quantized geometry would dip below its planned support.
const floatBits=new Uint32Array(1),floatView=new Float32Array(floatBits.buffer);
export function instancePose(b){
 if(!b)return{x:0,y:-999,z:0,sxz:0,sy:0};
 const sy=Math.fround(b.sy),sxz=Math.fround(b.sxz);let y=Math.fround(b.base+sy/2);
 if(y-sy/2<b.base){floatView[0]=y;floatBits[0]+=1;y=floatView[0];}
 return{x:b.x,y,z:b.z,sxz,sy};
}
// Fixed 2x2 decorative block bond: visually distinct adjacent/diagonal stones.
// Material is a function of grid coordinates only, never time or a QA sample.
export const MATERIAL_SHADES=['#ffffff','#d3dfc9','#9baebc','#72847a'];
export const materialIndex=(x,z)=>((x%2+2)%2)+2*((z%2+2)%2);
