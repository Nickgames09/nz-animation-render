// NZ 2026-12-31 17h toon-pov original: vagalume pisca-pisca de Ano Novo.
const { scenes, split, core } = TOON;
const { paint, flat, ellipse, circle, rrect, rect, poly, capsule, line, glow, vgrad, text, RNG, lerp, span, rgba } = core;
split('quimica', 'oxigênio', 1, 'oxigenio');
split('cidade', 'apaga', 1, 'apaga');
split('voto', 'comenta', 1, 'votofinal');

function ell(c,x,y,rx,ry,fill,stroke,lw){c.save();c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw||2;c.stroke();}c.restore();}
function swarm(c,t,n,seed,bright=1){const R=RNG(seed,n);for(let i=0;i<n;i++){const x=R.r(-175,175)+Math.sin(t*0.6+i*2.3)*9,y=R.r(-210,120)+Math.cos(t*0.5+i*1.7)*8;const a=(0.25+0.75*Math.abs(Math.sin(t*1.7+i*2.9)))*bright;glow(c,x,y,R.r(4,9),'#ffe98a',0.55*a);ell(c,x,y,1.8,1.8,`rgba(255,244,170,${a})`);}}
function nightBg(c,t,city=0){vgrad(c,-320,-340,640,680,city?['#1a2340','#3a3a5e','#6e5a6a']:['#020b1c','#06233a','#0a3a34']);
 glow(c,105,-165,75,'#cfe8ff',0.5);paint(c,circle(105,-165,22),{fill:'#eef6ff',ink:0.2,shade:0.15,gloss:0.5});
 const R=RNG('stars',7);for(let i=0;i<45;i++)ell(c,R.r(-180,180),R.r(-230,-40),1.2,1.2,`rgba(255,255,255,${0.35+0.4*Math.abs(Math.sin(t+i))})`);
 for(let i=0;i<7;i++){const tx=-195+i*64;flat(c,rect(tx,-230,16,440),{fill:'rgba(4,26,30,0.9)'});paint(c,ellipse(tx+8,-195,44,30),{fill:'rgba(8,48,44,0.9)',ink:0.1,shade:0.3});}
 if(city){for(let i=0;i<6;i++){const bx=-170+i*62,bh=70+(i%3)*38;flat(c,rect(bx,40-bh,48,bh+120),{fill:'rgba(16,20,38,0.95)'});for(let w=0;w<8;w++)flat(c,rect(bx+7+(w%3)*14,52-bh+Math.floor(w/3)*24,8,11),{fill:'#ffd98a'});}glow(c,0,-30,190,'#ffca7a',0.35);}
 // névoa em camadas
 for(let i=0;i<5;i++)ell(c,-140+i*70+Math.sin(t*0.35+i*2)*16,66+i*16,95,13,`rgba(180,220,230,${0.10-i*0.012})`);
 swarm(c,t,34,'swarm',city?0.35:1);}
function grass(c,t){const R=RNG('grass',5);for(let i=0;i<70;i++){const x=-185+i*5.4+R.r(-3,3),h=R.r(34,86);line(c,[[x,215],[x+Math.sin(t*1.2+i)*4,215-h]],{color:i%3?'rgba(16,92,58,0.95)':'rgba(34,140,80,0.95)',width:3.2});}}
// vagalume hero: (x,y) centro, s meia-largura; glow 0..1
function firefly(c,x,y,s,t,gl=1,tilt=0){c.save();c.translate(x,y);c.rotate(tilt+Math.sin(t*2.2)*0.05);
 const flap=Math.sin(t*26)*0.5;
 for(const d of[-1,1]){c.save();c.rotate(d*(0.55+flap*0.35));ell(c,d*s*0.95,-s*0.55,s*0.95,s*0.34,'rgba(210,240,255,0.42)','rgba(230,250,255,0.75)',s*0.03);c.restore();}
 for(const d of[-1,1])for(let i=0;i<3;i++)line(c,[[d*s*0.4,-s*0.2+i*s*0.42],[d*s*1.05,-s*0.05+i*s*0.5]],{color:'#241a12',width:s*0.09});
 // abdômen-lanterna
 glow(c,0,s*0.85,s*2.5,'#ffe45e',0.75*gl);
 ell(c,0,s*0.62,s*0.72,s*0.95,'#3a2a1a','#160f08',s*0.05);
 ell(c,0,s*0.95,s*0.6,s*0.58,`rgba(255,${Math.round(200+40*gl)},80,${0.35+0.65*gl})`,'rgba(120,80,10,0.8)',s*0.04);
 ell(c,-s*0.2,s*0.78,s*0.18,s*0.3,'rgba(255,255,230,0.75)');
 // tórax + cabeça
 ell(c,0,-s*0.42,s*0.66,s*0.62,'#7a3a22','#2a140a',s*0.05);
 ell(c,-s*0.22,-s*0.62,s*0.24,s*0.16,'rgba(255,200,160,0.5)');
 ell(c,0,-s*1.18,s*0.5,s*0.44,'#241a12','#0d0906',s*0.05);
 for(const d of[-1,1]){paint(c,circle(d*s*0.24,-s*1.24,s*0.17),{fill:'#0a0a12',ink:0.4,gloss:0.8});flat(c,circle(d*s*0.18,-s*1.32,s*0.055),{fill:'#ffffff'});
  line(c,[[d*s*0.2,-s*1.55],[d*s*0.62,-s*2.05]],{color:'#241a12',width:s*0.07});paint(c,circle(d*s*0.64,-s*2.07,s*0.09),{fill:'#3a2a1a',ink:0.4});}
 c.save();c.strokeStyle='rgba(255,220,190,0.9)';c.lineWidth=s*0.05;c.beginPath();c.arc(0,-s*1.02,s*0.2,0.4,Math.PI-0.4);c.stroke();c.restore();
 c.restore();}
