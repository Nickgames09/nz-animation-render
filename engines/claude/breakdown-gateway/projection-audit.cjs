'use strict';
// Analytical reconstruction of original camera fit and mesh-bound projection (not raster evidence).
const {preset,motionAt,labelAt}=require('./timeline-neutral.cjs'),assert=require('node:assert/strict');
const W=1080,H=1920,rad=x=>x*Math.PI/180,norm=a=>{const n=Math.hypot(...a);return a.map(x=>x/n)},dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((x,i)=>x-b[i]);
function geometry(t,c,anchorFraction){
 const m=motionAt(t,c),h=c.thickness.map(t=>Math.fround(t+.04)),ys=[];let y=0;
 for(let i=0;i<5;i++){ys.push(y);if(i<4)y+=h[i]+m.gaps[i];}
 const sy=Math.sin(rad(m.rotationY)),cy=Math.cos(rad(m.rotationY)),sx=Math.sin(rad(m.rotationX)),cx=Math.cos(rad(m.rotationX));
 const rotate=([x,y,z])=>{const u=cy*x+sy*z,v=-sy*x+cy*z;return[u,cx*y-sx*v,sx*y+cx*v]};
 const boxes=c.w.map((w,i)=>{const x=Math.fround(w/2+.025),z=Math.fround(c.l[i]/2+.025),a=[];for(const xx of [-x,x])for(const yy of [ys[i],ys[i]+h[i]])for(const zz of [-z,z])a.push(rotate([xx,yy,zz]));return a;});
 const anchors=[];for(let i=0;i<5;i++){const x=Math.fround(c.w[i]/2+.025)-.03,ym=ys[i]+h[i]/2;for(const z of i===2?[-c.l[i]*anchorFraction,c.l[i]*anchorFraction]:[0])anchors.push(rotate([x,ym,z]));}
 const el=rad(m.elevation),look=[0,m.lookY,0],tan=Math.tan(rad(26)/2);
 let d=m.distance,project,bounds;
 function place(){const eye=[d*Math.cos(el)*.22,m.lookY+d*Math.sin(el),d*Math.cos(el)],fw=norm(sub(look,eye)),right=norm(cross(fw,[0,1,0])),up=cross(right,fw);project=p=>{const q=sub(p,eye),z=dot(q,fw);return[W/2+dot(q,right)/z/tan*H/2,H/2-dot(q,up)/z/tan*H/2]};const a=boxes.flat().map(project);bounds=[Math.min(...a.map(v=>v[0])),Math.min(...a.map(v=>v[1])),Math.max(...a.map(v=>v[0])),Math.max(...a.map(v=>v[1]))];}
 for(let n=0;n<6;n++){place();const k=Math.max((bounds[2]-bounds[0])/m.layoutWidth,(bounds[3]-bounds[1])/m.layoutHeight);if(Math.abs(k-1)<.003)break;d=Math.max(16,d*k*1.003);}place();const shift=[m.centerX-(bounds[0]+bounds[2])/2,m.centerY-(bounds[1]+bounds[3])/2];const p=anchors.map(a=>project(a).map((x,i)=>x+shift[i]));return {p,bounds:bounds.map((x,i)=>x+shift[i%2])};
}
module.exports={geometry};
