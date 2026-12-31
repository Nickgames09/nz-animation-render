import test from 'node:test';import assert from 'node:assert/strict';import {blocks,house,yard,shotAt,DUR,FPS,T_SLAM,Y0,phases,cameraAt,progressAt} from './build-plan.mjs';
const key=b=>[b.x,b.L,b.z].join(',');
test('14s 60fps, cottage exists before any new decorative voxel',()=>{
 assert.equal(DUR,14);assert.equal(FPS,60);assert.equal(DUR*FPS,840);
 assert.ok(house.length>100&&blocks.length>300);
 assert.equal(new Set([...house,...blocks].map(key)).size,house.length+blocks.length);
 assert.ok(blocks.every(b=>b.T-b.D>=1.42&&b.T<=T_SLAM));
 assert.equal(progressAt(0).done,0);assert.equal(progressAt(1.4).done,0);
});
test('six explicit stages with monotonic progress and complete reveal',()=>{
 assert.equal(phases.length,6);assert.equal(progressAt(DUR).pct,100);assert.equal(progressAt(DUR).done,blocks.length);
 let last=0;for(let f=0;f<DUR*FPS;f++){const p=progressAt(f/FPS);assert.ok(p.done>=last);assert.equal(p.pct===100,p.done===blocks.length);last=p.done;}
 const range=g=>blocks.filter(b=>b.group===g);
 assert.ok(Math.max(...range('base').map(b=>b.T))<Math.min(...range('hall').map(b=>b.T)));
 assert.ok(Math.max(...range('hall').map(b=>b.T))<Math.min(...range('left').map(b=>b.T)));
 assert.ok(Math.max(...range('right').map(b=>b.T))<Math.min(...range('details').map(b=>b.T)));
 assert.ok(progressAt(3.5).pct>=25&&progressAt(6.5).pct>=58&&progressAt(9.75).pct>=90);
});
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const d=Math.hypot(...a);return a.map(x=>x/d)};
function project(p,c){const f=unit(sub(c.target,c.position)),r=unit(cross(f,[0,1,0])),up=cross(r,f),q=sub(p,c.position),z=dot(q,f),k=Math.tan(Math.PI/8);return [360+360*dot(q,r)/(z*k*(720/1280)),640-640*dot(q,up)/(z*k)];}
function bounds(t){
 const c=cameraAt(t),active=blocks.filter(b=>t>=b.T-b.D),list=t<1.43||t>=11.74?[...house,...active]:[2,3].includes(shotAt(t))?active.filter(b=>b.group==='hall'):active;
 const out=[Infinity,-Infinity,Infinity,-Infinity];
 for(const b of list){let h=0;if('T'in b&&t<b.T){const u=(t-(b.T-b.D))/b.D;h=b.h0*(1-u*u)}
 for(const dx of [-.6,.6])for(const dy of [0,1.2])for(const dz of [-.6,.6]){const [x,y]=project([b.x+dx,Y0+b.L+h+dy,b.z+dz],c);out[0]=Math.min(out[0],x);out[1]=Math.max(out[1],x);out[2]=Math.min(out[2],y);out[3]=Math.max(out[3],y);}}
 return out;
}
test('camera frames active falling and landed voxels, full house at opening and reveal',()=>{
 for(let f=0;f<DUR*FPS;f+=4){const t=f/FPS,b=bounds(t);assert.ok(b[0]>=15&&b[1]<=705&&b[2]>=55&&b[3]<=1140,`frame ${f}: ${b}`);}
 assert.ok(bounds(13.99)[0]>20&&bounds(13.99)[1]<700);
});
test('seek and phase are deterministic after reverse ordering',()=>{
 const ts=[0,1.4,2,3.52,5.12,6.5,7.3,9.6,11.72,13.98];
 const run=a=>a.map(t=>JSON.stringify([cameraAt(t),progressAt(t)]));
 assert.deepEqual(run(ts),run([...ts].reverse()).reverse());
});

test('yard decoration rests on ground and does not occupy building floor or house',()=>{assert.ok(yard.length>60);for(const d of yard){assert.ok(d.y-d.sy/2>=Y0-1e-6);assert.ok(d.x-d.sx/2>=-14.5&&d.x+d.sx/2<=14.5);assert.ok(d.z-d.sz/2>=-6.5&&d.z+d.sz/2<=10.5);for(const b of [...blocks,...house].filter(b=>b.L===0)){assert.ok(Math.abs(d.x-b.x)>=(d.sx+.99)/2||Math.abs(d.z-b.z)>=(d.sz+.99)/2,JSON.stringify([d,b]));}}});

test('close shots never conceal active incoming blocks and all finish on their designated decorative grid',()=>{for(let f=0;f<DUR*FPS;f++){let t=f/FPS;let shot=shotAt(t);if([2,3].includes(shot))assert.ok(blocks.filter(b=>t>=b.T-b.D&&t<b.T).every(b=>b.group==='hall'));}assert.ok(blocks.every(b=>Number.isInteger(b.x)&&Number.isInteger(b.L)&&Number.isInteger(b.z)&&b.L>=0));assert.ok(blocks.every(b=>b.T+.16<DUR));});
