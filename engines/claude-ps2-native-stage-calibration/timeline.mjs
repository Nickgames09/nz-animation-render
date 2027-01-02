export const FPS=30,DURATION=12,FRAME_COUNT=360;
export const PROFILES=['blocos','prismas'];
export const R=.85,LOW=1.60,HIGH=4.05,L=HIGH-LOW,CIRC=2*L+2*Math.PI*R,SPEED=.78;
export function compile(q){if(!q||Object.keys(q).sort().join(',')!=='duration,fps,profile,version'||q.version!==1||q.fps!==30||q.duration!==12||!PROFILES.includes(q.profile))throw Error('closed native calibration');return Object.freeze({...q})}
export function point(raw){let s=((raw%CIRC)+CIRC)%CIRC;if(s<L)return {x:R,y:LOW+s,a:0};
 s-=L;if(s<Math.PI*R){const a=s/R;return{x:R*Math.cos(a),y:HIGH+R*Math.sin(a),a};}
 s-=Math.PI*R;if(s<L)return{x:-R,y:HIGH-s,a:Math.PI};
 s-=L;const a=Math.PI+s/R;return{x:R*Math.cos(a),y:LOW+R*Math.sin(a),a};}
export function stateAt(raw,profile='prismas'){const t=Math.max(0,Math.min(359/FPS,raw)),travel=SPEED*t,carrier=[point(.25+travel),point(.25+travel+CIRC/2)],marks=Array.from({length:12},(_,i)=>point(travel+i*CIRC/12));return {t,profile,travel,angle:travel/R,carrier,marks,cam:[2.5,2.83,9.85],look:[0,2.70,0]};}