const pulse=(t,f=2.6)=>0.25+0.75*Math.pow(Math.abs(Math.sin(t*f)),3);

scenes.pisca=(S)=>{S.look('night');S.draw((c,t)=>nightBg(c,t),{depth:0.55,blur:3});
 S.draw((c,t)=>{grass(c,t);firefly(c,Math.sin(t*1.4)*16,-28+Math.cos(t*1.9)*10,42,t,pulse(t,3.2),Math.sin(t*1.4)*0.12);});
 S.subject([-70,-130,70,60],{name:'vagalume piscando'});S.callout('PISCA-PISCA VIVO!',{at:'pisca-pisca',y:0.12,size:0.075});S.captions({y:0.75});
 S.cam.move({from:{x:0,y:-10,h:205},to:{x:0,y:-18,h:182}});};
scenes.quimica=(S)=>{S.look('night');S.draw((c,t)=>nightBg(c,t),{depth:0.55,blur:4});
 S.draw((c,t)=>{grass(c,t);firefly(c,-38,-6,46,t,0.35+0.6*span(t,0.3,2.2));
  for(let i=0;i<10;i++){const a=t*1.6+i*0.63;ell(c,58+Math.cos(a)*30,-58+Math.sin(a)*34,5,5,'rgba(140,230,255,0.9)');}});
 S.subject([-110,-130,110,70],{name:'quimica'});S.callout('LUCIFERINA + OXIGÊNIO',{at:'luciferina',y:0.12,size:0.062});S.captions({y:0.75});
 S.cam.move({from:{x:0,y:-8,h:198},to:{x:4,y:-14,h:178}});};
scenes.oxigenio=(S)=>{S.look('night');S.draw((c,t)=>nightBg(c,t),{depth:0.55,blur:4});
 S.draw((c,t)=>{grass(c,t);const k=span(t,0,1.6);firefly(c,0,-10,52,t,0.3+0.7*k);
  for(let i=0;i<14;i++){const ph=(t*0.55+i/14)%1;ell(c,lerp(120,-6,ph),lerp(-110,28,ph)+Math.sin(ph*9+i)*10,4.5,4.5,`rgba(140,230,255,${1-ph*0.6})`);}});
 S.subject([-80,-140,80,80],{name:'oxigenio acende'});S.captions({y:0.75});
 S.cam.move({from:{x:0,y:-10,h:190},to:{x:0,y:-16,h:170}});};
scenes.fria=(S)=>{S.look('night');S.draw((c,t)=>nightBg(c,t),{depth:0.55,blur:3});
 S.draw((c,t)=>{grass(c,t);firefly(c,-42,-18,44,t,pulse(t,2.2));
  // termômetro frio ao lado
  flat(c,rrect(62,-108,20,150,10),{fill:'rgba(220,245,255,0.92)'});
  flat(c,rrect(67,-34,10,68,5),{fill:'#4ab8e8'});paint(c,circle(72,48,17),{fill:'#4ab8e8',ink:0.3,gloss:0.6});
  line(c,[[42,-96],[102,58]],{color:'rgba(255,90,90,0.95)',width:7});});
 S.subject([-115,-140,115,80],{name:'luz fria'});S.callout('LUZ FRIA!',{at:'fria',y:0.12,size:0.085});S.captions({y:0.75});
 S.cam.move({from:{x:0,y:-12,h:200},to:{x:2,y:-18,h:182}});};
scenes.codigo=(S)=>{S.look('night');S.draw((c,t)=>nightBg(c,t),{depth:0.55,blur:3});
 S.draw((c,t)=>{grass(c,t);
  // trilha de código: pontos luminosos em padrões diferentes
  const pats=[[-120,-90,3],[-40,-130,5],[45,-95,2],[120,-135,4]];
  for(const[px,py,n]of pats)for(let i=0;i<n;i++){const on=Math.sin(t*3.4-i*1.5+px)>0;glow(c,px+i*17,py+Math.sin(i*1.2)*8,10,'#ffe98a',on?0.8:0.12);ell(c,px+i*17,py+Math.sin(i*1.2)*8,3.4,3.4,on?'#fff3b0':'rgba(255,243,176,0.35)');}
  firefly(c,Math.sin(t*1.1)*52,6+Math.cos(t*1.7)*12,34,t,pulse(t,3.4),Math.sin(t*1.1)*0.2);});
 S.subject([-150,-160,150,70],{name:'codigo especies'});S.callout('CÓDIGO SECRETO',{at:'código',y:0.12,size:0.07});S.captions({y:0.75});
 S.cam.move({from:{x:-6,y:-16,h:212},to:{x:6,y:-20,h:192}});};
