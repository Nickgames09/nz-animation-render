// Adereços e cenografia próprios sobre o painter e as camadas do toon-pov.
import {follow, bounce, idle, overlap} from './nz-motion.mjs';
import {sceneObject,storyBackdrop} from './direction.mjs';
import {cineOrb,cineCamera} from './cine25d.mjs';
import {leverState} from './lever.mjs';
const {paint,ellipse,circle,rect,rrect,poly,line,vgrad,glow}=TOON.core;
const pi=Math.PI, tau=2*pi, ink='#261d3e', gold='#ffcb60';
function shape(c,p,fill,k=.82) {paint(c,p,{fill,ink:k,shade:.27,soft:0,rim:.36});}
function box(c,x,y,w,h,col,r=1,k=.7){shape(c,rrect(x,y,w,h,r),col,k)}
function disc(c,x,y,r,col,k=.78){shape(c,circle(x,y,r),col,k)}
function tri(c,pts,col,k=.8){shape(c,poly(pts),col,k)}
function stroke(c,pts,col,w=1){line(c,pts,{color:col,width:w,smooth:false})}
function group(c,x,y,a,draw){c.save();c.translate(x,y);c.rotate(a);draw();c.restore()}
function spark(c,x,y,r,col){
  tri(c,[[x,y-r],[x+r*.22,y-r*.22],[x+r*.7,y],[x+r*.2,y+r*.22],[x,y+r],[x-r*.2,y+r*.22],[x-r*.7,y],[x-r*.2,y-r*.22]],col,0);
}
function gear(c,x,y,r,a,fill){
  group(c,x,y,a,()=>{
    for(let i=0;i<12;i++)group(c,0,0,i*tau/12,()=>box(c,-r*.095,-r*1.1,.19*r,r*.25,fill,1,.65));
    disc(c,0,0,r*.94,fill);disc(c,0,0,r*.73,'#382749');
    for(let i=0;i<6;i++)group(c,0,0,i*tau/6,()=>box(c,-r*.095,-r*.8,r*.19,r*.8,fill,1,.42));
    disc(c,0,0,r*.25,fill);disc(c,0,0,r*.1,ink);
  })
}
function dial(c,x,y,r,spin){
  group(c,x,y,0,()=>{
    disc(c,0,0,r*1.09,ink);disc(c,0,0,r*1.04,'#ce7c34');disc(c,0,0,r,'#fff2b2');
    disc(c,0,0,r*.92,'#15355a');disc(c,0,0,r*.73,'#277183');
    for(let i=0;i<24;i++)group(c,0,0,tau*i/24,()=>box(c,-1,-.89*r,2,r*(i%2?.06:.14),gold,.25,.3));
    for(let i=0;i<2;i++)group(c,0,0,i?spin/12-.86:spin,()=>{
      const h=(i?.59:.79)*r;
      tri(c,[[0,-h],[-4,-h+9],[-1.7,-h+9],[-1.7,8],[1.7,8],[1.7,-h+9],[4,-h+9]],i?gold:'#fff4d2');
    });
    disc(c,0,0,5,gold);glow(c,0,0,r*.86,'#f9d568',.16);
  })
}
export const props={
  chave(c,t){
    box(c,-2.6,-18,5.2,38,'#ffbd40');box(c,-2,13,12,5,gold);box(c,4,9,5,8,gold);
    disc(c,0,-22,11,gold);disc(c,0,-22,7,'#762c31');disc(c,0,-22,4,'#31ffd4');
    glow(c,0,-22,13,'#39ffda',.5+.24*Math.sin(t*9));
  },
  chave_roxa(c,t){
    box(c,-2.8,-19,5.6,39,'#a68afa');box(c,-2,13,13,5,'#bb9cff');box(c,5,9,5,9,'#d2acff');
    disc(c,0,-24,13,'#9865e8');disc(c,0,-24,8,'#30204c');disc(c,0,-24,5,'#dcbbff');
    glow(c,0,-24,19,'#bf7eff',.5+.22*Math.sin(t*9));
  },
  pocao(c,t){
    box(c,-5,-23,10,11,'#ce9f72',2);
    box(c,-7,-16,14,7,'#4e4868',2);
    shape(c,ellipse(0,2,13,16),'#a6e7e8');
    shape(c,ellipse(0,5,10,11),'#e75b9d',.3);
    disc(c,-4,0,2,'#ffeff9',0);disc(c,4,5,2+idle(t,.7,1.1),'#ffceec',.3);
    glow(c,0,6,17,'#f975c8',.45);
  },
  mapa(c,t){
    box(c,-24,-18,48,36,'#f6d798',4);
    box(c,-26,-19,5,38,'#b47b50',2);box(c,21,-19,5,38,'#b47b50',2);
    stroke(c,[[-16,-10],[-6,-5],[-1,8],[11,5],[17,-7]],'#8b527c',1.7);
    disc(c,-16,-10,2.8,'#21a3a7');spark(c,17,-7,4,'#b76df4');
    glow(c,17,-7,9,'#d7a0ff',.35+.2*Math.sin(t*5));
  },
  simbolo(c,t){
    glow(c,0,0,13,'#bc68ff',.55+.25*Math.sin(t*6));
    disc(c,0,0,7,'#643d94');
    spark(c,0,0,9,'#eecaff');
    disc(c,0,0,2.8,'#fff4ff',0);
  },
  luneta(c){
    // Tubo telescópico comprido com três segmentos, aros e lente azul.
    box(c,-4,-22,8,40,'#5c3444',1);
    box(c,-5,-32,10,28,'#a76638',1.5);box(c,-7,-38,14,13,'#da9e46',1.5);
    box(c,-8,-40,16,4,gold,1);shape(c,ellipse(0,-40,7,3),'#285b81',.9);
    stroke(c,[[-4,-41],[0,-42],[4,-40]],'#b5eafa',1.5);
    box(c,-6,12,12,5,'#d2a456',1.5);
  },
  sino(c,t){
    const sway=.19*Math.sin(t*8)*Math.exp(-t*.65);
    group(c,0,0,sway,()=>{
      box(c,-4,-39,8,11,'#76513d',2);
      shape(c,poly([[-4,-29],[-12,-22],[-15,-10],[-19,1],[-24,6],[24,6],[19,1],[15,-10],[12,-22],[4,-29]]),'#f0b843');
      shape(c,ellipse(0,6,24,6),'#a36731',.9);
      shape(c,ellipse(0,7,18,3.4),'#583849',.6);
      disc(c,5*Math.sin(t*9),12,6,'#ffe1a0');
      stroke(c,[[-7,-23],[-11,-9],[-15,1]],'#ffedab',2);
    });
  }
};
function city(S,p){
  const morning=p.look==='morning';
  S.draw((c,t)=>{
    vgrad(c,-720,-390,1440,590,p.rpg?(morning?['#33546d','#8badb1','#e4c59e']:['#273953','#58667d','#b4968a']):(morning?['#258aca','#ffbc99','#ffc47b']:['#141139','#523e85','#e35c69','#ffc76c']));
    const sunX=morning?-56:50;
    disc(c,p.rpg?117:sunX,-202,p.rpg?18:29,'#fff0af',0);glow(c,p.rpg?117:sunX,-202,p.rpg?52:101,'#ffb350',p.rpg?.20:.6);
    for(let i=0;i<52;i++)spark(c,(i*73%370)-185,-320+i*29%190,1.1+idle(t,.5,.45,i),'#ffefbf');
  },{depth:.12});
  for(let j=0;j<2;j++)S.draw((c,t)=>{
    for(let i=-11;i<12;i++){
      const x=i*29+j*16, y=-143+Math.sin(i*36+j*8)*27+j*49;
      const wall=p.rpg?(j?(morning?'#78868b':'#687786'):(morning?'#c1bdac':'#8f9da5')):(j?'#443656':'#735183'), roof=p.rpg?(j?'#3e465b':'#666681'):(j?'#243058':'#564581');
      box(c,x,y,28,178,wall,3,p.rpg?.60:.22);
      if(p.rpg){for(let z=0;z<4;z++)stroke(c,[[x+2,y+18+22*z],[x+26,y+18+22*z]],'#535b6c',.55);}
      tri(c,[[x-4,y+1],[x+14,y-25-i%3*6],[x+32,y+1]],roof,p.rpg?.73:.45);
      if(p.rpg)stroke(c,[[x-2,y+2],[x+30,y+2]],'#333a4e',1.5);
      if(!(i%3)){
        stroke(c,[[x+14,y-20],[x+14,y-49]],ink,1.3);
        tri(c,[[x+14,y-49],[x+28+idle(t,2,.7,i),y-46],[x+14,y-40]],'#fc6742',.35);
      }
      for(let k=0;k<4;k++)box(c,x+5+(k%2)*13,y+6+14*Math.floor(k/2),4,8,k===1?'#9e5a7c':'#ffce70',2,.18);
    }
  },{depth:.26+j*.25,blur:1.6});
  S.draw((c,t)=>{
    for(const x of [-105,105]){
      box(c,x-11,-375,22,395,p.rpg?'#46546a':'#452840');box(c,x-14,-57,28,65,p.rpg?'#626579':'#743d40');
      stroke(c,[[x,-320],[x*.43,-214],[x*.43,-153]],ink,2.2);
      box(c,x*.43-5,-160,10,17,'#ffae36',3);glow(c,x*.43,-153,29,'#ff8c30',.66);
    }
    box(c,-320,-38,640,41,p.rpg?'#626779':'#764856');box(c,-320,-44,640,10,p.rpg?'#9a9896':'#b66e4f');
    for(let i=-8;i<9;i++)box(c,i*34,-40,2,35,'#55344f');
  },{depth:.8});
}
function workshop(S,p){
  S.draw((c,t)=>{
    vgrad(c,-500,-400,1000,600,p.rpg?['#28384f','#455364','#666679']:['#140e32','#57204a','#aa4938']);
    for(let i=-3;i<=3;i++){
      const x=i*92;
      box(c,x-40,-310,80,276,p.rpg?'#303d51':'#392643',36);
      box(c,x-34,-304,68,266,p.rpg?'#405a69':'#245673',33);
      for(let k=-1;k<=1;k++)box(c,x+k*15-1,-307,3,280,'#47304e');
      stroke(c,[[x-33,-235],[x+33,-235]],p.rpg?'#8f8e80':gold,1.3);
      if(p.rpg)for(let y=-204;y<-30;y+=27)stroke(c,[[x-32,y],[x+32,y]],'#354455',.8);
    }
  },{depth:.32});
  S.draw((c,t)=>{
    const a=(p.ritmo??.17)*t;
    for(let i=-2;i<=2;i++){
      gear(c,97*i+38,-68-42*Math.cos(i*4),p.rpg?28:52,i%2?a:-a,p.rpg?'#776956':'#955127');
      gear(c,102*i-12,-215,p.rpg?22:39,-a*.81,p.rpg?'#897861':'#ac6133');
    }
    dial(c,p.rpg?83:(p.relogio??0),p.rpg?-167:-143,p.rpg?43:78,a-1.4);
    for(const x of [-94,94]){box(c,x-6,-356,12,358,'#703342');box(c,x-10,-13,20,18,gold)}
  },{depth:.73});
}
function floor(S,p={}){
  if(p.rpg||['mercado','bosque','portal'].includes(p.fundo))return rpgFloor(S,p);
  S.draw(c=>{
    vgrad(c,-440,-8,880,300,['#ac6153','#412438','#19162d']);
    for(let i=-13;i<14;i++)stroke(c,[[i*18,-8],[i*54,225]],'#502335',1.2);
    for(let i=0;i<7;i++)stroke(c,[[-380,i*i*7-8],[380,i*i*7-8]],'#593049',.93);
    stroke(c,[[-320,-7],[320,-7]],'#f59c55',1.8)
  },{depth:.98});
}
function sea(S,p){
  S.draw((c,t)=>{
    vgrad(c,-600,-370,1200,920,p.rpg?['#385c7a','#8ba9b6','#d3d1af']:['#1858b8','#53cbe0','#fff7ba']);
    disc(c,p.rpg?120:49,-202,p.rpg?21:36,'#ffe6a4',0);glow(c,p.rpg?120:49,-202,p.rpg?55:96,'#ffb951',p.rpg?.18:.45);
    for(let i=-5;i<8;i++){
      const x=i*77+idle(t,5,.09,i),y=-228+Math.sin(i*93)*45;
      for(let k=0;k<4;k++)shape(c,ellipse(x+k*14,y+Math.sin(k*3.7)*4,19,7+k%3*4),'#f3ffed',0);
    }
    for(let i=0;i<5;i++){
      const x=-100+43*i+11*t,y=-179-13*Math.sin(i*3);
      line(c,[[x-7,y+idle(t,3,1,i)],[x,y+2],[x+7,y+idle(t,3,1,i)]],{width:1.3,color:'#303f63'})
    }
  },{depth:.2});
  if(p.fundo==='nuvens')return;
  S.draw((c,t)=>{
    const queda=p.efeito==='jato'?follow(t,.08,1.04,0,345):0;
    c.translate(0,queda);
    for(let i=0;i<10;i++){
      const y=-119+i*24+idle(t,2,.45,i), x=-360+idle(t,6,.32,i);
      box(c,-400,y,800,460,p.rpg?(i%2?'#547c8c':'#638c98'):(i%2?'#0f7194':'#1984a7'),0,0);
      for(let j=0;j<22;j++){
        shape(c,ellipse(x+j*34,y,22,4),p.rpg?'#597f90':'#117799',0);
        stroke(c,[[x+j*34,y-3],[x+j*34+9,y-3]],p.rpg?'#a0b5b3':'#83e2db',p.rpg?.6:1.2);
      }
    }
  },{depth:.52})
}
function ship(S,p){
  // Água à frente da quilha, rastro do jato e nuvens em profundidades diferentes.
  if(p.fundo==='baia')S.draw((c,t)=>{
    const rise=p.efeito==='jato'?follow(t,.08,1.04,0,345):0;
    c.save();c.translate(0,rise);
    vgrad(c,-500,29,1000,500,['#217e97','#0b466c','#16284d']);
    for(let i=-14;i<15;i++){
      const x=i*22+idle(t,6,.5,i), y=30+idle(t,3,.72,i);
      shape(c,ellipse(x,y,18,5),'#249fb1',.15);
      line(c,[[x-10,y],[x,y-4],[x+9,y-2]],{width:1.4,color:'#c3ffff'});
      stroke(c,[[x,y+17+i%4*3],[x+13,y+16+i%4*3]],'#59c5ce',1.4)
    }
    c.restore();
    if(rise>0){
      for(let i=-4;i<=4;i++){
        const x=i*8+idle(t,3,2,i);
        c.fillStyle=i%2?'#78e4ec':'#40bdd4';
        c.fillRect(x,29,10,380);
        stroke(c,[[x,34],[x,54+(i+7)*8]],'#d8ffff',1.4)
      }
    }
  },{depth:1.02});
  if(p.fundo==='nuvens')S.draw((c,t)=>{
    for(let i=0;i<7;i++){
      const x=230-((75*i+93*t)%480),y=86+16*Math.sin(3*i);
      for(let k=0;k<4;k++)shape(c,ellipse(x+15*k,y+idle(t,4,.2,i+k),21,9+3*k),'#f0fffe',.06)
    }
  },{depth:1.27,blur:1.7});
  S.draw((c,t)=>{
    box(c,-96,-46,10,60,'#583544');box(c,86,-46,10,60,'#583544');
    line(c,[[-89,-40],[0,-22],[89,-40]],{width:4,color:'#ffc36b'});
    box(c,-109,-8,218,12,'#fdad42',3);
    tri(c,[[-105,4],[-65,52],[65,52],[105,4]],'#a34b33');
    for(let i=1;i<=3;i++)stroke(c,[[-98+i*10,i*11],[98-i*10,i*11]],'#652b37',2);
    for(let i=-2;i<=2;i++)disc(c,i*30,13,2.6,gold);
  },{depth:.97});
}
function bridge(S,p){
  sea(S,{...p,fundo:'baia'});
  S.draw(c=>{
    box(c,-360,-5,720,18,p.rpg?'#777b83':'#8a644e',2);
    box(c,-360,-10,720,5,p.rpg?'#b2ada4':'#e7ae69',2);
    for(let x=-340;x<=350;x+=48){
      box(c,x,-52,9,46,p.rpg?'#535d70':'#604d58',2);
      stroke(c,[[x,-45],[x+48,-38]],p.rpg?'#a6a39e':'#ffcc83',2.3);
      stroke(c,[[x+3,11],[x-13,66]],'#4d4856',4);
    }
  },{depth:.90});
}
function fallingSky(S){
  S.draw((c,t)=>{
    for(let i=0;i<16;i++){
      const x=i*29%180-90, y=((i*49-210*t)%430+430)%430-230;
      stroke(c,[[x,y],[x-4,y-33]],'#d7f1ff',1.8);
    }
  },{depth:.88});
}
function whale(S,p){
  S.draw((c,t)=>{
    const h=follow(t,0,.65,1,15)+bounce(t,.67,5,2);
    group(c,0,-95+idle(t,4,.39),0,()=>{
      shape(c,ellipse(0,36,265,111),'#254266');
      for(let i=-5;i<6;i++)disc(c,i*31,-34+Math.sin(i*1.9)*13,3+i%3*.5,'#366789',0);
      shape(c,ellipse(0,0,35,h*1.6),'#ffeca4',2);
      c.save();c.clip(ellipse(0,0,35,h*1.6).p);disc(c,4-7*follow(t,.53,.4,0,1),0,20,ink);
      disc(c,-6,-8,5,'#e4ffff',0);disc(c,6,-1,2,'#ffffff',0);c.restore();
      line(c,[[-35,-23],[0,-34],[29,-28]],{color:ink,width:5})
    });
  },{depth:.93})
}
function syncPulse(t,duration){
  return overlap(t,0,duration,Math.min(.25,duration/3),Math.min(.55,duration/3));
}
export function stage(S,p,rpg=false){
  p={...p,originalFundo:p.fundo,fundo:storyBackdrop(p,rpg),rpg};
  const set={galeria:gallery,selo:seal,torre:workshop,telhados:city,baia:sea,nuvens:sea,olho:sea,ponte:bridge,mercado:market,bosque:forest,portal:portal}[p.fundo];
  if(!set)throw Error('Cenário desconhecido');
  set(S,p);
  if(p.fundo==='olho')whale(S,p);
  else if(p.queda)fallingSky(S);
  else if(['baia','nuvens'].includes(p.fundo))ship(S,p);
  else if(!['selo','ponte'].includes(p.fundo))floor(S,p);
  if(Number.isInteger(p.cine25d)) cinematicDepth(S,p);
  const object=sceneObject(p);
  if(object)S.draw((c,t)=>{
    const k=syncPulse(t,S.dur);
    c.save();c.translate(object.x,object.y);
    c.scale(object.escala,object.escala);
    if(object.nome==='sino'){
      for(let i=0;i<3;i++){
        const phase=(t*.8+i/3)%1;
        c.save();c.globalAlpha=(1-phase)*k*.64;
        c.strokeStyle='#ffdb70';c.lineWidth=2;
        c.beginPath();c.arc(0,-9,28+phase*65,0,tau);c.stroke();c.restore();
      }
      glow(c,0,-10,40, gold,.24+.38*k);
    }
    props[object.nome](c,t);c.restore();
  },{depth:.96});
  S.draw((c,t)=>{
    for(let i=0;i<32;i++){
      const x=(i*101+t*11)%340-170,y=60-(i*61+t*21)%370;
      glow(c,x,y,2+i%4,p.fundo==='torre'?'#ffa753':'#ffe9ad',.25+.18*Math.sin(4*t+i))
    }
  },{depth:1.32});
}
export function effect(S,p){
  if(!p.efeito)return;
  S.layer(1.55,(c,t,k)=>{
    const a=Math.sin(Math.PI*k);
    const water=p.efeito==='jato';
    for(let i=0;i<45;i++){
      let u=i*2.4, d=20+((i*17+k*198)%172);
      c.globalAlpha=a*.84;
      if(water)shape(c,ellipse((i%2?-1:1)*(44+51*Math.abs(Math.cos(u))),68-(k*323+i*71)%345,3+i%4,9+i%10),'#a5ffff',.2);
      else group(c,Math.sin(u)*d,-99+Math.cos(u)*d,u,()=>spark(c,0,0,4+i%6,gold));
    }
    c.globalAlpha=a**8*.29;c.fillStyle=water?'#e3faff':'#fffecd';c.fillRect(-500,-510,1000,950);
  })
}

