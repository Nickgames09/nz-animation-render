export const FPS=60,DURATION=15,FRAME_COUNT=FPS*DURATION,WALK_START=.75,WALK_END=5.31,STEPS=6;
export const START=[-4.05,.05],END=[-1.65,.55];
const dx=END[0]-START[0],dz=END[1]-START[1],DIST=Math.hypot(dx,dz);
export const DIR=[dx/DIST,dz/DIST],YAW=Math.atan2(dx,dz)*180/Math.PI;
const C=x=>Math.max(0,Math.min(1,x)), S=(a,b,x)=>{const p=C((x-a)/(b-a));return p*p*(3-2*p)};
const L=(a,b,q)=>a+(b-a)*q;
const poses=[[0,0],[1,0],[1,2],[3,2],[3,4],[5,4],[5,5]].map(p=>p.map(x=>DIST*x/5));
export function gaitAt(raw){
 const t=Math.max(0,Math.min(DURATION-1/FPS,raw)),u=C((t-WALK_START)/(WALK_END-WALK_START))*STEPS;
 const step=Math.min(STEPS-1,Math.floor(u)), f=u-step, q=S(0,1,f),swing=step%2===0?'L':'R',support=swing==='L'?'R':'L';
 const targets=poses[step].map((x,i)=>L(x,poses[step+1][i],q)), lift=.19*Math.sin(Math.PI*f)**2, pelvis=(targets[0]+targets[1])/2;
 const moving=t>WALK_START&&t<WALK_END, strength=moving?Math.sin(Math.PI*f):0;
 const hip=1.76+.038*strength*strength;
 const a={step:moving?step:-1,swing,support,pelvis,hip,L:{s:targets[0],clearance:moving&&swing==='L'?lift:0},R:{s:targets[1],clearance:moving&&swing==='R'?lift:0},
   x:START[0]+DIR[0]*pelvis,z:START[1]+DIR[1]*pelvis,phase:u*Math.PI,walk:moving?Math.min(1,S(0,.5,u),1-S(STEPS-.5,STEPS,u)):0};
 return a;
}
// Native leg: hip->knee 1; sole's center is (0,-.95,.05) in knee coordinates.
// Solve in sagittal plane, account for the tilted sole's support extent.
const LOW=Math.hypot(.95,.05),DELTA=Math.atan2(.05,.95);
export function soleFK(alpha,beta){
 const a=alpha+beta,y=-Math.cos(alpha)-.95*Math.cos(a)-.05*Math.sin(a),
 z=-Math.sin(alpha)-.95*Math.sin(a)+.05*Math.cos(a),
 extent=.065*Math.abs(Math.cos(a))+.585*Math.abs(Math.sin(a));
 return {y,z,extent};
}
function ik(y,z){
 const r=Math.hypot(y,z);
 if(r>1+LOW-.00001||r<Math.abs(1-LOW)+.00001)throw Error('native leg unreachable '+r);
 const b=Math.acos(Math.max(-1,Math.min(1,(r*r-1-LOW*LOW)/(2*LOW))));
 const alpha=Math.atan2(-z,-y)-Math.atan2(LOW*Math.sin(b),1+LOW*Math.cos(b));
 return {alpha,beta:b+DELTA};
}
export function solveLeg(z,hip,clearance){
 let y=.16+clearance-hip,ab;
 // Root-finding over actual foot support extent. Newton/relaxation can oscillate,
 // so bracket a physical sole center then bisection; each evaluation is exact FK.
 let lo=.035+clearance-hip, hi=.67+clearance-hip;
 const res=y=>{let a=ik(y,z),f=soleFK(a.alpha,a.beta);return hip+f.y-f.extent-clearance;};
 let r0=res(lo),r1=res(hi);
 if(r0>0||r1<0)throw Error('sole root unbracketed '+JSON.stringify({z,hip,clearance,r0,r1}));
 for(let i=0;i<52;i++){y=(lo+hi)/2;let r=res(y);if(r>0)hi=y;else lo=y;}
 ab=ik((lo+hi)/2,z);return ab;
}
function track(t,keys){let i=1;while(i<keys.length&&t>keys[i][0])i++;if(i===keys.length)return keys.at(-1)[1].slice();const [a,A]=keys[i-1],[b,B]=keys[i],q=S(a,b,t);return A.map((x,j)=>L(x,B[j],q));}
export function stateAt(raw){
 const t=Math.max(0,Math.min(DURATION-1/FPS,raw)),gait=gaitAt(t);
 const turn=S(5.25,6.55,t),notice=S(5.65,6.6,t)*(1-S(7.25,8.25,t));
 const grip=S(7.35,8.18,t)*(1-S(10.32,10.92,t)),pictureAngle=Math.PI*(1-S(8.2,10.3,t));
 const laugh=S(11.25,12.1,t),point=S(5.77,6.26,t)*(1-S(7.06,7.78,t));
 const camera=track(t,[[0,[2.4,6.65,22.5,-.95,3.0,.1]],[5.31,[1.7,6.10,19.6,.1,3.2,.2]],[8.1,[1.7,6.1,19.3,.25,3.25,.25]],[12.7,[1.55,6.05,19.0,.25,3.25,.25]],[15,[1.5,6.0,18.9,.25,3.25,.25]]]);
 return {t,gait,turn,notice,grip,pictureAngle,laugh,point,camera,wrong:t<10.3,solved:t>=10.3};
}