scenes.seissete=(S)=>{S.look('night');S.draw((c,t)=>nightBg(c,t),{depth:0.55,blur:3});
 S.draw((c,t)=>{grass(c,t);firefly(c,0,-24,48,t,pulse(t,4.2));
  const n=Math.min(7,1+Math.floor(t*2.4));
  for(let i=0;i<n;i++){glow(c,-72+i*24,58,11,'#ffe98a',0.85);ell(c,-72+i*24,58,4.5,4.5,'#fff3b0');}});
 S.subject([-90,-145,90,85],{name:'conta seis sete'});S.callout('6... 7...',{at:'Seis',y:0.12,size:0.1});S.captions({y:0.75});
 S.cam.move({from:{x:0,y:-14,h:196},to:{x:0,y:-20,h:176}});};
scenes.femea=(S)=>{S.look('night');S.draw((c,t)=>nightBg(c,t),{depth:0.55,blur:3});
 S.draw((c,t)=>{firefly(c,-58,-96+Math.sin(t*2)*8,30,t,pulse(t,3),0.15);
  // fêmea pousada na folha com sombra de contato
  ell(c,52,74,58,10,'rgba(2,20,16,0.55)');
  c.save();c.beginPath();c.moveTo(-6,72);c.bezierCurveTo(28,34,86,34,116,66);c.bezierCurveTo(84,92,24,94,-6,72);c.closePath();c.fillStyle='#14532e';c.fill();c.strokeStyle='rgba(60,200,120,0.6)';c.lineWidth=2.5;c.stroke();c.restore();
  firefly(c,54,18,34,t,pulse(t-0.55,3),-0.08);grass(c,t);});
 S.subject([-120,-160,130,95],{name:'femea responde'});S.callout('ELA RESPONDEU!',{at:'responde',y:0.12,size:0.07});S.captions({y:0.75});
 S.cam.move({from:{x:0,y:-16,h:208},to:{x:4,y:-12,h:188}});};
scenes.cidade=(S)=>{S.look('night');S.draw((c,t)=>nightBg(c,t,1),{depth:0.55,blur:2});
 S.draw((c,t)=>{grass(c,t);firefly(c,0,-16,44,t,0.55+0.4*Math.sin(t*7));});
 S.subject([-75,-135,75,65],{name:'cidade'});S.callout('LUZ DA CIDADE',{at:'cidade',y:0.12,size:0.07});S.captions({y:0.75});
 S.cam.move({from:{x:0,y:-12,h:202},to:{x:0,y:-18,h:184}});};
scenes.apaga=(S)=>{S.look('night');S.draw((c,t)=>nightBg(c,t,1),{depth:0.55,blur:2});
 S.draw((c,t)=>{grass(c,t);const k=span(t,0.2,2.0);firefly(c,Math.sin(t)*10,-8,42,t,(1-k)*0.8+0.06);glow(c,0,-70,150,'#ffca7a',0.25+k*0.4);});
 S.subject([-75,-130,75,65],{name:'apaga conversa'});S.captions({y:0.75});
 S.cam.move({from:{x:0,y:-10,h:196},to:{x:0,y:-14,h:180}});};
scenes.voto=(S)=>{S.look('night');S.draw((c,t)=>nightBg(c,t),{depth:0.55,blur:3});
 S.draw((c,t)=>{grass(c,t);firefly(c,0,-26,50,t,pulse(t,4.6));
  const n=Math.max(1,3-Math.floor(t*1.5));
  for(let i=0;i<n;i++){glow(c,-34+i*34,62,13,'#ffe98a',0.9);ell(c,-34+i*34,62,5.5,5.5,'#fff3b0');}});
 S.subject([-90,-150,90,90],{name:'contagem'});S.callout('3... 2... 1...',{at:'Três',y:0.12,size:0.09});S.captions({y:0.75});
 S.cam.move({from:{x:0,y:-16,h:198},to:{x:0,y:-22,h:178}});};
scenes.votofinal=(S)=>{S.look('night');S.draw((c,t)=>nightBg(c,t),{depth:0.55,blur:3});
 S.draw((c,t)=>{grass(c,t);firefly(c,-46,-20,40,t,pulse(t,3));firefly(c,52,22,32,t,pulse(t-0.5,3),-0.1);});
 S.subject([-120,-140,120,85],{name:'voto'});S.callout('PISCA x APAGA',{at:'PISCA',y:0.12,size:0.08});S.captions({y:0.75});
 S.cam.move({from:{x:0,y:-14,h:204},to:{x:0,y:-20,h:186}});};