// Galeria da prova. Silhuetas em duas fileiras, movimento e desfoque separados do elenco.
function gallery(S,p){
  S.draw((c,t)=>{
    vgrad(c,-530,-520,1060,750,p.rpg?['#293747','#4b596d','#788493','#485363']:['#151833','#363467','#737799','#1a2345']);
    for(let i=-4;i<=4;i++){
      const x=i*78;
      box(c,x-32,-326,64,305,p.rpg?'#414b60':'#303052',32,.85);
      box(c,x-28,-321,56,300,p.rpg?'#527781':'#146d8e',28,.75);
      for(let j=-1;j<=1;j++)box(c,x+j*13-1,-311,2,290,'#413050');
      tri(c,[[x,-247],[x-15,-197],[x,-161],[x+15,-197]],p.rpg?'#96b1b1':'#75dcd9');
      spark(c,x,-200,10+idle(t,2,1,i),gold);
      box(c,x+33,-370,12,366,p.rpg?'#50576a':'#503354');
      for(const y of [-276,-118])box(c,x+30,y,18,7,gold);
    }
  },{depth:.27,blur:1});
  for(let row=0;row<2;row++)S.draw((c,t)=>{
    const y=-79+row*46,base=p.rpg?(row?'#596171':'#657382'):(row?'#423858':'#4b5072'),skin=p.rpg?(row?'#9b9993':'#929c9d'):(row?'#997487':'#8386a0');
    for(let i=-10;i<=10;i++){
      const x=i*(p.rpg?29:24)+12*row;
      if(Math.abs(x)<(p.rpg?(row?54:37):(row?37:20)))continue;
      const v=y+idle(t,1.8,.9,i+row);
      box(c,x-7,v-25,14,29,base,4,.35);
      for(const d of [-1,1]){
        const u=t*4+i+d;
        stroke(c,[[x+d*6,v-21],[x+d*10,v-15],[x+d*6,v-20+3*Math.sin(u)]],skin,3);
      }
      disc(c,x,v-32,9,skin,.48);
      for(const d of [-1,1])disc(c,x+d*3-Math.sign(x)*1.5,v-31,1.1,ink,.09);
      box(c,x-10,v-43,20,8,base,4,.4);
      if(i%2===0)disc(c,x-4,v-44,4.8,base,.4);
    }
    box(c,-285,y-13,570,24,base,2,.5);box(c,-285,y-14,570,3,'#906273',1,.32);
    for(let i=-9;i<=9;i++)spark(c,30*i,y-4,3.7,'#c69270')
  },{depth:.48+row*.26,blur:row?1.35:2.1});
  S.draw((c,t)=>{
    for(const x of [-82,82]){
      stroke(c,[[x,-360],[x,-136]],gold,1);
      box(c,x-7,-144,14,22,'#ffb854',6);
      glow(c,x,-134,36,'#ffbd47',.58+.12*Math.sin(7*t));
    }
  },{depth:.88})
}
function seal(S,p){
  S.draw((c,t)=>{
    vgrad(c,-460,-485,920,720,['#070c29','#163052','#311948']);
    const y=p.esquecer?-110:-107;
    for(let i=0;i<5;i++){
      const r=58+i*16+3*Math.sin(t*3+i);
      disc(c,0,y,124-i*16,i%2?'#19345d':'#18264a',.7);
      for(let j=0;j<12;j++){
        const a=(j+i*.2)*tau/12+t*.24;
        spark(c,Math.cos(a)*r,y+Math.sin(a)*r,3.2,'#40dfdc');
      }
    }
    if(!p.esquecer){
      for(let i=0;i<12;i++){
        const a=i*tau/12;
        disc(c,56*Math.sin(a),y-56*Math.cos(a),4.8,t>.046*i?gold:'#233051',.55);
      }
      glow(c,0,y,52,'#43dfcf',.66);
      if(!sceneObject(p))group(c,0,y+7,-.65+follow(t,0,1,.1,1.17),()=>{c.scale(1.35,1.35);props.chave(c,t)});
    }
  },{depth:.91});
  if(p.esquecer) S.layer(1.74,(c,t,k)=>{
    const stop=follow(k,.26,.69,-.15,1.13)*TOON.H;
    for(let j=0;j<40;j++){
      const x=j*TOON.W/40;
      const h=stop+idle(t,10,32,j);
      c.fillStyle='#162646';c.fillRect(x,-12,TOON.W/40+1,Math.max(0,h+12));
      if(h>0){
        spark(c,x,h-13,4+j%4*3,j%3?'#74eee1':'#ffdf77');
        glow(c,x,h,48,'#57fbe1',.52);
        spark(c,x,h-((j*77+460*t)%885),6+j%3*3,'#65aebd');
        for(let m=0;m<3;m++){
          const ym=h-((m*650+j*217+630*t)%2100);
          spark(c,x,ym,3+Math.abs(idle(t,10,9,j+m)),m?'#366395':'#70c8ce')
        }
      }
    }
    if(k>.59){
      const u=follow(k,.59,.28,0,1);
      c.save();c.translate(TOON.W*.49,TOON.H*.409);c.scale(.55+.45*u,.55+.45*u);c.globalAlpha=u;
      c.fillStyle='#83fce5';c.lineWidth=9;c.strokeStyle='#4998b9';
      c.beginPath();c.arc(0,0,173,0,tau);c.stroke();
      c.font='250px ToonHead';c.textAlign='center';c.textBaseline='middle';c.fillText('?',0,0);
      c.restore()
    }
  },{screen:true})
}

