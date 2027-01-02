// Neutral rigid mechanical parallelogram: no old stairs, motivational plot, text or orbit.
export const FPS=60,N=360,DURATION=6,LENGTH=280,WIDTH=360,PRESETS=['direita','esquerda'];
const round=x=>Number(x.toFixed(9));
export function state(t,profile){if(!PRESETS.includes(profile))throw Error('closed profile');const u=Math.max(0,Math.min(1,t/DURATION));const p=profile==='esquerda'?u:1-u,theta=.55+2.04*p,dx=round(LENGTH*Math.cos(theta)),dy=round(-LENGTH*Math.sin(theta));
 const A=[360,1080],B=[720,1080],C=[round(A[0]+dx),round(A[1]+dy)],D=[round(B[0]+dx),round(B[1]+dy)];
 const plate={x:C[0],y:round(C[1]-156),width:WIDTH,height:156},mark=[round((C[0]+D[0])/2),round(C[1]-78)];return{t:round(t),u:round(u),A,B,C,D,plate,mark};
}
export function audit(q){const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);const len=[dist(q.A,q.C),dist(q.B,q.D),dist(q.A,q.B),dist(q.C,q.D)],error=Math.max(Math.abs(len[0]-LENGTH),Math.abs(len[1]-LENGTH),Math.abs(len[2]-WIDTH),Math.abs(len[3]-WIDTH));const contact=Math.max(Math.abs(q.plate.x-q.C[0]),Math.abs(q.plate.y+q.plate.height-q.C[1]),Math.abs(q.plate.x+q.plate.width-q.D[0]),Math.abs(q.plate.y+q.plate.height-q.D[1]));return{error,contact,clearance:q.A[1]-q.C[1],bounds:[Math.min(q.A[0],q.C[0])-36,q.plate.y-10,Math.max(q.B[0],q.D[0])+36,q.A[1]+36]};}
