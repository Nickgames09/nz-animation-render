const {hash,noise}=RS,PK='#ff2fa8',CY='#2ff3ff';
// PINNED_VHS_HELPERS
const P=NZVHS;let enabled=true;
function draw(g,k,q,post=true){
 g.fillStyle=RS.vgrad(g,[[0,'#0f0729'],[1,'#713b92']],0,760);g.fillRect(0,0,720,760);grid(g,k,760,1.1,360);
 // Neutral measurement rail, diagonal supporting edge; not a vehicle, road or story.
 glow(g,CY,12,()=>{g.strokeStyle=CY;g.lineWidth=8;g.beginPath();g.moveTo(0,730-.23*(0-360));g.lineTo(720,730-.23*(720-360));g.stroke();});
 g.strokeStyle='#c1e3f5';g.lineWidth=2;for(let x=30;x<720;x+=30){let y=730-.23*(x-360);g.beginPath();g.moveTo(x,y+6);g.lineTo(x,y+16);g.stroke();}
 if(enabled){g.save();g.translate(q.x,q.foot);g.transform(1,q.slope,0,1,0,0);glow(g,PK,22,()=>{g.fillStyle='#eb429f';g.fillRect(-q.w/2,-q.h,q.w,q.h);});g.fillStyle='#fae4f5';g.fillRect(-q.w/2+10,-q.h+10,q.w-20,q.h-20);g.fillStyle='#58226e';g.fillRect(-q.w/2+20,-q.h+20,q.w-40,q.h-40);g.fillStyle='#fbe4ee';g.fillRect(-q.w/2+34,-q.h+34,q.w-68,q.h-68);g.fillStyle='#f4ab2f';g.fillRect(0,-q.h+42,30,q.h-84);g.restore();}
 if(post)finish(g,k);
}
RS.define({scenes:Array(3).fill((g,k)=>draw(g,k,P.state(Math.min(539,Math.round(k.t*60)),STORY.vhs.perfil),false)),finish,transition:'cut',transDur:0,caption:()=>{},sound:{}});
window.NZ_VHS={qa:t=>{let q=P.state(Math.min(539,Math.round(t*60)),STORY.vhs.perfil),p=P.corners(q);return{state:q,center:[Math.round(q.x),Math.round(q.y)],control:[Math.round(q.x-30),Math.round(q.y)],box:[Math.min(...p.map(a=>a[0])),Math.min(...p.map(a=>a[1])),Math.max(...p.map(a=>a[0])),Math.max(...p.map(a=>a[1]))],contact:Math.max(...p.slice(2).map(a=>Math.abs(a[1]-(730-.23*(a[0]-360))))),source:[720,1280]};},setVisible:v=>enabled=v,physical:(g,t)=>draw(g,{t},P.state(Math.min(539,Math.round(t*60)),STORY.vhs.perfil),false)};