function rpgFloor(S,p){
  const inside=['galeria','torre'].includes(p.fundo);
  const morning=p.look==='morning';
  const forest=p.fundo==='bosque',base=forest?'#73816a':inside?'#747580':morning?'#93908b':'#747b83',shade=forest?'#4b6358':inside?'#53586a':morning?'#77727b':'#535c6b',light=forest?'#a9a88b':inside?'#a39b94':morning?'#c7b7a4':'#b1ada3';
  if(Number.isInteger(p.cine25d)&&forest)return cinematicForestFloor(S,p);
  S.draw(c=>{
    vgrad(c,-440,-8,880,300,[base,shade,'#293646']);
    // large staggered stone slabs; no high-contrast grid behind the character
    for(let row=0;row<6;row++){
      const y=-7+row*row*7,yn=-7+(row+1)*(row+1)*7;
      const w=42+row*15;
      stroke(c,[[-410,y],[410,y]],shade,1.0);
      for(let i=-13;i<=13;i++){
        const x=(i+(row%2)*.5)*w;
        stroke(c,[[x,y],[x*1.09,yn]],shade,.9);
        if((i+row)%3===0)stroke(c,[[x+7,y+2],[x+16,y+2]],light,.62);
      }
    }
    stroke(c,[[-380,-7],[380,-7]],light,1.6);
  },{depth:.98})
}

