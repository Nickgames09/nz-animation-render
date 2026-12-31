// NZ: A lanterna do bosque. Formas originais, sem arte/lore/interface do exemplo.
// O adaptador injeta a paleta P/S/PAL, px/grad/ball/hills do pack MIT pinado.
const C={ink:'#1a1c2c',plum:'#5d275d',red:'#b13e53',peach:'#ef7d57',gold:'#ffcd75',
 lime:'#a7f070',leaf:'#38b764',teal:'#257179',midnight:'#29366f',blue:'#3b5dc9',sky:'#41a6f6',
 aqua:'#73eff7',white:'#f4f4f4',stone:'#94b0c2',slate:'#566c86',dark:'#333c57'};
const cl=n=>Math.max(0,Math.min(1,n)),e=n=>{n=cl(n);return n*n*(3-2*n)},mix=(a,b,q)=>a+(b-a)*q;
const easeAt=(t,a,b)=>e((t-a)/(b-a)),pi=Math.PI;
const POSE_FPS=RS.story.fps===60?60:30;
const names=['trilha','margem','pedras','pegar','subir','acender'];
if(RS.story.beats.map(b=>b.id).join('|')!==names.join('|'))throw Error('Planos da lanterna divergentes');
var PICK_T=6.20,HANG_T=9.72,POST_X=392,LAMP_X=268;
const bank0=174,bank1=249;
const stones=[{x:181,y:173,w:18},{x:202,y:171,w:18},{x:224,y:174,w:18},{x:246,y:172,w:18}];
const crossings=[164,181,202,224,246,255];
function landHeight(x){
  if(x>=300)return 176-Math.min(6,Math.max(0,Math.floor((x-300)/14)))*5;
  return 176;
}
function footGround(x){
  if(x>=bank0&&x<bank1){
    const s=stones.find(s=>Math.abs(x-s.x)<=s.w/2);
    if(s)return s.y;return 187;
  }
  return landHeight(x);
}
function walkingFeet(x,start){
 const length=18,d=x-start;
 return [0,length/2].map((off,i)=>{
   const p=(d+off)/length,n=Math.floor(p),f=p-n,anchor=start+n*length+length/2-off;
   const front=POSE_FPS===60&&start===255?i===0:i===1;
   if(f<=.55)return {x:anchor,y:footGround(anchor),planted:true,front};
   const q=e((f-.55)/.45),nx=anchor+length;
   return {x:mix(anchor,nx,q),y:mix(footGround(anchor),footGround(nx),q)-Math.sin(pi*q)*7,planted:false,front};
 });
}
function idleFeet(x){
 return [{x:x-5,y:footGround(x-5),planted:true,front:false},{x:x+5,y:footGround(x+5),planted:true,front:true}];
}
function crossAt(t){
 const anchors=POSE_FPS===60?[170,181,202,224,246,255]:crossings;
 const f=cl((t-3.6)/1.8)*(anchors.length-1),j=Math.min(anchors.length-2,Math.floor(f)),u=e(f-j);
 const a=anchors[j],b=anchors[j+1],from=j?anchors[j-1]:(POSE_FPS===60?163:a-5);
 const front=POSE_FPS===60?j%2===0:j%2===1;
 const planted={x:a,y:footGround(a),planted:true,front};
 const swing={x:mix(from,b,u),y:mix(footGround(from),footGround(b),u)-Math.sin(pi*u)*9,planted:u>=.999,front:!front};
 if(swing.planted){swing.x=b;swing.y=footGround(b)}
 const feet=POSE_FPS===60?(front?[swing,planted]:[planted,swing]):(j%2?[swing,planted]:[planted,swing]);
 const bodyA=POSE_FPS===60&&j===0?164:a;
 return {x:mix(bodyA,b,u),ground:mix(footGround(a),footGround(b),u),feet};
}
function settleBank60(t){
 const prev=walkingFeet(164,26),rear=prev.find(f=>!f.front),front=prev.find(f=>f.front),q=easeAt(t,3.25,3.55);
 return [{x:mix(rear.x,163,q),y:mix(rear.y,footGround(163),q),planted:q>=1,front:false},front];
}
function settleShore60(t){
 const q=easeAt(t,5.40,5.73);
 return [{x:255,y:footGround(255),planted:true,front:false},{x:mix(246,264,q),y:mix(footGround(246),footGround(264),q)-Math.sin(pi*q)*6,planted:q>=1,front:true}];
}
function settleMirante60(t){
 const prev=walkingFeet(373,255),q=easeAt(t,8.98,9.18);
 return prev.map(f=>f.planted?f:{x:mix(f.x,Math.round(f.x),q),y:mix(f.y,footGround(Math.round(f.x)),q),planted:q>=1,front:f.front});
}
function bodyGround60(x){
 let y=176;
 // O pé permanece na pedra/degrau; o tronco suaviza a subida vertical.
 for(let j=1;j<=6;j++)y-=5*easeAt(x,300+14*j-4,300+14*j+4);
 return y;
}
function locomotionWeight60(t){
 return easeAt(t,0,.16)*(1-easeAt(t,3.02,3.25))+
 easeAt(t,3.6,3.74)*(1-easeAt(t,5.22,5.4))+
 easeAt(t,7.2,7.4)*(1-easeAt(t,8.75,8.98));
}
function heroAt(t){
 let x,feet,ground,walk=false;
 if(t<3.25){x=26+138*easeAt(t,0,3.25);feet=walkingFeet(x,26);ground=landHeight(x);walk=true}
 else if(t<3.6){x=164;feet=POSE_FPS===60?settleBank60(t):idleFeet(x);ground=landHeight(x)}
 else if(t<5.4){const c=crossAt(t);x=c.x;feet=c.feet;ground=c.ground;walk=true}
 else if(t<7.2){x=255;feet=POSE_FPS===60?settleShore60(t):idleFeet(x);ground=landHeight(x)}
 else if(t<8.98){x=255+118*easeAt(t,7.2,8.98);feet=walkingFeet(x,255);ground=POSE_FPS===60?bodyGround60(x):landHeight(x);walk=true}
 else{x=373;feet=POSE_FPS===60?settleMirante60(t):idleFeet(x);ground=POSE_FPS===60?bodyGround60(x):landHeight(x)}
 const w=POSE_FPS===60?locomotionWeight60(t):(walk?1:0);
 const crouch=(POSE_FPS===60?14:11)*easeAt(t,POSE_FPS===60?5.40:5.47,6.10)*(1-easeAt(t,6.30,POSE_FPS===60?7.08:6.98));
 const idle=.65*Math.sin(t*3),gait=1.2*Math.abs(Math.sin((x-26)*pi/9));
 const bob=POSE_FPS===60?mix(idle,gait,w):(walk?gait:idle);
 const lean=POSE_FPS===60?(3.4*easeAt(t,5.50,6.12)*(1-easeAt(t,6.38,7.08))+2.1*easeAt(t,9.05,HANG_T)*(1-easeAt(t,HANG_T,10.32))):0;
 return {x,ground,feet,walk,crouch,baseY:ground+crouch-bob,motionWeight:w,lean};
}
function cameraAt(t){
 const v=[[0,0,0],[1.8,48,0],[2.95,124,0],[3.6,132,0],[5.4,190,0],[7.2,190,0],[9.0,306,25],[11.0,320,30]];
 let j=1;while(j<v.length-1&&t>v[j][0])j++;
 const a=v[j-1],b=v[j],q=e((t-a[0])/(b[0]-a[0]));
 return {x:mix(a[1],b[1],q),y:mix(a[2],b[2],q)};
}
function handAt(t,h){
 const sway=POSE_FPS===60?Math.sin((h.x-26)*pi/9)*3.2*h.motionWeight:(h.walk?Math.sin((h.x-26)*pi/9)*2.8:0),carry={x:h.x+16+sway,y:h.baseY-24};
 if(t<PICK_T){
   const q=easeAt(t,5.62,PICK_T),base={x:h.x+13+sway,y:h.baseY-21};
   return {x:mix(base.x,LAMP_X,q),y:mix(base.y,footGround(LAMP_X)-16,q)};
 }
 if(t<7.0){const q=easeAt(t,PICK_T,7.0);return {x:mix(LAMP_X,carry.x,q),y:mix(footGround(LAMP_X)-16,carry.y,q)}}
 if(t<9.02)return carry;
 if(t<HANG_T){const q=easeAt(t,9.02,HANG_T);return {x:mix(carry.x,POST_X,q),y:mix(carry.y,landHeight(POST_X)-44,q)}}
 const q=easeAt(t,HANG_T,10.35);
 return {x:mix(POST_X,h.x+13,q),y:mix(landHeight(POST_X)-44,h.baseY-21,q)};
}
function lanternAt(t,h){
 if(t<PICK_T)return {x:LAMP_X,y:footGround(LAMP_X)-16};
 if(t<HANG_T)return handAt(t,h);
 return {x:POST_X,y:landHeight(POST_X)-44};
}
function payoffLevel(t){return easeAt(t,HANG_T,10.48)}

