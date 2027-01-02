// Neutral source projection proxy only, not an actual raster/decoded gate.
'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const dir=path.resolve(process.argv[2]),native=require(path.join(dir,'process-neutral.cjs')),scene=fs.readFileSync(path.join(dir,'scene-neutral.js'),'utf8');
const isV4=scene.includes('R3.box(.64,.62,.26'),hostScale=isV4?1.12:.78,hostX=isV4?-2.52:-2.76,hostZ=1.65,bodyW=.32;
for(const anchor of [isV4?'R3.box(.64,.62,.26':'R3.box(.64,.32,.26',isV4?'R3.box(.98,.98,.13':'R3.box(.72,.72,.13',isV4?'host.position.set(-2.52,.21,1.65);host.scale.setScalar(1.12)':'host.position.set(-2.76,.21,1.65);host.scale.setScalar(.78)'])assert(scene.includes(anchor));
const CY=4.45,R=3.05;
const norm=v=>{let n=Math.hypot(...v);return v.map(x=>x/n)},dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((x,i)=>x-b[i]);
const corners=(x,y,z,w,h,d,angle=0)=>{const a=[];for(const dx of [-w/2,w/2])for(const dy of [-h/2,h/2])for(const dz of [-d/2,d/2])a.push([x+dx*Math.cos(angle)-dy*Math.sin(angle),y+dx*Math.sin(angle)+dy*Math.cos(angle),z+dz]);return a};
const bounds=p=>[Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];
const worldAABB=p=>{let a=[];for(const x of [Math.min(...p.map(v=>v[0])),Math.max(...p.map(v=>v[0]))])for(const y of [Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[1]))])for(const z of [Math.min(...p.map(v=>v[2])),Math.max(...p.map(v=>v[2]))])a.push([x,y,z]);return a};
function projected(q){const eye=[q.cameraX,5.85,q.cameraZ],forward=norm(sub([0,3.75,0],eye)),right=norm(cross(forward,[0,1,0])),up=cross(right,forward),tan=Math.tan(35*Math.PI/360);
 const proj=p=>{const v=sub(p,eye),d=dot(v,forward);return [360+dot(v,right)/d/tan*640,640-dot(v,up)/d/tan*640]},rect=p=>bounds(p.map(proj));
 const rot=(x,y,z)=>[x*Math.cos(q.angle)-y*Math.sin(q.angle),CY+x*Math.sin(q.angle)+y*Math.cos(q.angle),z];
 const parts=[corners(0,0,0,1,1,.26).map(p=>rot(...p))];
 for(let i=0;i<4;i++){let a=i*Math.PI/2,c=.82+q.offsets[i];parts.push(corners(c*Math.cos(a),c*Math.sin(a),0,.64,isV4?.62:.32,.26,a).map(p=>rot(...p)))}
 const cx=q.capX||0,cy=q.capY||0,cap= corners(cx,cy,q.capZ,isV4?.98:.72,isV4?.98:.72,.13).concat(corners(cx,cy,q.capZ+.075,.46,.06,.02)).map(p=>rot(...p));parts.push(cap);
 const model=worldAABB(parts.flat()), modelRadius=Math.max(...model.map(p=>Math.hypot(p[0],p[1]-CY,p[2])));const modelbox=rect(model);
 const H=p=>[hostX+p[0]*hostScale,.21+p[1]*hostScale,hostZ+p[2]*hostScale],hostparts=[];
 hostparts.push(corners(0,.03,0,1.1,.15,1.1).map(H),corners(0,.45,0,.32,.76,.29).map(H),corners(0,1.07,0,isV4?.64:.44,isV4?.50:.32,.33,q.headTilt).map(H));
 // Conservative boxes for articulated actual arm segment endpoints, sufficient for projection proxy.
 function bone(a,b,r){return corners((a[0]+b[0])/2,(a[1]+b[1])/2,.04,Math.hypot(b[0]-a[0],b[1]-a[1]),2*r,2*r,Math.atan2(b[1]-a[1],b[0]-a[0])).map(H)}
 hostparts.push(bone(q.arm.a,q.arm.e,.055),bone(q.arm.e,q.arm.b,.047),corners(...q.arm.e,.04,.128,.128,.128).map(H),corners(...q.arm.b,.04,.15,.15,.15).map(H));
 const hostbox=rect(worldAABB(hostparts.flat()));
 const glass=[];for(let i=0;i<=16;i++)for(let j=0;j<48;j++){const a=Math.PI*i/16,b=2*Math.PI*j/48;glass.push([R*Math.sin(a)*Math.cos(b),CY+R*Math.cos(a),R*Math.sin(a)*Math.sin(b)])}
 return{modelbox,hostbox,glassbox:rect(glass),modelRadius,parts:parts.concat(hostparts).map(rect)};
}
const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
const area=a=>Math.max(0,a[2]-a[0])*Math.max(0,a[3]-a[1]),sym=(a,b)=>area(a)+area(b)-2*area([Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])]);
const median=v=>{let a=[...v].sort((a,b)=>a-b);return a.length%2?a[a.length>>1]:(a[a.length/2-1]+a[a.length/2])/2;}
const windows=[[0,45],[126,170],[170,229],[229,288],[274,305]];
for(const perfil of ['serial','opostos']){
 const state=native.nativeModel({perfil}),s=Array.from({length:540},(_,f)=>projected(state(f/60)));let crop=[Infinity,Infinity,-Infinity,-Infinity],over=0,maxR=0;
 for(const q of s){for(const b of [q.modelbox,q.hostbox,q.glassbox])crop=[Math.min(crop[0],b[0]),Math.min(crop[1],b[1]),Math.max(crop[2],b[2]),Math.max(crop[3],b[3])];over+=overlap(q.modelbox,q.hostbox);maxR=Math.max(maxR,q.modelRadius)}
 const metrics=windows.map(([lo,hi])=>{const scores=[];for(let f=lo;f+30<=hi;f++)scores.push(s[f].parts.reduce((v,b,j)=>v+sym(b,s[f+30].parts[j]),0)/16);return{range:[lo,hi],windows:scores.length,min:Math.min(...scores),median:median(scores),max:Math.max(...scores)}});console.log(JSON.stringify({perfil,crop,over,maxR,metrics}));
}
