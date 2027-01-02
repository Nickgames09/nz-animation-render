// NZ original fiction: Lima the gardener helps a sleepy flower. Native cartoon-explainer generic outline/ellipse/sky/cloud/bubble.
const ids=['murcha','ideia','pegar','regar','acorda','sorriso'];if(RS.story.beats.map(b=>b.id).join('|')!==ids.join('|'))throw Error('brief');
const GROUND=865,SOIL={x:535,y:768},TAU=RS.TAU,SKIN='#e4ad77',SLEEVE='#ffe16b',DENIM='#3c86b4',HAIR='#875637',SHOE='#59483f';
const smooth=(t,a,b)=>seg(t,a,b,'io3');
function rotation(p,angle){const c=Math.cos(angle),s=Math.sin(angle);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c]}
function transform(p,c,a){const r=rotation(p,a);return[c[0]+r[0],c[1]+r[1]]}
function roundPath(x,y,w,h,r){const p=new Path2D();p.roundRect(x,y,w,h,r);return p}
function shape(g,p,c,w=LW){o(g,p,c,w)}
function ellipse(g,x,y,r,ry,c,w=LW){o(g,circ(x,y,r,ry),c,w)}
function poly(g,p,c,w=LW){o(g,RS.poly(p),c,w)}
function limb(g,a,b,c,w,col){g.save();g.lineCap=g.lineJoin='round';for(const [ww,cc] of [[w+9,INK],[w,col]]){g.lineWidth=ww;g.strokeStyle=cc;g.beginPath();g.moveTo(...a);g.quadraticCurveTo(...b,...c);g.stroke()}g.restore()}
function line(g,p,c,w){g.save();g.lineCap=g.lineJoin='round';g.strokeStyle=c;g.lineWidth=w;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.restore()}
function motion(t){
 const crouch=smooth(t,1.35,2.87)*(1-smooth(t,3.15,4.34)),reach=smooth(t,1.45,2.92),lift=smooth(t,3.15,4.55),tilt=smooth(t,4.62,5.10)*(1-smooth(t,6.52,7.18)),set=smooth(t,7.05,7.92),release=((u)=>u*u*(3-2*u))(clamp((t-7.95)/.67));
 const celebrate=smooth(t,7.85,8.35),yay=celebrate*Math.sin((t-7.85)*TAU*1.05)*8;
 const bx=200+22*crouch+4*Math.sin(t*2.1),by=661+61*crouch-yay;
 const can=[390-34*lift+34*set,790-135*lift+135*set],angle=-.22*(1-lift+set)+.27*tilt;
 const handle=transform([-60,-25],can,angle),spout=transform([105,-32],can,angle);
 const shoulder=[bx+68,by-20],free=[bx+88,by+54],pick=[lerp(free[0],handle[0],reach),lerp(free[1],handle[1],reach)];
 const wave=[bx+116+16*Math.sin(t*7),by-112+12*Math.sin(t*6)];const hand=[lerp(pick[0],wave[0],release),lerp(pick[1],wave[1],release)];
 const elbow=[lerp(shoulder[0],hand[0],.47)-12,lerp(shoulder[1],hand[1],.48)+25];
 const leftS=[bx-65,by-17],leftH=[bx-87-10*celebrate,by+55-118*celebrate+9*Math.sin(t*5)*celebrate],leftE=[bx-108,by+12-42*celebrate];
 const water=smooth(t,5.02,5.32)*(1-smooth(t,6.38,6.66)),growth=smooth(t,5.85,7.45),bloom=clamp(growth+.055*Math.sin((t-7.1)*5)*smooth(t,6.9,7.3));
 const flower=[lerp(583,535,bloom)+6*Math.sin(t*2.2),lerp(652,516,bloom)+4*Math.sin(t*3.1)];
 return{crouch,bx,by,can,angle,handle,spout,shoulder,hand,elbow,leftS,leftH,leftE,water,growth,bloom,flower,tilt,reach,lift,set,release,celebrate}
}
function backdrop(g,t){
 sky(g,'#83d8f3','#b9e8ed','#f9f0c9');ellipse(g,585,233,56,56,C.yellow,6);cloud(g,114+t*10,278,.82);cloud(g,382+t*5,217,.57);
 // Garden depth: hill, fence, foreground ground. No imported illustration.
 poly(g,[[-30,667],[126,566],[308,640],[486,547],[740,640],[740,930],[-30,930]],'#8fc995',6);
 for(let i=0;i<9;i++){const x=-16+i*94;shape(g,roundPath(x,622,58,180,14),'#dbb886',5);line(g,[[x+10,650],[x+10,770]],'#b18d66',4)}
 shape(g,roundPath(-25,691,770,22,7),'#c79a68',5);
 land(g,820);g.fillStyle='#a5d978';g.fillRect(0,917,720,363);
 for(const [x,y] of [[54,864],[675,876],[90,919],[621,942]])line(g,[[x-10,y],[x,y-17],[x+10,y]],'#4fae46',5);
}
function watering(g,c,a,t){
 g.save();g.translate(...c);g.rotate(a);
 // Large closed outline; left handle has a cutout and right spout is visibly connected.
 const hp=new Path2D();hp.moveTo(-52,-37);hp.bezierCurveTo(-120,-72,-123,45,-53,20);g.save();g.lineCap='round';g.strokeStyle=INK;g.lineWidth=22;g.stroke(hp);g.strokeStyle='#61aeb0';g.lineWidth=12;g.stroke(hp);g.restore();
 poly(g,[[39,-24],[105,-41],[118,-16],[50,15]],'#62adb1',7);ellipse(g,109,-29,13,20,'#88cfca',6);shape(g,roundPath(-57,-55,112,109,20),'#69babe',9);
 ellipse(g,0,-53,44,12,'#bde5d7',6);ellipse(g,0,-53,26,7,'#31878f',4);shape(g,roundPath(-34,-13,68,47,9),'#d9f1d9',4);text(g,'ÁGUA',0,17,{font:F,size:24,weight:800,align:'center',color:'#317779'});g.restore();
}
function flower(g,m,t){
 const [fx,fy]=m.flower,b=m.bloom;g.save();
 // Anchored stem and leaves; articulation rotates naturally from drooped to lifted.
 g.strokeStyle=INK;g.lineWidth=20;g.lineCap='round';g.beginPath();g.moveTo(SOIL.x,SOIL.y);g.bezierCurveTo(500,695,fx-45,fy+85,fx,fy);g.stroke();g.strokeStyle='#4b9d4d';g.lineWidth=12;g.stroke();
 for(const sign of [-1,1]){const x=SOIL.x+sign*18,y=lerp(720,658,b)+(sign>0?10:0),ang=sign*(.9-.48*b);g.save();g.translate(x,y);g.rotate(ang);const p=new Path2D();p.moveTo(0,0);p.quadraticCurveTo(-43,-42,0,-79);p.quadraticCurveTo(43,-40,0,0);shape(g,p,'#83c85c',6);g.restore()}
 const petalR=lerp(31,47,b),spread=lerp(47,66,b),tilt=lerp(.48,.02,b);
 g.save();g.translate(fx,fy);g.rotate(tilt);
 for(let i=0;i<8;i++){const a=i*TAU/8,dx=Math.cos(a)*spread,dy=Math.sin(a)*spread+lerp(13,0,b);g.save();g.rotate(a);ellipse(g,spread,lerp(12,0,b),petalR,petalR*.67,b>.2?'#ffd64f':'#e8bd72',7);g.restore()}
 ellipse(g,0,0,54,49,b>.2?'#ffc44c':'#dfb37d',8);
 const blink=(Math.abs(t-1.0)<.08||Math.abs(t-7.28)<.08)?.10:1;
 for(const s of [-1,1]){ellipse(g,s*17,-7,12,17*blink,'#fff',4);if(blink>.5)ellipse(g,s*17-3,-5,6,8,INK,2)}
 g.strokeStyle=INK;g.lineWidth=5;g.lineCap='round';g.beginPath();if(b>.65){g.moveTo(-20,15);g.quadraticCurveTo(0,38,20,15)}else{g.moveTo(-17,20);g.quadraticCurveTo(0,7,17,20)}g.stroke();g.restore();
 // Pot hides stem endpoint where it meets soil.
 ellipse(g,SOIL.x,SOIL.y,82,23,'#8e6750',7);poly(g,[[SOIL.x-78,SOIL.y],[SOIL.x+78,SOIL.y],[SOIL.x+57,852],[SOIL.x-57,852]],'#da8966',8);shape(g,roundPath(SOIL.x-84,SOIL.y-13,168,28,7),'#efab7b',7);ellipse(g,SOIL.x,SOIL.y-5,68,9,'#654738',3);g.restore();
}
function heroBody(g,m,t){
 const {bx,by,crouch,celebrate}=m,hx=bx-2+8*crouch,hy=by-156;
 // Feet remain planted; knee angles respond to the crouch.
 for(const side of [-1,1]){const hip=[bx+side*39,by+66],foot=[205+side*48,GROUND-22],knee=[lerp(hip[0],foot[0],.55)+side*(12+29*crouch),lerp(hip[1],foot[1],.51)];limb(g,hip,knee,foot,32,DENIM);ellipse(g,foot[0]+side*8,GROUND-14,39,16,SHOE,7)}
 shape(g,roundPath(bx-83,by-84,166,157,45),SLEEVE,8);
 shape(g,roundPath(bx-66,by-17,132,104,27),DENIM,8);
 for(const s of [-1,1]){shape(g,roundPath(bx+s*45-10,by-66,20,71,6),DENIM,5);ellipse(g,bx+s*45,by-7,8,8,C.yellow,4)}
 shape(g,roundPath(bx-27,by+22,54,32,8),'#68a3c5',5);
 // Back arm and palm. Front arm after watering can for grip.
 limb(g,m.leftS,m.leftE,m.leftH,25,SLEEVE);ellipse(g,...m.leftH,17,18,SKIN,6);
 g.save();g.translate(hx,hy);const sq=1-.06*crouch+.025*celebrate*Math.sin(t*5);g.scale(2-sq,sq);
 ellipse(g,-97,7,24,31,SKIN,7);ellipse(g,97,7,24,31,SKIN,7);ellipse(g,0,0,101,107,SKIN,9);
 // Hair and cap; intentional colored side shading.
 const hair=new Path2D();hair.moveTo(-93,-30);hair.quadraticCurveTo(-107,-91,-53,-105);hair.quadraticCurveTo(20,-142,79,-91);hair.quadraticCurveTo(105,-73,93,-20);hair.quadraticCurveTo(48,-49,27,-76);hair.quadraticCurveTo(-13,-28,-42,-57);hair.quadraticCurveTo(-78,-26,-93,-30);hair.closePath();shape(g,hair,HAIR,7);
 ellipse(g,0,-86,105,48,'#df654a',8);ellipse(g,38,-63,100,16,'#f17c54',7);
 const lookX=t<1.35?8:t<4.5?9:7,lookY=t<1.35?4:t<3.2?8:t<6.9?4:-1,bl=(Math.abs(t-1.13)<.065||Math.abs(t-4.05)<.07||Math.abs(t-7.15)<.07)?.12:1;
 for(const side of [-1,1]){ellipse(g,side*39,-2,29,34*bl,'#fff',6);if(bl>.2){ellipse(g,side*39+lookX,lookY,13,18,'#356786',4);ellipse(g,side*39+lookX+1,lookY+1,6,9,INK,2);ellipse(g,side*39+lookX-4,lookY-6,3.6,4.3,'#fff',1)}}
 g.strokeStyle=INK;g.lineWidth=7;g.lineCap='round';for(const side of [-1,1]){g.beginPath();g.moveTo(side*39-21,-48+(t<1.35?side*5:0));g.quadraticCurveTo(side*39,-56,side*39+20,-48);g.stroke()}
 ellipse(g,0,29,13,9,'#d29465',4);ellipse(g,-67,43,15,8,'#e29073',2);ellipse(g,67,43,15,8,'#e29073',2);
 g.beginPath();g.strokeStyle=INK;g.lineWidth=6;if(t<1.35){g.moveTo(-26,58);g.quadraticCurveTo(0,44,26,58);g.stroke()}else if(t<6.80){g.ellipse(0,55,12,14,0,0,TAU);g.fillStyle='#985247';g.fill();g.stroke()}else{g.moveTo(-31,47);g.quadraticCurveTo(0,88,31,47);g.closePath();g.fillStyle='#fff';g.fill();g.stroke()}g.restore();
}
function frame(g,k){
 const t=k.t,m=motion(t),cam=1+.055*smooth(t,2.2,5.1)-.055*smooth(t,7.4,9.6);backdrop(g,t);
 g.save();g.translate(360,640);g.scale(cam,cam);g.translate(-360,-640);
 g.save();g.globalAlpha=.22;ellipse(g,205,GROUND+3,93,16,'#355645',1);ellipse(g,SOIL.x,GROUND-4,84,12,'#355645',1);ellipse(g,m.can[0],GROUND-6,46,11,'#355645',1);g.restore();
 heroBody(g,m,t);
 // Water goes from the actual rotated spout into the pot. No disembodied drops.
 watering(g,m.can,m.angle,t);
 flower(g,m,t);
 if(m.water>.01){for(let i=0;i<8;i++){let u=(t*2.65+i/8)%1;let x=lerp(m.spout[0],SOIL.x-4,u)+16*Math.sin(Math.PI*u),y=lerp(m.spout[1],SOIL.y-9,.35*u+.65*u*u)-18*Math.sin(Math.PI*u);g.globalAlpha=m.water;ellipse(g,x,y,4.0,6.5,'#61cdf2',2.3);g.globalAlpha=1}}
 limb(g,m.shoulder,m.elbow,m.hand,26,SLEEVE);ellipse(g,...m.hand,19,18,SKIN,6);
 // Small contact details: two drops at soil as flower visibly reacts.
 if(m.water>.15){for(let i=0;i<3;i++){let f=(t*3+i/3)%1;g.globalAlpha=m.water*(1-f);ellipse(g,SOIL.x-23+i*19,SOIL.y-10-12*Math.sin(f*Math.PI),5,4,'#73dbf5',2);g.globalAlpha=1}}
 g.restore();
 if(t<2.1)bubble(g,{u:t},.26,'Ops...',500,355,535,542,45,2.1);
 if(t>7.4)bubble(g,{u:t},7.48,'Ufa!',558,344,541,466,46,10);
}
RS.cues=()=>[];RS.define({init(){},scenes:ids.map(()=>frame),transition:'cut',transDur:0,caption:{font:F,size:48,weight:800,y:1042,color:'#fff',hi:C.yellow,stroke:INK,sw:10,maxw:620},sound:{}});
if(globalThis.NZ_CARTOON_TEST)globalThis.NZ_CARTOON_TEST={motion,GROUND,SOIL};
