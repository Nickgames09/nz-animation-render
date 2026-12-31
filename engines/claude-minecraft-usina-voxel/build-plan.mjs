/* Fictional decorative block sculpture. Abstract nonfunctional shapes only. */
export const DUR=6,FPS=60,T_SLAM=4.66;
export const blocks=[];
const add=(group,type,x,L,z)=>{let b={group,type,x,L,z,T:.1,D:.22,h0:2.7,sq:.18,spin:((blocks.length*53)%17-8)*.053};blocks.push(b);return b;};
function sched(list,a,b){list.forEach((v,i)=>v.T=a+(b-a)*i/Math.max(1,list.length-1))}
const fillHall=(L,type)=>{let p=[];for(let z=-2;z<=2;z++)for(let x=-3;x<=3;x++)p.push(add('hall',type,x,L,z));return p};
function towerLayer(L,r,type){
 let p=[];for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
   if(Math.hypot(dx,dz)>r+.03)continue;
   for(const [x,g] of [[-7,'left'],[7,'right']])p.push(add(g,type,x+dx,L,-1+dz));
 }return p;
}
sched([...fillHall(0,'cobble'),...towerLayer(0,2.3,'cobble')],.10,.72);
for(let L=1;L<=3;L++){
 let p=[];
 for(let z=-2;z<=2;z++)for(let x=-3;x<=3;x++){
   if(Math.abs(x)!==3&&Math.abs(z)!==2)continue;
   let type=L===1?'stone':L===2&&z===2&&Math.abs(x)===2?'glass':L===2?'stone':'teal';
   if(x===0&&z===2&&L<3)type='sign';
   p.push(add('hall',type,x,L,z));
 }
 sched(p,.65+(L-1)*.7,1.22+(L-1)*.7);
}
sched(fillHall(4,'roof'),2.75,3.40);
const sign=[];
for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++)sign.push(add('hall','teal',x,5,z));
sched(sign,3.47,3.78);
// Twin sculptural exterior towers, filled voxel slices. No internal components/function.
const radii=[2.3,2.25,1.8,1.7,1.75,2.25,2.3];
for(let L=1;L<=6;L++){
 const type=L===3?'teal':L===6?'roof':'stone';
 const p=towerLayer(L,radii[L],type);
 sched(p,.73+(L-1)*.58,1.21+(L-1)*.58);
}
const accent=add('hall','sign',0,6,0);Object.assign(accent,{T:T_SLAM,D:.26,h0:4.5,sq:.36,spin:0});

