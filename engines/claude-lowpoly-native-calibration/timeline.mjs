export const FPS=30,DURATION=8,FRAME_COUNT=240;
const TAU=2*Math.PI,clamp=x=>Math.max(0,Math.min(1,x));
export const PROFILES=['bloco','prisma'];
export function compile(q){if(!q||Object.keys(q).sort().join(',')!=='duration,fps,profile,version'||q.version!==1||q.fps!==30||q.duration!==8||!PROFILES.includes(q.profile))throw Error('closed calibration');return Object.freeze({...q});}
function ramp(t,T,e=.28){t=Math.max(0,Math.min(T,t));const d=T-e;return t<e?t*t/(2*e*d):t>T-e?1-(T-t)**2/(2*e*d):(t-e/2)/d;}
export function sceneAt(seconds,profile='prisma'){const t=Math.max(0,Math.min(239/30,seconds)),f=Math.round(t*FPS),u=t<=4?ramp(t,4):1-ramp(t-4,4),h=1.24-.82*u,L=2.6,r=.12,bottom=.20+r,top=bottom+Math.sqrt(L*L-4*h*h),theta=TAU*1.35*t/8;return {f,t,h,L,r,bottom,top,theta,profile,phase:t<=4?'ascenso':'retorno',cam:[3.1,3.25,8.9],look:[0,1.8,0]};}