// Três áreas persistentes do RPG. Reutilizam o painter, paleta, planos,
// contornos articulados, paralaxe e iluminação do motor NZ.
function market(S,p){
  city(S,{...p,rpg:true});
  S.draw((c,t)=>{
    for(const side of [-1,1]){
      const x=side*102;
      box(c,x-41,-145,82,145,'#576071',6);
      box(c,x-48,-151,96,12,'#a99a7a',3);
      for(let i=0;i<6;i++){
        const left=x-48+i*16;
        tri(c,[[left,-164],[left+16,-164],[left+14,-132],[left+2,-132]],i%2?'#b6a485':'#856781',.75)
      }
      box(c,x-38,-101,76,55,'#73685e',3);
      box(c,x-42,-101,84,7,'#b5a17d',2);
      for(let i=0;i<3;i++){
        const q=x-22+i*22;
        box(c,q-7,-118,14,17,i%2?'#547e83':'#7f6a77',4,.7);
        box(c,q-5,-121,10,5,'#9e957e',2,.55)
      }
      for(let j=0;j<2;j++){
        const q=x+side*(j*17-26);
        box(c,q-9,-41-j*8,18,31,'#9e8064',2);
        stroke(c,[[q-7,-39-j*8],[q+7,-12-j*8]],'#6a5b58',1.2);
      }
      stroke(c,[[x-38,-165],[x-38,-108]],ink,2);
      disc(c,x-38,-106,4,'#f6c778',.7);glow(c,x-38,-106,20,'#ffc477',.21+.05*idle(t,1.7,1,side));
    }
  },{depth:.72})
}
function forest(S,p){
  S.draw((c,t)=>{
    vgrad(c,-540,-430,1080,610,['#263b4c','#517768','#9da98a','#c7b28d']);
    for(let i=-8;i<=8;i++){
      const x=i*55, y=-201+30*Math.sin(i*3);
      box(c,x-8,y,16,234,'#68877b',4,.3);
      for(let j=0;j<3;j++)shape(c,ellipse(x+j*9-9,y-4+13*j,46-j*4,33),'#608877',.26)
    }
    for(let i=0;i<10;i++)spark(c,i*59%390-195,-330+i*47%190,1.6+idle(t,.5,.7,i),'#e4d5a2')
  },{depth:.20,blur:Number.isInteger(p.cine25d)?8:1.6});
  S.draw((c,t)=>{
    for(let i=-4;i<=4;i++){
      if(i===0)continue;
      const x=i*66+((i%2)*14), y=-160+(i%3)*14;
      box(c,x-14,y,28,192,'#52685f',10,.9);
      stroke(c,[[x-5,-91],[x-2,-50],[x-7,-16]],'#394f4c',2.1);
      stroke(c,[[x+6,-54],[x+8,-14]],'#8a8f78',1.5);
      for(let j=0;j<3;j++)shape(c,ellipse(x+(j-1)*24+idle(t,1.5,.34,i+j),y-28-j*8,43,38-j*5),j%2?'#5d846d':'#456b62',.74)
      box(c,x-31,-11,62,8,'#586e5c',5,.45);
      for(let j=0;j<4;j++)tri(c,[[x-34+j*16,-8],[x-29+j*16,-24-j%3*5],[x-24+j*16,-8]],'#7a9272',.36);
    }
  },{depth:.58});
  S.draw((c,t)=>{for(const side of [-1,1]){
    const x=side*96;shape(c,ellipse(x,-3,34,12),'#4e6a58',.7);
    for(let j=0;j<3;j++)disc(c,x+j*8-7,-9-j%2*3,3.4,'#d8bc78',.55);
    glow(c,x,-9,31,'#e6c981',.20)
  }},{depth:.86})
}
function portal(S,p){
  if(p.alavanca)return leverPortal(S,p);
  const event=p.rpg_ui?.tipo==='missao'?p.rpg_ui.evento:null;
  const opening=event==='area'||event==='concluida';
  S.draw((c,t)=>{
    vgrad(c,-540,-440,1080,610,['#253747','#51616e','#777c86']);
    for(let y=-344;y<0;y+=27){
      for(let x=-360;x<360;x+=55){
        const xx=x+((Math.round(y/27)%2)*25);
        box(c,xx,y,53,25,(Math.round(x/55+y/27)%3)?'#576879':'#667581',3,.46)
      }
    }
    for(const x of [-116,116]){
      box(c,x-13,-345,26,348,'#3f5265',5,.9);
      box(c,x-20,-317,40,9,'#8d8f87',3,.6);box(c,x-20,-50,40,9,'#8d8f87',3,.6);
      box(c,x-5,-154,10,24,'#cdad72',3);
      glow(c,x,-138,36,'#eac980',.30)
    }
  },{depth:.28});
  S.draw((c,t)=>{
    const x=57,y=-202,k=opening?follow(t,.15,S.dur*.68,0,1):0;
    box(c,x-69,y,138,204,'#343f55',47,1.35);
    box(c,x-58,y+12,116,191,'#8b8b8a',43,1.0);
    box(c,x-50,y+20,100,183,'#283d52',36,.85);
    c.save();c.beginPath();c.roundRect(x-48,y+22,96,181,34);c.clip();
    vgrad(c,x-48,y+22,96,181,['#385971','#638e89','#d2b87a']);
    glow(c,x,y+101,80,'#78d7be',.40+.28*k);
    for(let side of [-1,1]){
      const dx=x+side*24+side*51*k;
      box(c,dx-25,y+21,50,181,'#526779',3,.8);
      for(let j=0;j<5;j++)stroke(c,[[dx-22,y+40+j*30],[dx+22,y+40+j*30]],'#374b60',1.3);
      box(c,dx-side*12-3,y+99,7,12,'#cbb77c',2)
    }
    c.restore();
    for(let j=0;j<7;j++){const theta=pi+j*pi/6;const rx=x+61*Math.cos(theta),ry=y+54+44*Math.sin(theta);
      spark(c,rx,ry,3.6,j<=6*k?'#83e1c5':'#b0b4ab')
    }
  },{depth:.64});
}

