// Neutral present-and-respond blocking, absolute time, native pose angles only.
// No generated images, no motion noise, no camera oscillation, no new rig.
// Each row: seconds, left [swing,out,bend], right [...], head [nod,turn,tip], lean/twist/roll.
const A=[
 [0,[12,8,25],[20,8,28],[-2,10,-4],[3,-8,-2]],
 [.52,[7,7,20],[65,10,43],[-11,4,-2],[-3,0,0]],
 [1.16,[25,7,45],[101,13,12],[-4,19,4],[-8,12,-4]],
 [1.72,[39,8,52],[58,8,64],[7,24,-4],[2,16,3]],
 [2.34,[65,11,28],[24,8,30],[-9,10,5],[-5,-5,-3]],
 [3.04,[20,6,42],[54,11,42],[5,26,-4],[5,12,2]],
 [3.65,[12,7,16],[31,8,20],[-5,12,0],[-2,3,0]],
 [4,[5,6,12],[10,6,15],[2,2,0],[0,0,0]]
];
const B=[
 [0,[8,6,13],[12,7,16],[4,-13,2],[1,6,1]],
 [.35,[22,7,29],[7,7,18],[-5,-20,-3],[-3,-4,-2]],
 [.94,[49,8,65],[20,8,37],[8,-22,4],[6,-12,3]],
 [1.48,[30,8,43],[75,12,32],[-10,-9,-5],[-6,-4,-4]],
 [2.08,[82,12,29],[28,8,50],[-6,-25,3],[-4,-13,2]],
 [2.71,[45,9,55],[20,8,24],[9,-18,-2],[7,-9,-3]],
 [3.26,[18,7,24],[64,10,39],[-8,-8,4],[-5,0,2]],
 [3.78,[10,7,15],[28,8,26],[6,-22,-2],[3,-5,0]],
 [4,[6,6,12],[10,6,16],[0,-6,0],[0,0,0]]
];
const mix=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
export function actingAt(gesture,t,duration){
 const rows=gesture==='apontar'?A:gesture==='reacao'?B:null;if(!rows)return null;
 if(!Number.isFinite(t)||!Number.isFinite(duration)||duration<=0)throw Error('invalid acting time');
 const s=Math.max(0,Math.min(4,t*4/duration));let i=0;
 while(i<rows.length-2&&s>rows[i+1][0])i++;
 const a=rows[i],b=rows[i+1],w=(s-a[0])/(b[0]-a[0]),u=w*w*(3-2*w);
 const [lean,twist,roll]=mix(a[4],b[4],u);
 const armL=mix(a[1],b[1],u),armR=mix(a[2],b[2],u);armL[1]=Math.min(armL[1],7);armR[1]=Math.min(armR[1],7);
 return {armL,armR,head:mix(a[3],b[3],u),lean,twist:twist*.75,roll,face:gesture==='apontar'?(s<2.34?'smile':'happy'):(s<.94?'sideeye':'happy')};
}
