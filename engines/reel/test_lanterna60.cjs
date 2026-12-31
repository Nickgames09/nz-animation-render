const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'lanterna.js'),'utf8'),plan=JSON.parse(fs.readFileSync(path.join(__dirname,'lanterna60.json'),'utf8'));
let count=0;
const ctx=new Proxy({}, {get:(o,k)=>o[k]||((...a)=>{for(const v of a)if(typeof v==='number')assert(Number.isFinite(v),String(k));}),set:(o,k,v)=>(o[k]=v,true)});
const PAL=['#1a1c2c','#5d275d','#b13e53','#ef7d57','#ffcd75','#a7f070','#38b764','#257179','#29366f','#3b5dc9','#41a6f6','#73eff7','#f4f4f4','#94b0c2','#566c86','#333c57'];
const bl={P:5,PAL,px:(g,x,y,w,h,c)=>{assert([x,y,w,h].every(v=>Number.isFinite(v)&&v%5===0));assert(w>0&&h>0);assert(PAL.includes(c),'cor da sprite fora da paleta '+c);count++},grad:()=>{},hills:()=>{},ball:()=>{},hash:x=>{let n=Math.sin(x*12.9898)*43758.5453;return n-Math.floor(n)},RS:{story:{beats:plan.planos,fps:60},define:d=>bl.def=d,palettize:(c,p,n)=>{assert.equal(p.length,16);assert.equal(n,34)},pixelCaption:()=>{}}};
vm.runInNewContext(source,bl);
assert.equal(bl.def.step,60);assert.deepEqual(Array.from(bl.def.res),[144,256]);assert.equal(bl.def.scenes.length,6);assert.equal(plan.planos.reduce((n,p)=>n+p.frames,0),660);
assert.equal(new Set(Array.from({length:660},(_,n)=>Math.floor(n/60*bl.def.step+1e-6)/bl.def.step)).size,660);
let prev=-1,lastCam=-1,contacts=0,carry=0;
for(let n=0;n<660;n++){
 const t=n/60,h=bl.heroAt(t),cam=bl.cameraAt(t),lamp=bl.lanternAt(t,h);
 assert(h.x>=prev-1e-6,'caminhada sem retorno brusco');prev=h.x;
 assert(cam.x>=lastCam-1e-6,'câmera contínua');lastCam=cam.x;
 assert(h.x-cam.x>=20&&h.x-cam.x<=119,'silhueta no quadro');
 assert(h.baseY+cam.y<=195,'ação acima da legenda');
 assert(h.feet.some(f=>f.planted),'um pé em contato');
 for(const f of h.feet)if(f.planted){assert(Math.abs(f.y-bl.footGround(f.x))<1e-6,'contato pé/chão');contacts++}
 if(t>=bl.PICK_T&&t<bl.HANG_T){const p=bl.handAt(t,h);assert(Math.abs(p.x-lamp.x)<1e-6&&Math.abs(p.y-lamp.y)<1e-6,'lanterna acompanha mão');carry++}
 assert(Number.isFinite(lamp.x)&&Number.isFinite(lamp.y));
 const scene=Math.min(5,Math.floor(t/1.8));count=0;bl.def.scenes[scene](ctx,{t,p:0,u:0,i:scene});assert(count>100);
}
assert(carry>80&&contacts>=660);
const glimpse=bl.lanternAt(3.59,bl.heroAt(3.59));assert(glimpse.x-bl.cameraAt(3.59).x<140,'lanterna visível na margem');
for(const t of [3.25,3.6,5.4,7.2,8.98]){
 const a=bl.heroAt(t-1e-5),b=bl.heroAt(t+1e-5);
 for(const f of a.feet){const g=b.feet.find(x=>x.front===f.front);assert(Math.hypot(f.x-g.x,f.y-g.y)<.12,'salto no assentamento em '+t)}
 assert(Math.abs(a.baseY-b.baseY)<.12,'salto do tronco em '+t);
}
assert(bl.heroAt(6.10).crouch>=13.9);
const end=bl.lanternAt(10.95,bl.heroAt(10.95));assert.equal(end.x,bl.POST_X);assert(bl.payoffLevel(10.95)>.9);
bl.def.small({});console.log('660 instantes reais a 60, grade 144x256, 16 cores, '+contacts+' amostras de pé plantado, '+carry+' amostras de lanterna na mão; progressão/câmera e payoff PASS');
