// NZ original: city lights, tram and plaza. The pinned add/orb/sky/row are generic visual techniques only.
const ids=['bairro','janelas','bondinho','avenida','praca','revelacao'];
if(RS.story.beats.map(b=>b.id).join('|')!==ids.join('|'))throw Error('Planos da cidade divergentes');
const {rr,disc,text,line}=RS,RAIL=934,TY=RAIL-16,TRAMW=272,PLAZA=1850;
const buildings=[],lamps=[];
function init(){
 const r=rng(1224);
 for(let i=0;i<13;i++){const x=-160+i*137,w=115+r()*18,h=280+r()*310;buildings.push({i,x,w,h,y:735-h,type:i%4,seed:i+31,on:.22+i*.47})}
 for(let i=0;i<16;i++)lamps.push({x:-150+i*150,on:.44+i*.40});
}
function vehicle(t){
 // Trapezoidal speed with eased endpoints; displacement integrated analytically.
 const T=8.9,A=.85,B=1.25,u=clamp(t,0,T),v=1450/(T-(A+B)/2);
 let d;if(u<A)d=v*u*u/(2*A);else if(u<T-B)d=v*(u-A/2);else{let s=T-u;d=1450-v*s*s/(2*B)}
 return{x:110+d,y:TY,angle:d/16,head:seg(t,.12,.7,'io3')};
}
function cam(t){const v=vehicle(t),q=seg(t,7.0,10,'io3');return v.x+lerp(54,246,q)}
function light(g,x,y,c,a,r=40){if(a<=0)return;add(g,()=>orb(g,x,y,r,c,a))}
function poly(g,pts,col){g.fillStyle=col;g.fill(RS.poly(pts))}
function rect(g,x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
function bgLayers(g,t,c){
 sky(g,'#090d24','#192955','#51405e');
 // Distant cached original kit towers: parallax and separate layer, no demo subject.
 const off=((c*.24)%720+720)%720;
 g.save();g.globalAlpha=.67;for(let i=-1;i<=2;i++)g.drawImage(row('nz-far',51,14,110,330,['#293a68','#403c61'],.22,4),i*720-off,-102);g.restore();
 // Lower middle skyline in its own plane; static source glazing with modest halo.
 const md=((c*.45)%720+720)%720;
 g.save();g.globalAlpha=.86;for(let i=-1;i<=2;i++)g.drawImage(row('nz-mid',73,10,160,385,['#182744','#24263f'],.34,5),i*720-md,-37);g.restore();
}
function facade(g,b,t){
 const {x,y,w,h,type,i,on}=b,s=seg(t,on,on+.55,'io3');
 // Lateral face + top bevel, shadow on unlit side.
 poly(g,[[x+w,y],[x+w+16,y+12],[x+w+16,735],[x+w,735]],'#0d172a');
 poly(g,[[x-9,y],[x+5,y-15],[x+w+16,y-15],[x+w,y]],'#31435d');
 rect(g,x,y,w,h, type%2?'#21334c':'#2a3449');
 const grad=RS.vgrad(g,[[0,'#35445b'],[1,'#142237']],y,735);g.fillStyle=grad;g.fillRect(x,y,w,h);
 rect(g,x,y+12,5,h-12,'#40546c');rect(g,x+w-5,y+6,5,h-6,'#0d192d');
 if(type===0){rect(g,x+14,y-34,w-28,20,'#24334c');rect(g,x+w*.52,y-57,3,23,'#647385')}
 if(type===1)poly(g,[[x,y],[x+w*.5,y-35],[x+w,y]],'#263951');
 if(type===2){rect(g,x+w*.18,y-20,w*.64,20,'#24334c');rect(g,x-4,y+22,w+8,4,'#5c6276')}
 const cols=type===3?3:4,dx=w/(cols+1);
 for(let f=0,yy=y+36;yy<687;yy+=45,f++){
  rect(g,x+4,yy+30,w-8,2,'#35435a');
  for(let k0=0;k0<cols;k0++){
   const xx=x+(k0+1)*dx-9,ready=on+f*.065+hash(i*219+f*31+k0)*.38;
   const a=seg(t,ready,ready+.28,'io3'),color=hash(i*63+k0*3+f*13)>.27?WARM:COOL;
   rect(g,xx-2,yy-2,22,27,'#101c2f');rect(g,xx,yy,18,23,'#172437');
   if(a>.01){g.globalAlpha=a*.9;rect(g,xx,yy,18,23,color);g.globalAlpha=1;rect(g,xx+8,yy,2,23,'#38405a');rect(g,xx,yy+10,18,2,'#38405a');}
  }
 }
 // Shop fronts cast broad warm light onto the pavement once open.
 rect(g,x+8,691,w-16,44,'#101c2a');rect(g,x+12,697,w-24,31,'#26354a');
 if(s>0){g.globalAlpha=s;rect(g,x+15,700,w-30,24,'#f3b97b');rect(g,x+w/2-3,700,6,24,'#5b5060');g.globalAlpha=1;light(g,x+w/2,720,WARM,s*.4,70)}
 rect(g,x-3,735,w+8,5,'#121926')
}
function lamp(g,p,t){
 const x=p.x,a=seg(t,p.on,p.on+.44,'io3');
 // One connected pole and shade, anchored on pavement; ground pools are under objects.
 rect(g,x-3,634,6,153,'#172333');rect(g,x-12,782,24,5,'#101b29');
 line(g,[[x,639],[x+25,626],[x+46,626]],'#3b4a5c',5);
 poly(g,[[x+39,622],[x+59,622],[x+65,637],[x+32,637]],'#374359');
 if(a>0){rect(g,x+35,636,27,4,'#ffe4b3');light(g,x+49,639,WARM,a*.93,56);light(g,x+49,778,WARM,a*.32,95)}
}
function tree(g,x,y,t){
 rect(g,x-6,y-116,12,117,'#263446');
 for(const [dx,dy,r] of [[-27,-99,38],[19,-104,46],[0,-141,39],[-15,-65,35]])disc(g,x+dx,y+dy,r,'#193e43');
 for(const [dx,dy,r] of [[-22,-112,24],[15,-124,31],[0,-78,25]])disc(g,x+dx,y+dy,r,'#2d5557');
 const a=seg(t,7.2,8.6,'io3');if(a>0){for(let j=0;j<6;j++)disc(g,x+Math.sin(j*2)*30,y-104+Math.cos(j*3)*29,2.4,'#ffe3a2')}
}
function plaza(g,t){
 const a=seg(t,6.9,8.7,'io3'),X=PLAZA;
 poly(g,[[X-250,719],[X+264,719],[X+322,808],[X-320,808]],'#3b4a64');
 for(let i=0;i<9;i++)line(g,[[X-250+60*i,721],[X-305+75*i,807]],'#526077',2);
 for(let j=0;j<3;j++)line(g,[[X-278-15*j,741+j*27],[X+281+15*j,741+j*27]],'#526077',2);
 // Quiet pavilion and arch rise behind fountain.
 for(const dx of [-190,-103,103,190]){rect(g,X+dx-7,481,14,235,'#506078');rect(g,X+dx-13,708,26,10,'#2b394d');}
 poly(g,[[X-215,490],[X-162,447],[X+156,447],[X+215,490]],'#384d62');
 rect(g,X-217,489,434,12,'#69778b');rect(g,X-218,502,435,5,'#25354a');
 for(let j=0;j<9;j++){const xx=X-176+j*44;disc(g,xx,497,4,'#ffe1a3');light(g,xx,497,WARM,a*.6,32)}
 tree(g,X-252,752,t);tree(g,X+250,753,t);
 for(const dx of [-180,180]){rect(g,X+dx-36,751,72,11,'#654e44');rect(g,X+dx-29,762,5,21,'#24354a');rect(g,X+dx+24,762,5,21,'#24354a');}
 g.save();g.translate(X,744);g.fillStyle='#132c3e';g.beginPath();g.ellipse(0,10,103,31,0,0,TAU);g.fill();g.fillStyle='#507387';g.beginPath();g.ellipse(0,0,100,25,0,0,TAU);g.fill();g.fillStyle='#28465e';g.beginPath();g.ellipse(0,-3,91,19,0,0,TAU);g.fill();
 if(a>.02){for(let j=-3;j<=3;j++){g.strokeStyle=`rgba(150,224,255,${.62*a})`;g.lineWidth=3;g.beginPath();g.moveTo(0,-12);g.quadraticCurveTo(j*16,-130-Math.abs(j)*8,j*27,-5);g.stroke();for(let i=0;i<4;i++){const f=(i*.25+t*.66+j*.073+1)%1;const xx=j*27*f,yy=-12-4*(100+Math.abs(j)*8)*f*(1-f)+7*f;disc(g,xx,yy,3.3,'#c5efff')}}light(g,0,-10,COOL,a*.72,86)}
 g.restore();
 // Sign is physical pavilion label, not brand.
 text(g,'PRAÇA DAS LUZES',X,476,{font:F,size:27,align:'center',color:'#f7e1b8'})
}
function tram(g,v,t){
 const x=v.x,y=v.y,a=v.head;
 // Underbody shadow on rail plane; both wheels contact y=RAIL.
 g.fillStyle='rgba(1,5,14,.63)';g.beginPath();g.ellipse(x,RAIL+3,TRAMW*.51,19,0,0,TAU);g.fill();
 const l=x-TRAMW/2,top=y-135;
 rr(g,l-6,top+7,TRAMW+12,123,19,'#151e33');
 rr(g,l,top,TRAMW,128,17,'#ae5548');
 rr(g,l+3,top+4,TRAMW-6,51,14,'#ead8ac');rect(g,l+4,top+51,TRAMW-8,61,'#ba6652');
 rect(g,l+2,top+108,TRAMW-4,19,'#28344a');
 rect(g,l+15,top+65,TRAMW-30,4,'#e9b57e');
 // Front windows, side passengers as silhouettes with glow. No third-party characters.
 for(let i=0;i<5;i++){let xx=l+14+i*46;rr(g,xx,top+15,40,37,4,'#263f53');rr(g,xx+3,top+18,34,31,3,'#e6c796');disc(g,xx+18,top+28,7,'#5d565c');rr(g,xx+9,top+35,18,15,4,'#5d565c');rect(g,xx+5,top+19,3,28,'#fff0ca')}
 rr(g,l+246,top+19,19,72,4,'#314b60');rect(g,l+249,top+22,13,36,'#d6e3e8');
 // Door seam and routed roof contact; pantograph reaches overhead wire at y=685.
 line(g,[[l+106,top+53],[l+106,top+114]],'#703f41',3);
 rr(g,l+31,top-10,TRAMW-62,13,5,'#465161');
 const wY=685,roof=top-10;
 line(g,[[x-26,roof],[x+14,wY+7],[x-9,roof],[x+34,wY]],'#c6bbad',4);
 line(g,[[x+19,wY],[x+49,wY]],'#d6c6a7',3);
 for(const dx of [-87,87]){
  disc(g,x+dx,y,16,'#111b2b');disc(g,x+dx,y,10,'#65758a');disc(g,x+dx,y,4,'#2e4054');
  for(let j=0;j<4;j++){const q=v.angle+j*Math.PI/2;line(g,[[x+dx,y],[x+dx+Math.cos(q)*8,y+Math.sin(q)*8]],'#c1c3c6',2)}
 }
 disc(g,l+TRAMW-3,top+91,8,'#fff3c8');light(g,l+TRAMW+3,top+90,WARM,a*.8,56);
 disc(g,l+3,top+92,5,'#ff7768');light(g,l+3,top+92,'#ff7768',.5,20);
 // Headlight projects forward onto wet rail, not an unconnected glow.
 g.save();g.globalAlpha=a*.28;poly(g,[[l+TRAMW-5,top+92],[l+TRAMW+173,RAIL-13],[l+TRAMW+150,RAIL+7]],'#ffc883');g.restore();
 text(g,'07',x+111,top+12,{font:F,size:17,color:'#332d38',align:'center'})
}
function frame(g,k){
 const t=k.t,c=cam(t),v=vehicle(t);bgLayers(g,t,c);
 g.save();g.translate(360-c,0);
 // Scene is an actual instrumented continuous neighborhood with camera depth from far layers.
 rect(g,c-440,735,880,74,'#45536a');
 for(let i=Math.floor((c-450)/52);i<=Math.ceil((c+450)/52);i++)line(g,[[i*52,742],[i*52+15,808]],'#657189',2);
 for(const b of buildings)if(b.x+b.w>c-440&&b.x<c+440)facade(g,b,t);
 if(c+480>PLAZA-350)plaza(g,t);
 for(const p of lamps)if(p.x>c-420&&p.x<c+420)lamp(g,p,t);
 rect(g,c-450,808,900,226,'#26394f');rect(g,c-450,812,900,4,'#9aa0ab');
 // Wet rail and ties in contact, specular puddles reflect the real lamp positions.
 for(const p of lamps)if(p.x>c-540&&p.x<c+540){const a=seg(t,p.on,p.on+.44,'io3');if(a>0)for(let j=0;j<7;j++){g.globalAlpha=a*(.12-.012*j);rect(g,p.x+22+Math.sin(j)*14,833+j*21,44-j*3,6,WARM);g.globalAlpha=1}}
 for(let i=Math.floor((c-430)/34);i<=Math.ceil((c+430)/34);i++)rect(g,i*34,925,20,25,'#172638');
 rect(g,c-450,RAIL,900,5,'#a3b2bf');rect(g,c-450,RAIL+5,900,3,'#142338');rect(g,c-450,961,900,4,'#7e8da1');
 for(let i=Math.floor((c-450)/270);i<=Math.ceil((c+450)/270);i++){const x=i*270;rect(g,x,678,5,126,'#47576a');}
 line(g,[[c-450,685],[c+450,685]],'#8a94a5',3);
 tram(g,v,t);
 // Foreground curb and pavement stay below vehicle.
 rect(g,c-450,1034,900,9,'#8492a5');rect(g,c-450,1043,900,237,'#182737');
 for(let i=Math.floor((c-500)/84);i<=Math.ceil((c+500)/84);i++){line(g,[[i*84,1044],[i*84+35,1279]],'#25384c',2)}
 g.restore();
 // Caption area remains uncluttered and high-contrast.
 g.fillStyle=RS.vgrad(g,[[0,'rgba(6,12,24,0)'],[1,'rgba(6,12,24,.9)']],1020,1280);g.fillRect(0,1020,720,260)
}
RS.define({init,step:60,scenes:ids.map(()=>frame),transition:'cut',transDur:0,caption:{font:F,size:48,weight:600,y:1124,color:'#ffffff',hi:'#ffbe6b',stroke:'rgba(3,5,15,.6)',sw:8,maxw:620},sound:{}});
if(globalThis.NZ_CITY_TEST)globalThis.NZ_CITY_TEST={vehicle,cam,buildings,lamps,RAIL,TY,TRAMW,PLAZA};
