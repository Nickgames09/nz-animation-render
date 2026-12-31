const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
globalThis.NZ_CITY_TEST={};let def;
const clip=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const grad={addColorStop(){}},canvas=new Proxy({createRadialGradient(){return grad},createLinearGradient(){return grad},canvas:{width:720,height:1280}},{get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.RS={story:{beats:['bairro','janelas','bondinho','avenida','praca','revelacao'].map(id=>({id}))},clamp:clip,lerp:(a,b,u)=>a+(b-a)*u,
seg:(t,a,b,e='lin')=>{let u=clip((t-a)/(b-a));return e==='io3'?(u<.5?4*u*u*u:1-(-2*u+2)**3/2):u},
hash:n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v)},rng:s=>()=>{s|=0;s=(s+0x6d2b79f5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296},
noise:()=>.5,TAU:Math.PI*2,E:{},rr:()=>{},disc:()=>{},text:()=>{},line:()=>{},poly:()=>({}),vgrad:()=>grad,rgb:c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)],cache:(id,draw)=>{if(!globalThis.cache)globalThis.cache={};if(!globalThis.cache[id]){draw(canvas);globalThis.cache[id]={}}return globalThis.cache[id]},define:d=>{def=d}};
vm.runInThisContext(fs.readFileSync(process.argv[2],'utf8'));def.init();
const {vehicle,cam,buildings,lamps,RAIL,TY,TRAMW,PLAZA}=NZ_CITY_TEST;assert.equal(def.step,60);assert.equal(def.scenes.length,6);assert.equal(buildings.length,13);assert.equal(lamps.length,16);
let last=-Infinity,pc=cam(0),maxDx=0,maxPan=0,visible=0;
for(let i=0;i<600;i++){let t=i/60,v=vehicle(t),c=cam(t);assert(Object.values(v).every(Number.isFinite)&&Number.isFinite(c));assert(v.x>=last);assert.equal(v.y+16,RAIL);assert(v.x+TRAMW/2>=c-360&&v.x-TRAMW/2<=c+360);if(i){maxDx=Math.max(maxDx,v.x-last);maxPan=Math.max(maxPan,c-pc)}last=v.x;pc=c;if(v.x-TRAMW/2>=c-360&&v.x+TRAMW/2<=c+360)visible++;def.scenes[0](canvas,{t});}
assert.equal(last,1560);assert(maxDx<4&&maxPan<6);assert(PLAZA-cam(599/60)>-250&&PLAZA-cam(599/60)<250);
console.log({frames:600,buildings:buildings.length,lamps:lamps.length,fullVehicleFrames:visible,maxDx,maxPan,finalVehicle:last,finalPlazaScreen:PLAZA-cam(599/60)+360,rail:RAIL});
