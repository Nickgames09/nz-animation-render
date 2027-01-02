export const FPS=60,DURATION=15,FRAME_COUNT=FPS*DURATION,WALK_START=.08,WALK_END=5.31,STEPS=6;
export const START=[-2.55,-2.0],END=[-1.65,.55];
const dx=END[0]-START[0],dz=END[1]-START[1],DIST=Math.hypot(dx,dz);
export const DIR=[dx/DIST,dz/DIST],YAW=Math.atan2(dx,dz)*180/Math.PI;
const C=x=>Math.max(0,Math.min(1,x)), S=(a,b,x)=>{const p=C((x-a)/(b-a));return p*p*(3-2*p)};
const L=(a,b,q)=>a+(b-a)*q;
const poses=[[0,0],[1,0],[1,2],[3,2],[3,4],[5,4],[5,5]].map(p=>p.map(x=>DIST*x/5));
export function gaitAt(raw){
 const t=Math.max(0,Math.min(DURATION-1/FPS,raw)),u=C((t-WALK_START)/(WALK_END-WALK_START))*STEPS;
 const step=Math.min(STEPS-1,Math.floor(u)), f=u-step, q=S(0,1,f),swing=step%2===0?'L':'R',support=swing==='L'?'R':'L';
 const targets=poses[step].map((x,i)=>L(x,poses[step+1][i],q)), lift=.12*Math.sin(Math.PI*f)**2, pelvis=(targets[0]+targets[1])/2;
 const moving=t>WALK_START&&t<WALK_END, strength=moving?Math.sin(Math.PI*f):0;
 const zz=targets.map(a=>a-pelvis+.05),cl=[moving&&swing==='L'?lift:0,moving&&swing==='R'?lift:0];
 const hip=moving?Math.min(...zz.map((a,i)=>reachHip(a,cl[i])))-.016*Math.sin(Math.PI*u/STEPS)**2:2.015;
 const a={step:moving?step:-1,swing,support,pelvis,hip,L:{s:targets[0],clearance:moving&&swing==='L'?lift:0},R:{s:targets[1],clearance:moving&&swing==='R'?lift:0},
   x:START[0]+DIR[0]*pelvis,z:START[1]+DIR[1]*pelvis,phase:u*Math.PI,walk:moving?Math.min(1,S(0,.5,u),1-S(STEPS-.5,STEPS,u)):0};
 return a;
}
// Existing sole/shoe meshes receive ankle compensation around the unchanged sole center.
// No bone, limb length or geometry is replaced. Flat sole's support extent is .065.
const LOW=Math.hypot(.95,.05),DELTA=Math.atan2(.05,.95);
export function soleFK(alpha,beta){const a=alpha+beta;return {y:-Math.cos(alpha)-.95*Math.cos(a)-.05*Math.sin(a),z:-Math.sin(alpha)-.95*Math.sin(a)+.05*Math.cos(a),extent:.065}}
function reachHip(z,clearance){return .065+clearance+Math.sqrt((1+LOW)**2-z*z)}
export function solveLeg(z,hip,clearance){const y=.065+clearance-hip,r=Math.hypot(y,z);if(r>1+LOW+1e-8||r<Math.abs(1-LOW))throw Error('unreachable');if(Math.abs(z-.05)<1e-10&&Math.abs(hip-2.015)<1e-10&&clearance===0)return {alpha:0,beta:0};
 let b=Math.acos(Math.max(-1,Math.min(1,(r*r-1-LOW*LOW)/(2*LOW))));if(b<=DELTA)b=-b;const alpha=Math.atan2(-z,-y)-Math.atan2(LOW*Math.sin(b),1+LOW*Math.cos(b));return {alpha,beta:b+DELTA};}