// Same Canvas painter, independent near/mid/far layers; the stone door rises instead of sliding.
function leverPortal(S,p){
  forest(S,p);
  S.draw((c,t)=>{
    const x=49,y=-218,k=leverState(p.alavanca,t,S.dur).gate;
    // Uneven stone lintel, individual blocks, arch and a forest seen inside the opening.
    box(c,x-78,y,156,218,'#384743',44,1.25);
    box(c,x-68,y+11,136,207,'#8a9684',41,1.0);
    box(c,x-55,y+23,110,195,'#344d49',33,1.0);
    c.save();c.beginPath();c.roundRect(x-52,y+26,104,192,30);c.clip();
    vgrad(c,x-52,y+26,104,192,['#405e46','#6c9760','#c7bd7c']);
    for(let i=-3;i<=3;i++){const xx=x+i*18;box(c,xx-3,y+50+i%2*14,6,168,'#526c51',2,.37);shape(c,ellipse(xx,y+41+i%3*6,17,21),'#5d8658',.4)}
    glow(c,x,y+117,72,'#ffdc91',.15+.62*k);
    const yy=y+20-195*k;box(c,x-53,yy,106,198,'#57675d',4,1.05);
    for(let row=0;row<7;row++){const by=yy+row*29;for(let i=0;i<3;i++){const xx=x-52+i*36;box(c,xx,by,35,27,(row+i)%3?'#65776a':'#798477',2,.43);stroke(c,[[xx+5,by+24],[xx+26,by+24]],'#46544b',.9)}}
    for(let i=0;i<13;i++){let a=idle(t,2.3,1.7,i);disc(c,x+(i*23%98)-49,-7-k*7-a,1.6+(i%3)*.6,'#c8b58c',.2)}
    c.restore();
    for(const side of [-1,1])for(let i=0;i<6;i++){const xx=x+side*64,by=y+i*35+8;stroke(c,[[xx-8,by],[xx+8,by+2]],'#45534c',1.4)}
    for(let i=0;i<5;i++){const a=Math.PI+i*Math.PI/4;disc(c,x+65*Math.cos(a),y+57+39*Math.sin(a),2.6,k>.5?'#efca7c':'#a39c7d',.4)}
  },{depth:.72});
  S.draw((c,t)=>{
    // Trail stones and contact details live near the actual actor plane; no repeated flat plate.
    for(let i=-9;i<=9;i++){const x=i*28;shape(c,poly([[x-12,-5],[x+9,-8],[x+15,7],[x-17,11]]),i%2?'#9a9b87':'#777e6d',.48);}
    for(let i=-5;i<=5;i++){const x=i*41;shape(c,ellipse(x,14+Math.sin(i)*3,17,4),'#596551',.28)}
  },{depth:.987});
}

