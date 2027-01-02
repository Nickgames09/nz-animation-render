'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8'),sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const manifest=JSON.parse(read('provenance.json')),helpers=read('helpers.js'),geometry=read('geometry-native.js');
for(const [name,bytes] of [['helpers.js',helpers],['geometry-native.js',geometry],['LICENSE-upstream.txt',read('LICENSE-upstream.txt')]])if(sha(bytes)!==manifest[name+'_sha256'])throw Error('native fragment changed');
const presets={
 'inclinado-acelera':{start:[54,440],finish:[666,775],S0:144,V0:27,ACC:2.5,seed:71,mode:'sky'},
 'suave-freia':{start:[64,560],finish:[656,790],S0:155,V0:58,ACC:-4,seed:73,mode:'land'}
};
function preset(p){
 if(!p||Object.getPrototypeOf(p)!==Object.prototype||Object.keys(p).length!==1||typeof p.perfil!=='string'||!Object.hasOwn(presets,p.perfil))throw Error('closed neutral calibration preset');
 return JSON.parse(JSON.stringify(presets[p.perfil]));
}
function compile(p){
 const cfg=preset(p);
 return '(() => {\n'+helpers+
 'const ids=["fase-1","fase-2","fase-3","fase-4","fase-5","fase-6"];if(RS.story.beats.map(b=>b.id).join("|")!==ids.join("|"))throw Error("IDs");\n'+
 'const CFG='+JSON.stringify(cfg)+';\n'+
 'const {start,finish,S0,V0,ACC}=CFG,len=Math.hypot(finish[0]-start[0],finish[1]-start[1]),ux=(finish[0]-start[0])/len,uy=(finish[1]-start[1])/len,theta=Math.atan2(uy,ux),SCALE=1.2,R=27*SCALE,AX=43*SCALE;let bg,last;\n'+
 geometry+
 'const W=258,H=220;function label(p){return "S "+p.s.toFixed(1)+" / V "+p.speed.toFixed(1)}\n'+
 'function detail(t){const p=pose(t);return{...p,label:label(p),detector:[p.center[0]-W/2,p.center[1]-H/2,p.center[0]+W/2,p.center[1]+H/2],len,ux,uy,R,AX,start,finish,S0,V0,ACC}}\n'+
 'function init(){bg=chart(CFG.seed,CFG.mode)}\n'+
 'function frame(g,k){const p=pose(k.t),d=detail(k.t);g.drawImage(bg,0,0,720,1280);line(g,[start,finish],C.ink,4);\n'+
 'for(const w of p.wheels){g.save();g.translate(...w.c);g.rotate(theta+p.rot);shape(g,circP(0,0,R),C.cream,[-R,R,-R,R],7,3);line(g,[[-R*.68,0],[R*.68,0]],C.teal,5);line(g,[[0,-R*.68],[0,R*.68]],C.red,5);disc(g,0,0,4,C.ink);g.restore()}\n'+
 'g.save();g.font="700 22px "+M;const width=g.measureText(d.label).width+20;g.restore();const x=RS.clamp(d.detector[0]-2,16,704-width),y=d.detector[1]-42;last={label:d.label,chip:[x,y,x+width,y+34],width};\n'+
 'box(g,{u:1},0,p.center[0],p.center[1],W,H,d.label,"top");}\n'+
 'RS.cues=()=>[];RS.define({init,scenes:ids.map(()=>frame),transition:"cut",transDur:0,caption:()=>{},sound:{}});globalThis.nzCollageState=detail;globalThis.nzCollageMeasure=()=>last;\n})();\n';
}
module.exports={preset,compile};