function track(t,keys){let i=1;while(i<keys.length&&t>keys[i][0])i++;if(i===keys.length)return keys.at(-1)[1].slice();const [a,A]=keys[i-1],[b,B]=keys[i],q=S(a,b,t);return A.map((x,j)=>L(x,B[j],q));}
const scalar=(t,keys)=>track(t,keys.map(([time,v])=>[time,[v]]))[0];
export function stateAt(raw){
 const t=Math.max(0,Math.min(DURATION-1/FPS,raw)),gait=gaitAt(t);
 const turn=S(5.10,6.18,t),notice=S(5.28,6.52,t)*(1-S(7.25,8.2,t));
 const grip=S(6.85,7.62,t)*(1-S(10.38,11.16,t)),pictureAngle=Math.PI*(1-S(7.68,10.35,t));
 const laugh=S(11.0,11.9,t),point=S(5.50,6.03,t)*(1-S(7.03,7.7,t));
 // Fixed observational framing; no camera shake/zoom used to pass freeze QA.
 const camera=[-6.506362579862037,5.5,16.914467174146353,-.35,3.05,0];
 const aHead=track(t,[[0,[0,-12,-3]],[.35,[4,15,3]],[.75,[-3,8,0]],[2.4,[2,4,0]],[4.8,[-3,18,0]],[5.6,[0,28,-8]],[6.4,[-8,35,8]],[7.2,[6,28,-4]],[8.05,[-6,30,3]],[9.1,[1,25,-3]],[10.4,[-9,22,5]],[10.85,[8,8,-6]],[11.45,[-5,-10,3]],[12,[4,0,-3]],[12.65,[-5,-15,4]],[13.15,[9,13,-6]],[13.75,[-3,-8,5]],[14.25,[6,4,-3]],[14.55,[-4,2,2]],[14.83,[8,-7,-3]],[15,[1,0,0]]]);
 const aLean=scalar(t,[[0,-2],[.35,5],[.8,3],[4.8,4],[5.5,2],[6.25,7],[7.45,7],[8.1,3],[9.4,1],[10.35,6],[10.85,-4],[11.4,5],[12.2,-2],[12.85,6],[13.4,-3],[14.1,4],[14.7,1],[15,0]]);
 const aRoll=scalar(t,[[0,-2],[.7,2],[4.8,0],[5.8,-6],[6.45,5],[7.3,-3],[8.1,2],[9.5,-1],[10.4,5],[11.1,-5],[12,4],[12.7,-5],[13.35,5],[14,0],[15,0]]);
 const aFree=track(t,[[0,[2,6,8]],[5.05,[3,6,8]],[5.8,[21,20,22]],[6.7,[8,12,11]],[7.35,[35,18,40]],[7.72,[54,27,43]],[8.25,[20,10,23]],[9.2,[20,13,30]],[10.35,[35,25,34]],[10.9,[48,32,31]],[11.5,[12,10,16]],[12.05,[24,18,25]],[12.65,[60,25,32]],[13.2,[30,14,50]],[13.75,[65,27,30]],[14.3,[20,14,18]],[14.6,[32,20,24]],[14.95,[2,6,8]],[15,[2,6,8]]]);
 const bHead=track(t,[[0,[1,12,4]],[.65,[-4,-14,-5]],[2.5,[0,-7,2]],[5.05,[0,-12,0]],[5.7,[8,-20,-9]],[6.3,[-6,-28,5]],[7.1,[3,-23,-4]],[7.9,[-8,-26,7]],[8.55,[4,-18,-3]],[9.5,[-4,-16,3]],[10.35,[8,-18,-7]],[10.9,[-8,-7,7]],[11.45,[9,-12,-4]],[12.05,[-2,0,3]],[12.65,[8,-10,-7]],[13.15,[-7,12,7]],[13.8,[6,-8,-3]],[14.4,[-3,0,2]],[14.62,[-5,6,4]],[14.9,[7,-4,-3]],[15,[0,0,0]]]);
 const bLeft=track(t,[[0,[3,8,8]],[.65,[15,12,19]],[2.2,[3,7,8]],[5.2,[7,10,12]],[5.95,[25,66,16]],[6.75,[32,53,27]],[7.45,[22,18,22]],[8.2,[9,10,12]],[10.25,[10,12,15]],[10.85,[40,38,32]],[11.5,[18,10,24]],[12.3,[58,28,30]],[12.9,[28,15,50]],[13.5,[64,27,35]],[14.15,[24,15,22]],[14.62,[34,21,25]],[14.95,[3,8,8]],[15,[3,8,8]]]);
 const bRight=track(t,[[0,[2,8,9]],[5,[3,8,8]],[5.7,[19,18,23]],[7,[5,7,9]],[8.2,[21,22,28]],[9,[4,8,10]],[10.45,[28,20,34]],[11.1,[52,27,28]],[11.75,[12,10,15]],[12.4,[25,19,30]],[13.0,[58,25,32]],[13.6,[25,15,40]],[14.2,[34,20,26]],[14.8,[2,8,9]],[15,[2,8,9]]]);
 const bLean=scalar(t,[[0,0],[.65,3],[5.15,1],[5.75,5],[6.45,-3],[7.5,3],[8.25,5],[9.6,1],[10.3,5],[11,-4],[11.6,4],[12.2,-3],[12.8,5],[13.4,-3],[14,3],[14.8,0],[15,0]]);
 // Directed "ah, está de cabeça para baixo!" reaction only. The near hand of A
 // opens in disbelief; B answers with its free hand and a nod. No grip/foot/camera
 // changes, and all offsets return analytically to zero before the reach is established.
 const ap=S(6.12,6.44,t)*(1-S(6.53,6.94,t));
 const at=S(6.12,6.43,t)*(1-S(6.50,6.84,t));
 const bp=S(6.25,6.60,t)*(1-S(6.69,7.04,t));
 const delta=(a,d,w)=>w===0?a:a.map((x,i)=>x+d[i]*w);
 const reactionAHead=delta(aHead,[9,-24,-9],ap);
 const reactionAFree=delta(aFree,[54,9,38],ap);
 const reactionBHead=delta(bHead,[15,13,-8],bp);
 const reactionBRight=delta(bRight,[42,7,35],bp);
 return {t,gait,turn,notice,grip,pictureAngle,laugh,point,camera,aHead:reactionAHead,aLean:aLean+4*at,aRoll:aRoll-5*at,aFree:reactionAFree,bHead:reactionBHead,bLeft,bRight:reactionBRight,bLean:bLean+4*bp,wrong:t<10.35,solved:t>=10.35};
}
