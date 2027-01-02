'use strict';
// Route from surface horizontally out of model, then through shared ordered corridor.
// The caller validates label rank and actual projection; partial reveal is arclength preserving.
function leaderRoute(ax,ay,ey,a){
 if(![ax,ay,ey,a].every(Number.isFinite)||a<0||a>1)throw Error('leader route data');
 if(a===0)return [[ax,ay],[ax,ay]];
 if(ax>=630)throw Error('anchor outside shared corridor');
 const full=[[ax,ay],[630,ay],[670,ey],[700,ey]],lengths=full.slice(1).map((p,i)=>Math.hypot(p[0]-full[i][0],p[1]-full[i][1]));
 let rem=a*lengths.reduce((s,v)=>s+v,0),out=[full[0]];
 for(let i=0;i<lengths.length;i++){const l=lengths[i],p=full[i],q=full[i+1];if(rem>=l){out.push(q);rem-=l;}else{const k=rem/l;out.push([p[0]+k*(q[0]-p[0]),p[1]+k*(q[1]-p[1])]);break;}}
 return out;
}
module.exports={leaderRoute};
