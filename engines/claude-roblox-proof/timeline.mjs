export const FPS=30,DURATION=9,FRAME_COUNT=270;
export const STOPS=[
 {t0:0,t1:1.32,a:[-.7,-12.5],b:[-.1,-10.4],top:1.5},
 {t0:2.25,t1:3.0,a:[1,-6],b:[1,-2],top:1.7},
 {t0:4.12,t1:4.95,a:[-.8,2],b:[-.9,6],top:1.9},
 {t0:6.10,t1:6.85,a:[.95,10],b:[.95,12.05],top:2.2}
];
export const HEIGHT=[1.8,2.25,2.55];
export const CENTERS=[[-.9,-12],[.9,-4],[-.9,4],[.9,12]];
export const DEPTH=5.8,WIDTH=6.2;
export const SUPPORT=(x,z,i)=>Math.abs(x-CENTERS[i][0])<WIDTH/2-.55&&Math.abs(z-CENTERS[i][1])<DEPTH/2-.55;
export function referenceAt(t){
 let i=0;while(i<STOPS.length-1&&t>=STOPS[i+1].t0)i++;
 const s=STOPS[i],n=STOPS[i+1],air=!!n&&t>s.t1,clamp=x=>Math.max(0,Math.min(1,x));
 const k=clamp((t-(air?s.t1:s.t0))/((air?n.t0:s.t1)-(air?s.t1:s.t0)));
 const end=air?n.a:s.b,start=air?s.b:s.a;
 return {i,k,air,x:start[0]+(end[0]-start[0])*k,z:start[1]+(end[1]-start[1])*k,y:air?s.top+(n.top-s.top)*k+4*k*(1-k)*HEIGHT[i]:s.top};
}