// As formas usem somente a grade e a paleta do pack: unidade native 1 = 5 pixels.
function r(g,x,y,w,h,c){px(g,Math.round(x)*P,Math.round(y)*P,Math.max(1,Math.round(w))*P,Math.max(1,Math.round(h))*P,c)}
function line(g,x0,y0,x1,y1,w,c){
 x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);
 let dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1,err=dx+dy;
 for(let n=0;n<512;n++){r(g,x0-Math.floor(w/2),y0-Math.floor(w/2),w,w,c);if(x0===x1&&y0===y1)break;
   const a=2*err;if(a>=dy){err+=dy;x0+=sx}if(a<=dx){err+=dx;y0+=sy}}
}
const sx=(x,c)=>Math.round(x-c.x),sy=(y,c)=>Math.round(y+c.y);
function hashMix(n){return hash(n)}
function colorMix(a,b,q){return '#'+[1,3,5].map(i=>Math.round(mix(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),q)).toString(16).padStart(2,'0')).join('')}
function cloud(g,x,y,n,c){
 r(g,x+2*n,y,6*n,2*n,c);r(g,x,y+2*n,10*n,2*n,c);r(g,x+3*n,y-2*n,4*n,2*n,c);r(g,x+2*n,y+4*n,7*n,n,C.stone)
}
function distantTree(g,x,y,h,c){
 const w=Math.floor(h*.32);
 r(g,x-2,y-h+12,4,h-10,C.dark);r(g,x-w,y-h+6,w*2,12,c);
 r(g,x-w+3,y-h,Math.max(3,w*2-6),9,c);r(g,x-w-3,y-h+14,w*2+6,9,c);
}
function nearTree(g,wx,c,t,h=88,seed=1){
 const x=sx(wx,c),y=sy(landHeight(wx),c),w=Math.round(h*.37);
 r(g,x-5,y-h+17,12,h-17,C.ink);r(g,x-3,y-h+18,8,h-18,C.plum);r(g,x+1,y-h+18,3,h-18,C.peach);
 line(g,x-1,y-h+34,x-w+9,y-h+18,4,C.plum);line(g,x+2,y-h+39,x+w-8,y-h+19,4,C.plum);
 r(g,x-w,y-h+5,w*2,28,C.ink);r(g,x-w+3,y-h+2,w*2-6,27,C.teal);r(g,x-w+10,y-h-7,w*2-20,24,C.teal);
 r(g,x-w+8,y-h+4,w*2-16,11,C.leaf);r(g,x-w+16,y-h-5,w*2-32,8,C.leaf);
 r(g,x-w-3,y-h+18,13,16,C.teal);r(g,x+w-10,y-h+15,13,13,C.teal);
 for(let i=0;i<20;i++){const dx=Math.floor((hashMix(seed*31+i)-.5)*(w*2-8)),yy=y-h+Math.floor(hashMix(seed*53+i+4)*24);r(g,x+dx,yy,2+(i%2),1,i%3?C.leaf:C.lime)}
 const f=Math.floor(t*(POSE_FPS===60?18:12));for(let i=0;i<3;i++)r(g,x-w+7+i*9+Math.round(Math.sin(f*.25+i)),y-h+26+i%2,2,1,C.leaf)
}
function drawSky(g,t,c){
 const dusk=easeAt(t,6.35,10.3),dy=c.y;
 grad(g,[[0,colorMix(C.sky,C.midnight,dusk)],[.52,colorMix(C.aqua,C.teal,dusk)],[1,colorMix(C.gold,C.plum,dusk)]],0,174*P);
 const sunX=107-c.x*.09,sunY=45+dy*.12+9*dusk;
 ball(g,sunX*P,sunY*P,15*P,C.gold,C.gold,C.peach);
 for(let i=0;i<3;i++){const x=((i*78-t*3.0-c.x*.12+500)%202)-30;cloud(g,x,39+i*15+dy*.14,2,dusk>.5?C.slate:C.white)}
 // Parallax native: fundo, montanhas, bosques, mata próxima, caminho.
 hills(g,(114+dy*.22)*P,23*P,.006,3,dusk>.5?C.plum:C.slate,c.x*P*.12);
 hills(g,(139+dy*.35)*P,20*P,.011,9,dusk>.5?C.midnight:C.teal,c.x*P*.27);
 for(let i=-3;i<14;i++){const x=i*29-c.x*.44;distantTree(g,x,150+dy*.55,28+(i%3+3)%3*9,dusk>.5?C.ink:C.teal)}
 for(let i=-3;i<21;i++){const x=i*38-c.x*.67;distantTree(g,x,167+dy*.74,42+(i%4+4)%4*5,C.teal)}
}
function groundDraw(g,t,c){
 const shift=Math.round(c.y);
 for(let i=0;i<144;i++){
   const world=i+Math.round(c.x),isBrook=world>=bank0&&world<bank1;
   if(isBrook){
     const base=185+shift;r(g,i,base,1,256-base,C.midnight);
     r(g,i,base,1,4,C.sky);r(g,i,base+4,1,9,C.teal);
     if(((world+Math.floor(t*28))%17+17)%17<4)r(g,i,base+1+(world%3),1,1,C.aqua);
     if(((world+Math.floor(t*15))%31+31)%31<7)r(g,i,base+11+(world%4),1,1,C.blue);
   }else{
     const y=landHeight(world)+shift;
     r(g,i,y,1,256-y,C.dark);r(g,i,y,1,3,C.teal);r(g,i,y-1,1,2,C.leaf);
     if(world%7===0)r(g,i,y+8,1,4,C.plum);
     if(world%9===0)r(g,i,y+17,1,2,C.slate);
     if(world%11===0)r(g,i,y-3,2,3,C.lime);
   }
 }
 for(const st of stones){
   const x=sx(st.x,c),y=sy(st.y,c);
   r(g,x-st.w/2,y+2,st.w,12,C.dark);r(g,x-st.w/2+1,y,st.w-2,9,C.slate);
   r(g,x-st.w/2+2,y,st.w-4,2,C.stone);r(g,x-st.w/2+4,y+2,st.w-9,2,C.stone);
   r(g,x+2,y+8,st.w/2-3,3,C.ink)
 }
 // Cercas e pedrinhas no caminho inicial.
 for(let wx=8;wx<142;wx+=24){
   const x=sx(wx,c),y=sy(landHeight(wx),c);
   r(g,x-1,y-16,3,17,C.plum);r(g,x,y-17,2,2,C.peach);
   if(wx<118){r(g,x+1,y-13,24,2,C.peach);r(g,x+1,y-8,24,2,C.plum)}
 }
 // Capim, flores e cogumelos com detalhes de escala nativa, estáveis no mundo.
 const begin=Math.floor(c.x/16)*16;
 for(let wx=begin;wx<c.x+156;wx+=16){
   if(wx>=bank0&&wx<bank1)continue;
   const x=sx(wx,c),y=sy(landHeight(wx),c),h=hashMix(wx+13),wind=Math.round(Math.sin(t*2.1+wx)*1);
   r(g,x,y-5,2,5,C.teal);r(g,x-3+wind,y-4,3,2,C.leaf);r(g,x+2+wind,y-6,3,2,C.lime);
   if(h>.55){r(g,x+6,y-7,1,6,C.leaf);r(g,x+4,y-9,5,3,h>.8?C.peach:C.gold);r(g,x+6,y-8,1,1,C.white)}
   if(h<.22){r(g,x-6,y-3,5,3,C.slate);r(g,x-5,y-4,3,1,C.stone)}
 }
 // Degraus desenhados em pedra/terra para os pés seguirem a elevação.
 for(let wx=314;wx<=384;wx+=14){const y=sy(landHeight(wx),c),x=sx(wx,c);r(g,x,y,13,2,C.stone);r(g,x,y+2,3,4,C.slate)}
}
function postDraw(g,c,t){
 const y=sy(landHeight(POST_X),c),x=sx(POST_X,c);
 r(g,x+7,y-48,5,48,C.ink);r(g,x+8,y-47,3,47,C.plum);r(g,x+9,y-47,1,46,C.peach);
 r(g,x-2,y-48,12,4,C.ink);r(g,x-2,y-47,12,2,C.peach);r(g,x-1,y-45,2,4,C.dark);
 const q=payoffLevel(t);
 if(q>.15){for(let i=0;i<4;i++){r(g,x+14+i*3,y-16+(i%2)*3,2,2,i%2?C.gold:C.lime)}}
}
function limb(g,h,c,foot,back=false){
 const gx=sx(h.x+(back?-4:3),c),gy=sy(h.baseY-17,c),fx=sx(foot.x,c),fy=sy(foot.y,c);
 const kx=Math.round((gx+fx)*.5+2),ky=Math.round((gy+fy)*.5-1);
 line(g,gx,gy,kx,ky,7,C.ink);line(g,kx,ky,fx,fy-3,6,C.ink);
 line(g,gx,gy,kx,ky,5,back?C.teal:C.leaf);line(g,kx,ky,fx,fy-4,4,back?C.dark:C.teal);
 r(g,fx-3,fy-4,9,4,C.ink);r(g,fx-2,fy-4,8,2,back?C.dark:C.slate);r(g,fx+3,fy-1,5,1,C.ink)
}
function heroDraw(g,h,c,t){
 const x=sx(h.x,c)+Math.round(h.lean),y=sy(h.baseY,c),frame=Math.floor(t*(POSE_FPS===60?18:12));
 const rear=h.feet.find(f=>!f.front)||h.feet[0],front=h.feet.find(f=>f.front)||h.feet[1];
 limb(g,h,c,rear,true);
 const armSwing=POSE_FPS===60?Math.round(Math.sin((h.x-26)*pi/9)*4*h.motionWeight):(h.walk?Math.round(Math.sin((h.x-26)*pi/9)*4):0);
 line(g,x-9,y-35,x-14+armSwing,y-25,6,C.ink);line(g,x-10,y-34,x-13+armSwing,y-26,4,C.gold);
 r(g,x-13+armSwing,y-26,5,5,C.peach);
 // Backpack, camisa e jardineira; peças de cor e sombra de 1 pixel.
 r(g,x-15,y-38,9,19,C.ink);r(g,x-14,y-37,7,16,C.dark);r(g,x-13,y-36,4,13,C.plum);r(g,x-13,y-22,5,2,C.peach);
 r(g,x-10,y-38,21,23,C.ink);r(g,x-9,y-37,19,21,C.teal);r(g,x-8,y-37,17,9,C.gold);
 r(g,x-8,y-29,17,13,C.leaf);r(g,x-1,y-28,9,12,C.teal);
 r(g,x-6,y-36,3,14,C.dark);r(g,x+5,y-36,3,14,C.dark);r(g,x-5,y-24,8,6,C.ink);
 r(g,x-4,y-24,6,5,C.teal);r(g,x-3,y-23,4,1,C.lime);
 limb(g,h,c,front,false);
 // Rosto, chapéu de aba grande, lenço curto de personagem original.
 r(g,x-10,y-53,20,17,C.ink);r(g,x-8,y-52,17,14,C.peach);r(g,x-6,y-51,13,11,C.gold);
 r(g,x+8,y-47,4,5,C.peach);r(g,x+9,y-46,2,2,C.gold);
 r(g,x+3,y-49,2,3,C.ink);r(g,x+3,y-49,1,1,C.white);
 r(g,x+3,y-42,4,1,C.plum);r(g,x-9,y-52,5,10,C.plum);r(g,x-8,y-51,2,8,C.dark);
 r(g,x-10,y-37,18,4,C.red);r(g,x-10,y-36,18,2,C.peach);
 r(g,x-15-(frame%3===0?1:0),y-34,6,4,C.red);r(g,x-17,y-31+(frame%2),5,2,C.red);
 r(g,x-17,y-57,35,4,C.ink);r(g,x-16,y-56,33,3,C.gold);
 r(g,x-12,y-65,23,10,C.ink);r(g,x-10,y-64,19,8,C.peach);
 r(g,x-9,y-64,15,3,C.gold);r(g,x-11,y-59,21,3,C.plum);r(g,x-10,y-59,5,2,C.red);
 const p=handAt(t,h),hx=sx(p.x,c),hy=sy(p.y,c),shx=x+9,shy=y-35;
 const ex=Math.round(mix(shx,hx,.55)),ey=Math.round(mix(shy,hy,.55)+2);
 line(g,shx,shy,ex,ey,7,C.ink);line(g,shx,shy,ex,ey,5,C.gold);
 line(g,ex,ey,hx,hy,5,C.ink);line(g,ex,ey,hx,hy,3,C.peach);
 r(g,hx-2,hy-2,5,5,C.gold);r(g,hx+1,hy-2,2,3,C.peach)
}
function aura(g,x,y,t,level){
 for(let i=0;i<8;i++){
   const a=i*pi*.25+t*.38,rad=9+5*level+Math.sin(t*4+i)*2;
   r(g,x+Math.cos(a)*rad,y+7+Math.sin(a)*rad,1+(i%3===0),1,i%3===0?C.white:C.gold)
 }
}
function lanternDraw(g,l,c,t,level){
 const x=sx(l.x,c),y=sy(l.y,c);
 aura(g,x,y,t,level);
 r(g,x-4,y-2,9,2,C.ink);r(g,x-3,y-4,7,2,C.gold);r(g,x-5,y+1,11,14,C.ink);
 r(g,x-4,y+2,9,3,C.peach);r(g,x-4,y+5,9,8,C.teal);r(g,x-2,y+5,5,8,C.aqua);
 r(g,x-1,y+6,3,4,C.white);r(g,x,y+9,1,3,C.gold);r(g,x-4,y+13,9,2,C.gold)
}
function fireflies(g,c,t,level){
 const n=8+Math.round(18*level);
 for(let i=0;i<n;i++){
   const world=28+((hashMix(i+70)*470+t*(4+i%5))%470),x=sx(world,c),y=82+hashMix(i*17+3)*89+Math.sin(t*2.3+i*2.1)*8+c.y*.4;
   if(x<0||x>144)continue;
   const glow=Math.sin(t*3.7+i*1.83)>.2;
   if(glow){r(g,x-1,y,3,1,i%2?C.aqua:C.gold);r(g,x,y-1,1,3,i%2?C.aqua:C.gold)}
   r(g,x,y,1,1,glow?C.white:C.lime)
 }
 if(level>.2){
  for(const wx of [349,365,406,419,433]){
    const x=sx(wx,c),y=sy(landHeight(wx),c)-11;
    r(g,x,y,2,9,C.leaf);r(g,x-2,y-2,6,4,C.gold);r(g,x,y-1,2,2,C.white)
  }
 }
}
function drawBosque(g,k){
 const t=k.t,c=cameraAt(t),h=heroAt(t),l=lanternAt(t,h),level=payoffLevel(t);
 drawSky(g,t,c);
 for(const [i,wx] of [-12,54,119,150,283,327,424,473].entries())nearTree(g,wx,c,t,73+i%3*13,i+5);
 groundDraw(g,t,c);postDraw(g,c,t);
 fireflies(g,c,t,level);
 // Prop no chão fica atrás da mão; depois de pegar fica sobre a mão.
 if(t<PICK_T)lanternDraw(g,l,c,t,.25);
 heroDraw(g,h,c,t);
 if(t>=PICK_T)lanternDraw(g,l,c,t,.45+.55*level);
 // Folhagem de primeiro plano só nas bordas, longe do personagem/caption.
 const f=Math.floor(t*(POSE_FPS===60?18:12));
 for(let i=0;i<4;i++){const x=i%2?141-i:2+i,y=199+i*7;line(g,x,y+22,x+(i%2?-6:6)+Math.round(Math.sin(f*.24+i)*2),y,3,C.teal);r(g,x+(i%2?-7:5),y-2,4,4,C.leaf)}
}
RS.define({res:[144,256],step:POSE_FPS,scenes:Array(6).fill(drawBosque),
 small:c=>RS.palettize(c,PAL,34),caption:(g,k)=>RS.pixelCaption(g,k,{px:P,y:1050,hi:C.gold,color:C.white,outline:C.ink,maxw:650,lh:12,box:{fill:C.ink,stroke:C.stone}}),transition:'cut'});
