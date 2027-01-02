const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{createHash}=require('node:crypto');
const source=fs.readFileSync(process.argv[2],'utf8'),brief=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
const PAL=['#1a1c2c','#5d275d','#b13e53','#ef7d57','#ffcd75','#a7f070','#38b764','#257179','#29366f','#3b5dc9','#41a6f6','#73eff7','#f4f4f4','#94b0c2','#566c86','#333c57'];
let count=0,draws=0;
const gradient={addColorStop(){}},g={
 fillRect(x,y,w,h){assert([x,y,w,h].every(v=>Number.isFinite(v)&&v%5===0),'native grid');assert(w>0&&h>0);if(PAL.includes(this.fillStyle)){count++;draws++}},
 createRadialGradient(){return gradient}
};
const sandbox={RS:{story:brief,seg:()=>0,lerp:(a,b,t)=>a+(b-a)*t,clamp:x=>Math.max(0,Math.min(1,x)),hash:x=>{let n=Math.sin(x*12.9898)*43758.5453;return n-Math.floor(n)},fbm:(x,y,seed)=>Math.sin(x+seed)*.3,vgrad:()=>gradient,disc:(g,x,y,r,c)=>{assert(Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(r)&&r>0);assert(x%5===0&&y%5===0)},define:d=>sandbox.def=d,palettize:(c,p,n)=>{assert.equal(p.length,16);assert.equal(n,34)},pixelCaption:(_g,k)=>{assert(k.words.length>0,"empty words must not reach original boxed pixelCaption (story-kit.js:272)");}}};
vm.runInNewContext(source,sandbox);const d=sandbox.def,proof=sandbox.nzPixelProof,state=sandbox.nzPixelState;
assert.equal(d.step,60);assert.deepEqual(Array.from(d.res),[144,256]);assert.equal(d.scenes.length,6);assert.equal(brief.fps,60);assert.equal(Math.round(brief.beats.reduce((s,b)=>s+b.seconds,0)*60),660);
const cp=brief.pixel;assert.equal(proof.START_X,cp.start_x);assert.equal(proof.LAMP_X,cp.lamp_x);assert.equal(proof.POST_X,cp.post_x);assert.equal(proof.PICK_T,cp.pick_t);assert.equal(proof.HANG_T,cp.hang_t);
const all=[],path=[],digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
let contacts=0,carry_contacts=0,wet_planted=0,max_step=0,max_transition=0,prev=null;
function checkAt(t,draw=false){
 const a=state(t),h=a.hero,cam=a.camera,l=a.lamp;
 assert([h.x,h.baseY,cam.x,cam.y,l.x,l.y,a.hand.x,a.hand.y].every(Number.isFinite));
 assert(h.x-cam.x>=20&&h.x-cam.x<=119,'silhueta no quadro');assert(h.baseY+cam.y<=195,'ação acima da legenda');
 assert(h.feet.some(f=>f.planted),'um pé em contato');
 for(const f of h.feet)if(f.planted){assert(Math.abs(f.y-proof.footGround(f.x))<1e-6,'contato pé/chão');contacts++;if(f.y===187)wet_planted++}
 if(t>=proof.PICK_T&&t<proof.HANG_T){assert(Math.hypot(a.hand.x-l.x,a.hand.y-l.y)<1e-6,'prop acompanha mão');carry_contacts++}
 if(draw){let k=Math.min(5,Math.floor(t/1.8));count=0;d.scenes[k](g,{t,p:0,u:0,i:k});assert.equal(brief.beats[k].words.length,0);d.caption(g,{t,words:brief.beats[k].words});assert(count>100,'enough native grid palette draws');}
 return a;
}
for(let i=0;i<660;i++){
 const t=i/60,a=checkAt(t,true);
 if(prev){assert(a.hero.x>=prev.hero.x-1e-6,'sem retorno brusco');assert(a.camera.x>=prev.camera.x-1e-6,'câmera contínua');max_step=Math.max(max_step,Math.hypot(a.hero.x-prev.hero.x,a.hero.baseY-prev.hero.baseY));}
 all.push(digest(a));path.push([a.hero.x,a.hero.baseY,a.lamp.x,a.lamp.y]);prev=a;
}
assert.equal(wet_planted,0,'pé plantado no riacho sem pedra');assert(carry_contacts>80&&contacts>=660);assert(max_step<=3);
assert.equal(new Set(all).size,660,'all model states unique');
for(let i=659;i>=0;i--)assert.equal(digest(state(i/60)),all[i],'reverse state same');
const glimpse=state(3.59);assert(glimpse.lamp.x-glimpse.camera.x<140,'lanterna visível na margem');
for(const t of [3.25,3.6,5.4,7.2,8.98,proof.PICK_T,proof.HANG_T]){
 const a=state(t-1e-5),b=state(t+1e-5);
 for(const f of a.hero.feet){const q=b.hero.feet.find(x=>x.front===f.front);const jump=Math.hypot(f.x-q.x,f.y-q.y);max_transition=Math.max(max_transition,jump);assert(jump<.12,'salto no assentamento em '+t);}
 const jump=Math.abs(a.hero.baseY-b.hero.baseY),prop=Math.hypot(a.lamp.x-b.lamp.x,a.lamp.y-b.lamp.y);
 max_transition=Math.max(max_transition,jump,prop);assert(jump<.12&&prop<.12,'salto tronco/prop em '+t);
}
assert(state(6.1).hero.crouch>=13.9);
const end=state(10.95);assert.equal(end.lamp.x,proof.POST_X);assert(end.level>.9);
assert.equal(state(0).hero.x,proof.START_X);
d.small({});
console.log(JSON.stringify({samples:660,reverse:660,state_unique:660,contacts,carry_contacts,wet_planted,max_step,max_transition,pixel_draws:draws,trajectory_sha256:digest(path),state_sha256:digest(all),start_x:proof.START_X,lamp_x:proof.LAMP_X,post_x:proof.POST_X}));

