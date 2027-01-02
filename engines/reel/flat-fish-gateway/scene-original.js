// Original flat-vector scene with native six-color palette and helpers.
const ids=['nadar','subir','saltar','planar','voltar','mergulhar'];if(RS.story.beats.map(b=>b.id).join('|')!==ids.join('|'))throw Error('IDs');
const S=x=>x*x*(3-2*x),ph=(t,a,b)=>S(clamp((t-a)/(b-a)));
function pose(t){const x=185+350*clamp(t/9.6)+24*Math.sin(t*.6),y=820-100*ph(t,0,2.25)-235*ph(t,2.25,3.95)+40*ph(t,3.95,6.15)+310*ph(t,6.15,8.05)+18*Math.sin((t-8.05)*3)*ph(t,8.05,8.6);
const wing=ph(t,2.75,4.25)*(1-ph(t,6.3,7.6));return {x,y,wing,world:100*t+140*ph(t,.4,2.8)+90*ph(t,3.4,5.6)};}
const oval=(g,x,y,rx,ry,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();};
const path=(g,p,c)=>{g.fillStyle=c;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();};
const sea=(g,t,s)=>{g.fillStyle=C.sky;g.fillRect(0,0,720,1280);disc(g,570,263,132,C.peach);const ox=s*.27;for(let i=-1;i<5;i++){let j=i+Math.floor(ox/290),x=j*290-ox;tri(g,[[x-90,710],[x+100,490+40*Math.sin(j*2)],[x+270,710]],j%2?C.blue:C.navy);}
cloud(g,135-(s*.14)%500,332,.85,C.white);cloud(g,655-(s*.14)%850,425,.65,C.white);
g.fillStyle=C.blue;g.fillRect(0,680,720,600);g.fillStyle=C.navy;g.beginPath();g.moveTo(0,1000);for(let x=0;x<=720;x+=20)g.lineTo(x,1000+30*Math.sin((x+s*.8)*.01));g.lineTo(720,1280);g.lineTo(0,1280);g.closePath();g.fill();
for(let i=0;i<7;i++){let x=((i*158-s*.72)%880+880)%880-80; pill(g,x,684+3*Math.sin(t*4+i),108,9,C.white);pill(g,x+48,742+18*Math.sin(t*1.2+i),76,8,C.sky);}
for(let i=0;i<8;i++){let x=((i*119-s*.95)%900+900)%900-90;g.save();g.translate(x,1050);g.rotate(.13*Math.sin(t*2+i));tri(g,[[-22,0],[-8,-112-i%3*23],[17,0]],C.sky);g.restore();}
};
function fish(g,t,p){let dx=pose(t+.017).x-pose(t-.017).x,dy=pose(t+.017).y-pose(t-.017).y,rot=Math.max(-.77,Math.min(.77,Math.atan2(dy,Math.max(dx,1))));g.save();g.translate(p.x,p.y);g.rotate(rot);g.scale(1.12,1.12);
const tail=12*Math.sin(t*12)*(1-.85*p.wing);path(g,[[-73,-12],[-143,-46+tail],[-127,7],[-146,55-tail],[-70,18]],C.red);
const w=p.wing;path(g,[[-24,-8],[-105,-27-112*w],[-12,-38-95*w],[56,-12]],C.white);
oval(g,0,0,86,36,C.red);oval(g,14,13,67,19,C.peach);path(g,[[18,6],[-52,39+110*w],[-80,24+72*w],[-14,5]],C.peach);
disc(g,51,-13,12,C.white);disc(g,55,-13,6,C.navy);g.restore();}
const droplets=(g,t,p)=>{for(const at of [2.57,7.0]){const dt=t-at;if(dt<0||dt>.8)continue;for(let i=0;i<7;i++){let a=-Math.PI*(.14+i*.115);let r=(35+i%3*8)*dt*4;disc(g,pose(at).x+r*Math.cos(a),680+r*Math.sin(a)+86*dt*dt,Math.max(1,8*(1-dt/.8)),C.white);}}
if(p.y>735){for(let i=0;i<4;i++){const f=((t*.8+i*.26)%1);disc(g,p.x-90-f*96,p.y-22-f*70,3+6*f,C.sky);}}};
function frame(g,k){const t=k.t,p=pose(t);sea(g,t,p.world);droplets(g,t,p);fish(g,t,p);}
RS.cues=()=>[];RS.define({scenes:ids.map(()=>frame),transition:'cut',transDur:0,caption:{y:1115,size:44,weight:900,mode:'line',color:C.white,key:C.peach},sound:{}});
if(globalThis.NZ_FISH_TEST)globalThis.NZ_FISH_TEST={pose};
