/* Analytic Float32 matrix/axis-box cross-check of unchanged actual sample footprint.
   This does not render pixels and cannot substitute for browser controls. */
import {state,instancePose,materialIndex,MATERIAL_SHADES} from './timeline.mjs';
import assert from 'node:assert/strict';
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),norm=a=>a.map(x=>x/Math.hypot(...a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],tan=Math.tan(Math.PI/8);
const keys=[0,36,96,156,216,276,336,396,468,539],expected=[0,1,4,7,10,12,15,18,21,23],output=[];
for(const i of keys){const q=state(i/60,'faixa'),live=q.blocks.filter(Boolean),dir=norm(sub(q.target,q.camera)),right=norm(cross(dir,[0,1,0])),up=cross(right,dir);
 function h(d,b){const m=instancePose(b),lo=[m.x-m.sxz/2,m.y-m.sy/2,m.z-m.sxz/2],hi=[m.x+m.sxz/2,m.y+m.sy/2,m.z+m.sxz/2];let tmin=0,tmax=Infinity,axis=-1,sign=0;for(let j=0;j<3;j++){if(Math.abs(d[j])<1e-12){if(q.camera[j]<lo[j]||q.camera[j]>hi[j])return null;continue}let a=(lo[j]-q.camera[j])/d[j],z=(hi[j]-q.camera[j])/d[j],sg=-1;if(a>z){[a,z]=[z,a];sg=1}if(a>tmin){tmin=a;axis=j;sign=sg}tmax=Math.min(tmax,z);if(tmin>tmax)return null;}const tone=materialIndex(b.x,b.z);return {id:b.i,L:b.L,t:tmin,axis,sign,tone,shade:MATERIAL_SHADES[tone]};}
 let selected,cx,cy;
 for(const b of [...live].reverse()){const m=instancePose(b),v=sub([m.x,m.y,m.z],q.camera),d=norm(v),hits=live.map(b=>h(d,b)).filter(Boolean).sort((a,b)=>a.t-b.t);if(hits[0].id===b.i){selected=b.i;let depth=dot(v,dir);cx=Math.round(360+360*dot(v,right)/(depth*tan*720/1280));cy=Math.round(640-640*dot(v,up)/(depth*tan));break;}}
 let count=0,contrasted=0,rows=[];
 for(let y=Math.floor(cy/4)-1;y<=Math.floor(cy/4)+1;y++)for(let x=Math.floor(cx/4)-1;x<=Math.floor(cx/4)+1;x++){const rx=((x+.5)*4-360)/360*tan*720/1280,ry=(640-(y+.5)*4)/640*tan,d=norm(dir.map((v,j)=>v+right[j]*rx+up[j]*ry)),a=live.map(b=>h(d,b)).filter(Boolean).sort((a,b)=>a.t-b.t);const front=a[0],rear=a[1]||null;if(front?.id===selected){count++;if(!rear||front.L!==rear.L||front.tone!==rear.tone)contrasted++;}rows.push({x,y,front,rear});}
 assert.equal(selected,expected[keys.indexOf(i)]);assert.equal(count,9);assert.equal(contrasted,9);
 if(i===276)assert.ok(rows.every(r=>r.front.id===12&&r.rear.id===9&&r.front.L===r.rear.L&&r.front.tone!==r.rear.tone));
 if(i===468)assert.ok(rows.every(r=>r.front.id===21&&r.rear.id===18&&r.front.L===r.rear.L&&r.front.tone!==r.rear.tone));
 output.push({i,selected,x:cx,y:cy,count,contrasted,front:rows[0].front,rear:rows[0].rear});
}
console.log(JSON.stringify(output));
