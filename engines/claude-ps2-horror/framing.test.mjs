import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stateAt,FRAME_COUNT,FPS} from './timeline.mjs';
const minus=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>a.map(v=>v/Math.hypot(...a));
function project(c,z,fov){
 const eye=[c.x,c.y,c.z],forward=norm(minus([c.lookX,c.lookY,c.lookZ],eye)),right=norm(cross(forward,[0,1,0])),up=cross(right,forward),f=Math.tan(fov*Math.PI/360),p=[];
 // Deliberately larger than the native sedan: body/mirror width 2.16, height 1.655, length 4.8.
 for(const x of [-1.12,1.12])for(const y of [-.04,1.73])for(const zz of [-2.50,2.50]){
  const ray=minus([x,y,z+zz],eye),d=dot(ray,forward);
  assert.ok(d>0);p.push([dot(ray,right)/d/f/(9/16),dot(ray,up)/d/f]);
 }
 return p;
}
test('conservative car envelope inside same camera crop gate at all 360 native timestamps',()=>{
 let maxX=0,maxY=0,widest=0;
 for(let i=0;i<FRAME_COUNT;i++){
  const s=stateAt(i/FPS),c=s.camera; let fov=c.fov,p=project(c,s.z,fov);
  for(let n=0;n<9&&p.some(v=>Math.abs(v[0])>.88||Math.abs(v[1])>.83);n++){
    fov=Math.min(82,fov+2.8);p=project(c,s.z,fov);
  }
  const x=Math.max(...p.map(v=>Math.abs(v[0]))),y=Math.max(...p.map(v=>Math.abs(v[1])));
  maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);widest=Math.max(widest,fov);
  assert.ok(x<.94&&y<.91,'frame '+i+' '+x+' '+y+' fov '+fov);
 }
 console.log(JSON.stringify({frames:FRAME_COUNT,conservativeMaxAbsX:maxX,conservativeMaxAbsY:maxY,widestFov:widest}));
});
