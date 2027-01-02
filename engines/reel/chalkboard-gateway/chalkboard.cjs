// Source-only candidate. No render, media, captions, episodes or central gateway changes.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const PIN='8759c686e8932a96451ce9281e27367e8194ea75';
const FRAME=read('camera-frame.js'),HELPERS=read('helpers.js');
const manifest=JSON.parse(read('provenance.json'));
if(sha(FRAME)!==manifest.camera_frame_sha256||sha(HELPERS)!==manifest.helpers_sha256)throw Error('source changed');
const camera=vm.runInNewContext(FRAME.slice(FRAME.indexOf('function camera('),FRAME.indexOf('function frame('))+';camera',{clamp});
const profiles={
 mosaico:[
 [[100,210],[620,210]],[[150,290],[570,290],[570,510],[150,510],[150,290]],
 [[150,290],[570,510]],[[570,290],[150,510]],[[150,610],[570,610],[570,830],[150,830],[150,610]],
 [[150,610],[570,830]],[[570,610],[150,830]],[[150,930],[570,930],[570,1120],[150,1120],[150,930]],
 [[150,930],[570,1120]],[[570,930],[150,1120]]],
 trilha:[
 [[110,210],[610,210]],[[135,305],[230,305],[230,415],[340,415],[340,525]],
 [[340,525],[440,525],[440,370],[570,370]],[[570,370],[570,625],[465,625]],
 [[465,625],[465,735],[350,735],[350,625],[220,625]],[[220,625],[165,680],[165,815],[270,815]],
 [[270,815],[270,920],[400,920]],[[400,920],[510,920],[510,1000],[610,1000]],
 [[610,1000],[610,1120],[465,1120]],[[465,1120],[355,1120],[355,1050],[215,1050],[215,1120],[110,1120]]]
};
const times=[[0,1.1],[.62,1.75],[1.55,2.48],[2.25,3.10],[3,4.30],[4.05,4.95],[4.75,5.7],[5.55,6.95],[6.7,7.8],[7.55,539/60]];
const len=p=>p.reduce((acc,q,i)=>acc+(i?Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]):0),0);
function preset(p){
 if(!p||Object.getPrototypeOf(p)!==Object.prototype||Object.keys(p).length!==1||typeof p.esquema!=='string'||!Object.hasOwn(profiles,p.esquema))throw Error('closed chalkboard preset');
 return profiles[p.esquema].map((pts,i)=>({pts:pts.map(p=>p.slice()),begin:times[i][0],end:times[i][1],color:['y','w','b','r'][i%4],width:6,seed:31+i}));
}
function state(p,f){
 if(!Number.isInteger(f)||f<0||f>=540)throw Error('frame outside native cadence');
 const cam=camera(f/60),strokes=preset(p);
 const ink=strokes.map(s=>len(s.pts)*clamp((f/60-s.begin)/(s.end-s.begin))).reduce((a,b)=>a+b,0);
 let bounds=[Infinity,-Infinity,Infinity,-Infinity];
 for(const s of strokes)for(const pt of s.pts){const x=cam.x+pt[0]*cam.z,y=cam.y+pt[1]*cam.z,margin=14*cam.z;bounds=[Math.min(bounds[0],x-margin),Math.max(bounds[1],x+margin),Math.min(bounds[2],y-margin),Math.max(bounds[3],y+margin)]}
 return {camera:cam,ink,bounds};
}
function compile(p){
 const strokes=preset(p);
 return HELPERS+
 'const ids=["fase-1","fase-2","fase-3","fase-4","fase-5","fase-6"];\n'+
 'if(RS.story.beats.map(b=>b.id).join("|")!==ids.join("|")) throw Error("brief divergente");\n'+
 'const strokes='+JSON.stringify(strokes)+';\n'+
 'const scene=draw((g,k)=>{for(const s of strokes)ch(s.pts,seg(k.t,s.begin,s.end),C[s.color],s.width,s.seed)});\n'+
 FRAME+
 'globalThis.nzChalkboardState=t=>{const cam=camera(t),ink=strokes.map(s=>len(s.pts)*clamp((t-s.begin)/(s.end-s.begin))).reduce((a,b)=>a+b,0);let bounds=[Infinity,-Infinity,Infinity,-Infinity];for(const s of strokes)for(const pt of s.pts){const x=cam.x+pt[0]*cam.z,y=cam.y+pt[1]*cam.z,margin=14*cam.z;bounds=[Math.min(bounds[0],x-margin),Math.max(bounds[1],x+margin),Math.min(bounds[2],y-margin),Math.max(bounds[3],y+margin)]}return{camera:cam,ink,bounds}};\n'+
 'RS.cues=()=>[];RS.define({init(){stage=RS.mk(720,1280);stageG=stage.getContext("2d")},scenes:ids.map(()=>frame),transition:"cut",transDur:0,caption:()=>{},sound:{}});\n';
}
module.exports={preset,state,compile,PIN};