/* Refinement: three atmospheric distance planes, original forest trail and identifiable
   firefly. Near objects stay outside the actors; native character rig and painter intact. */
function cinematicForestFloor(S,p){
  S.draw((c,t)=>{
    vgrad(c,-550,-7,1100,390,['#737b64','#4f6556','#263e3c']);
    // Organic trail widens toward camera, irregular banks and stones indicate perspective.
    shape(c,poly([[-31,-8],[31,-8],[57,34],[113,100],[178,218],[236,350],[-277,350],[-183,203],[-96,90],[-55,38]]),'#b3aa89',.3);
    shape(c,poly([[-31,-8],[-55,38],[-96,90],[-183,203],[-277,350],[-305,350],[-208,201],[-125,88],[-74,35]]),'#788566',.28);
    shape(c,poly([[31,-8],[56,34],[113,100],[178,218],[236,350],[273,350],[204,214],[137,99],[72,37]]),'#667d63',.28);
    for(let i=0;i<28;i++){
      const q=(i+3)/31,y=-4+q*q*285,x=Math.sin(i*4.8)*(19+q*135),w=5+q*21;
      shape(c,ellipse(x,y,w,w*.26),i%3?'#c4b69a':'#8e9074',.36);
    }
    for(let i=0;i<26;i++){
      const q=(i+2)/28,y=5+q*q*270,side=i%2?1:-1,x=side*(39+q*169)+Math.sin(i*7)*9;
      for(let j=0;j<3;j++)stroke(c,[[x+j*2,y],[x+(j-1)*4+idle(t,1,.5,i+j),y-4-q*13]],i%3?'#9c9a70':'#436b59',.65+q*.55);
    }
  },{depth:.979})
}
function cinematicDepth(S,p){
  const near=p.cine25d===1||p.cine25d===3, first=cineCamera(p.cine25d,0,S.dur);
  if(p.fundo==='ponte'){
    S.draw(c=>{
      // Distant shoreline, two mountain silhouettes with atmospheric distance.
      shape(c,poly([[-520,-140],[-390,-202],[-315,-188],[-260,-245],[-177,-221],[-104,-191],[-28,-232],[46,-199],[122,-240],[194,-213],[272,-167],[375,-206],[515,-148],[515,-110],[-520,-110]]),'#9caeb2',.20);
      shape(c,poly([[-550,-117],[-340,-155],[-253,-137],[-170,-176],[-85,-142],[20,-170],[102,-137],[190,-162],[310,-125],[550,-143],[550,-110],[-550,-110]]),'#698b91',.30);
      for(let i=0;i<8;i++){
        const x=-190+i*52;
        shape(c,ellipse(x,-127+Math.sin(i*3)*7,24,7),'#7d9b9d',.12)
      }
    },{depth:.45,blur:7});
  }
  if(p.fundo==='bosque'){
    S.draw((c,t)=>{
      for(let i=-7;i<=7;i++){
        const x=i*38+11,y=-188+Math.sin(i*6)*17;
        stroke(c,[[x,-8],[x-4,y+50],[x+2,y-60]],'#7b9585',2.3);
        for(let j=0;j<4;j++){
          shape(c,ellipse(x-18+j*12,y-j*7,25,13),'#8ea591',.15);
        }
      }
    },{depth:.41,blur:5.5});
  }
  S.draw((c,t)=>{
    const fog=c.createLinearGradient(0,-263,0,12);fog.addColorStop(0,'rgba(174,198,188,.01)');fog.addColorStop(1,'rgba(203,207,164,.16)');
    c.fillStyle=fog;c.fillRect(-500,-310,1000,322);
  },{depth:.47,blur:3});
  S.draw((c,t)=>{
    const o=cineOrb(p.cine25d,t,S.dur),beat=Math.sin(t*38+2*p.cine25d);
    c.save();c.translate(o.x,o.y);c.rotate(.24+.20*Math.sin(t*4));
    // Abdomen is emissive; body, antenna and two flapping wings stay sharp.
    glow(c,-4,0,15,'#ffcc5d',.43+.12*Math.sin(t*6.2));
    for(const side of [-1,1]){
      c.save();c.translate(-.2,side*1.3);c.rotate(side*(.45+.28*beat));
      c.globalAlpha=.84;shape(c,ellipse(-2.0,side*(3+Math.abs(beat)*1.6),5.7,2.8),'#e9f4dd',.40);
      stroke(c,[[-4.3,side*2.0],[-.4,side*4.5]],'#acc5af',.45);c.restore();
    }
    shape(c,ellipse(-3.7,0,6.0,3.7),'#e8ab44',.78);
    disc(c,-5.1,-.2,2.7,'#fff4ae',.08);
    shape(c,ellipse(1.7,0,3.7,3.0),'#494637',.78);
    disc(c,5.0,-.15,2.55,'#666044',.65);
    stroke(c,[[6,-1.2],[9,-3.0],[10,-4.0]],'#302f29',.75);
    stroke(c,[[6,.8],[9,2.8],[10,3.8]],'#302f29',.75);
    disc(c,5.8,-.8,.65,'#fff9d0',0);c.restore();
    for(let j=0;j<2;j++){const a=(t*.85+j*.41)%1;c.save();c.globalAlpha=(1-a)*.37;
      disc(c,o.x-12*a-9,o.y+4*a,1.3*(1-a)+.4,'#fce8ad',0);c.restore()}
  },{depth:.955});
  // World-anchored near planes, not screen overlay. As camera trucks horizontally
  // the edge leaves move out earlier than the distant trunks/shoreline.
  if(p.fundo==='bosque'){
    S.draw((c,t)=>{
      const x=first.x-first.h*.278,y=first.y-first.h*.48;
      c.save();c.globalAlpha=.88;
      stroke(c,[[x-11,y-20],[x-9,y+42],[x-17,y+94]],'#324e45',19);
      stroke(c,[[x-8,y+33],[x+14,y+9],[x+23,y-5]],'#354d44',5);
      for(let i=0;i<6;i++){
        c.save();c.translate(x+2+i*6,y-5+Math.sin(i*3)*10+idle(t,1,.4,i));c.rotate(.45+i*.07);
        shape(c,ellipse(0,0,13+i,7.6),'#3d6953',.46);c.restore();
      }c.restore();
    },{depth:1.24,blur:near?12:9});
  }else if(p.fundo==='ponte'){
    S.draw((c,t)=>{
      const x=first.x-first.h*.29;
      c.save();c.globalAlpha=.76;
      box(c,x-8,15,13,78,'#4b4e50',2);
      stroke(c,[[x-13,35],[x+47,55]],'#756d62',9);
      c.restore()
    },{depth:1.13,blur:near?10:7})
  }else if(p.fundo==='mercado'){
    S.draw((c,t)=>{
      const x=first.x-first.h*.27,y=first.y-first.h*.46;
      c.save();c.globalAlpha=.88;
      for(let j=0;j<5;j++)shape(c,poly([[x-14+j*10,y-16],[x-4+j*10,y-16],[x+2+j*10,y+7],[x-9+j*10,y+9]]),j%2?'#785b6b':'#a49476',.43);
      c.restore()
    },{depth:1.21,blur:8})
  }
}
