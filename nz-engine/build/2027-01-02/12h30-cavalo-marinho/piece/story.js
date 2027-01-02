// NZ 2027-01-02 12h30 toon-pov original: cavalo-marinho macho gravido.
// Motor ORIGINAL haiderfarooq3/toon-pov (MIT) via GitHub Actions; cena NZ
// propria (fundo do mar, paleta verde-azulada/dourada). Sem barra no topo;
// texto extra so callouts curtos + contador do tema + checklist final.
const { scenes, split, core } = TOON;
const { paint, flat, ellipse, circle, rrect, rect, poly, capsule, line, glow, vgrad, text, RNG, lerp, span, rgba } = core;
split('nasce', 'contrai', 1, 'nascimento');
split('pai', 'comenta', 1, 'checklist');

function ell(c,x,y,rx,ry,fill,stroke,lw){c.save();c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw||2;c.stroke();}c.restore();}
function txt(c,s,x,y,size,fill){text(c,s,x,y,{size:size,color:fill||'#ffffff',weight:900});}

// ---------- fundo do mar em camadas ----------
function seaFar(c,t,v){ // camada distante (depth/blur no S.draw)
  const pals=[['#04283d','#07506b','#0a7d8c'],['#06304a','#0a5f74','#12a08e'],['#2a1a4a','#5b2a6e','#a04a7d'],['#04283d','#074a66','#0d8a7a']];
  const p=pals[v%pals.length];
  vgrad(c,-340,-360,680,720,p);
  // raios de luz da superficie, balancando
  for(let i=0;i<5;i++){const rx=-190+i*92+Math.sin(t*0.5+i*1.7)*14;
    c.save();c.globalAlpha=0.10+0.04*Math.sin(t*0.8+i*2.1);c.fillStyle='#bff3ff';
    c.beginPath();c.moveTo(rx,-360);c.lineTo(rx+34,-360);c.lineTo(rx+86,240);c.lineTo(rx+6,240);c.closePath();c.fill();c.restore();}
  glow(c,90,-190,120,'#9fe8ff',0.35);
  // silhuetas distantes de rocha/coral
  const R=RNG('far'+v,11);
  for(let i=0;i<6;i++){const bx=-220+i*86+R.r(-14,14),bh=R.r(70,150);
    ell(c,bx,235-bh*0.32,58,bh*0.55,'rgba(4,42,58,0.75)');
    ell(c,bx+30,235-bh*0.5,34,bh*0.4,'rgba(4,42,58,0.6)');}
  // cardume distante
  for(let i=0;i<9;i++){const fx=((R.r(-260,260)+t*16+i*37)%520)-260,fy=-150+((i*53)%120)+Math.sin(t*2+i)*4;
    ell(c,fx,fy,9,3.4,'rgba(160,225,240,0.4)');c.save();c.beginPath();c.moveTo(fx-8,fy);c.lineTo(fx-16,fy-5);c.lineTo(fx-16,fy+5);c.closePath();c.fillStyle='rgba(160,225,240,0.4)';c.fill();c.restore();}
}
function grass(c,t,seed,n,y0,col){const R=RNG(seed,5);
  for(let i=0;i<n;i++){const x=-56+i*(112/Math.max(1,n-1))+R.r(-3,3),h=R.r(20,52);
    const sway=Math.sin(t*1.15+i*1.31)*7;
    line(c,[[x,y0],[x+sway*0.4,y0-h*0.55],[x+sway,y0-h]],{color:col||(i%3?'rgba(14,110,84,0.95)':'rgba(28,160,110,0.95)'),width:4.4});}}
function coral(c,x,y,s,col,t,ph){c.save();c.translate(x,y);c.rotate(Math.sin(t*0.9+ph)*0.03);
  const branch=(bx,by,ang,len,w,d)=>{if(d===0||len<7){paint(c,circle(bx,by,w*0.85),{fill:col,ink:0.25,gloss:0.5});return;}
    const ex=bx+Math.sin(ang)*len,ey=by-Math.cos(ang)*len;
    line(c,[[bx,by],[ex,ey]],{color:col,width:w});
    branch(ex,ey,ang-0.42,len*0.72,w*0.72,d-1);branch(ex,ey,ang+0.38,len*0.76,w*0.72,d-1);};
  branch(0,0,0,44*s,11*s,3);c.restore();}
function bubbles(c,t,n,seed){const R=RNG(seed,9);
  for(let i=0;i<n;i++){const bx=R.r(-54,54),sp=R.r(14,30),ph=R.r(0,430);
    const by=225-((ph+t*sp)%450),r=R.r(2,6.5);
    ell(c,bx+Math.sin(t*1.6+i*2.2)*4,by,r,r,'rgba(190,240,255,0.16)','rgba(220,250,255,0.55)',1.2);
    ell(c,bx-r*0.3,by-r*0.3,r*0.28,r*0.28,'rgba(255,255,255,0.75)');}}
function plankton(c,t,n,seed){const R=RNG(seed,3);
  for(let i=0;i<n;i++){const x=R.r(-54,54)+Math.sin(t*0.7+i*2.7)*5,y=R.r(-108,74)+Math.cos(t*0.55+i*1.9)*7;
    ell(c,x,y,1.5,1.5,`rgba(210,250,240,${0.25+0.4*Math.abs(Math.sin(t*1.3+i))})`);}}
function sand(c,t){ell(c,0,262,320,74,'#0d5a63');ell(c,-90,246,190,44,'rgba(46,150,140,0.55)');
  const R=RNG('sand',4);for(let i=0;i<26;i++)ell(c,R.r(-200,200),R.r(196,232),R.r(2,5),R.r(1.2,2.4),'rgba(255,240,200,0.35)');}

// ---------- cavalo-marinho articulado ----------
// (x,y)=centro do tronco, s=escala (1 ~ 200 unid. de altura), dir=+1 olha p/ direita
// pouch 0..1 = bolsa do macho (0 = femea/sem bolsa), contract 0..1 contracao
function seahorse(c,x,y,s,t,o={}){const dir=o.dir||1,pouch=o.pouch??0.85,con=o.contract||0;
  const body=o.body||'#f2a93b',belly=o.belly||'#ffd98a',dark=o.dark||'#7a4a12',fin=o.fin||'rgba(255,220,150,0.55)';
  c.save();c.translate(x,y);c.scale(dir*s,s);
  c.rotate((o.tilt||0)+Math.sin(t*1.7+(o.ph||0))*0.045);
  const bob=Math.sin(t*2.1+(o.ph||0))*3;c.translate(0,bob);
  // cauda enrolada (espiral assentada, segue o tronco)
  c.save();c.lineCap='round';
  const tailPts=[];for(let i=0;i<=22;i++){const a=i/22,ang=a*Math.PI*2.65+0.5,r=30*(1-a*0.72);
    tailPts.push([-4+Math.cos(ang)*r*0.9,86+Math.sin(ang)*r*0.82-a*6]);}
  c.strokeStyle=dark;c.lineWidth=15;c.beginPath();tailPts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();
  c.strokeStyle=body;c.lineWidth=11;c.beginPath();tailPts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();
  c.restore();
  // nadadeira dorsal (leque batendo, atras do tronco)
  const flap=Math.sin(t*17+(o.ph||0))*0.5;
  c.save();c.translate(-27,-8);c.rotate(-0.5+flap*0.4);
  for(let i=0;i<6;i++){const a=-0.95+i*0.34;c.save();c.rotate(a);
    ell(c,-17,0,19,6.5,fin,'rgba(255,240,200,0.8)',1.4);c.restore();}
  c.restore();
  // tronco em S (barriga p/ frente)
  c.save();c.beginPath();
  c.moveTo(-16,-58);c.bezierCurveTo(14,-62,26,-34,22,-4);
  c.bezierCurveTo(19,26,12,52,-4,66);c.bezierCurveTo(-20,56,-28,26,-27,-6);
  c.bezierCurveTo(-26,-34,-24,-52,-16,-58);c.closePath();
  c.fillStyle=body;c.fill();c.strokeStyle=dark;c.lineWidth=3.4;c.stroke();c.clip();
  ell(c,14,4,20,52,belly); // barriga clara
  for(let i=0;i<6;i++){const ry=-44+i*19;c.save();c.strokeStyle='rgba(122,74,18,0.5)';c.lineWidth=3;
    c.beginPath();c.moveTo(-30,ry);c.quadraticCurveTo(0,ry+7,30,ry);c.stroke();c.restore();}
  ell(c,-13,-30,9,30,'rgba(255,255,255,0.28)'); // brilho lateral
  c.restore();
  // espinhos das costas
  for(let i=0;i<5;i++){const sy=-46+i*24,sx=-25+Math.sin(i*1.2)*2;
    c.save();c.beginPath();c.moveTo(sx,sy-7);c.lineTo(sx-13,sy+1);c.lineTo(sx,sy+8);c.closePath();
    c.fillStyle=dark;c.fill();c.restore();}
  // bolsa incubadora do macho (inchada, pulsa/contrai)
  if(pouch>0.03){const pr=(17+15*pouch)*(1-con*0.22)+Math.sin(t*3.1)*1.1;
    glow(c,20,40,pr*1.9,'#ffd98a',0.35+0.3*pouch);
    ell(c,20,40,pr*0.92,pr*1.08,belly,dark,3.2);
    ell(c,13,28,pr*0.34,pr*0.42,'rgba(255,255,255,0.55)');
    // filhotinhos visiveis dentro da bolsa translucida
    if(o.inside)for(let i=0;i<5;i++){const ix=20+Math.cos(i*2.4+t*0.9)*pr*0.42,iy=40+Math.sin(i*2.1+t*1.1)*pr*0.5;
      ell(c,ix,iy,3.6,5,'rgba(180,105,30,0.75)');ell(c,ix+2.6,iy-4.6,2.4,2.4,'rgba(180,105,30,0.75)');}
    // abertura da bolsa
    ell(c,20+pr*0.55,40-pr*0.72,4.6,3.2,dark);}
  // pescoco + cabeca de cavalo
  c.save();c.beginPath();c.moveTo(-14,-52);c.bezierCurveTo(-16,-78,-6,-92,8,-94);
  c.bezierCurveTo(22,-95,28,-84,24,-72);c.bezierCurveTo(20,-60,8,-54,-2,-52);
  c.bezierCurveTo(-8,-51,-13,-50,-14,-52);c.closePath();
  c.fillStyle=body;c.fill();c.strokeStyle=dark;c.lineWidth=3.4;c.stroke();c.restore();
  // coroa (coronet) + espinhos da cabeca
  for(let i=0;i<4;i++){const cx=-8+i*7;c.save();c.beginPath();
    c.moveTo(cx-4,-92);c.lineTo(cx+1,-106-Math.sin(i*1.1)*4);c.lineTo(cx+6,-91);c.closePath();
    c.fillStyle=dark;c.fill();c.restore();}
  // focinho tubular
  c.save();c.translate(22,-76);c.rotate(0.1+Math.sin(t*2.3+(o.ph||0))*0.04);
  c.beginPath();c.roundRect(-2,-6.5,40,13,6.5);c.fillStyle=body;c.fill();
  c.strokeStyle=dark;c.lineWidth=2.6;c.stroke();
  ell(c,38,0,5.5,6.5,belly,dark,2.6);ell(c,40,0,2.2,2.8,dark);c.restore();
  // nadadeira peitoral atras da bochecha (batendo)
  c.save();c.translate(-13,-70);c.rotate(0.5+Math.sin(t*19+(o.ph||0))*0.45);
  for(let i=0;i<4;i++){c.save();c.rotate(-0.5+i*0.33);ell(c,-13,0,14,5,fin,'rgba(255,240,200,0.8)',1.2);c.restore();}
  c.restore();
  // olho grande com brilho + bochecha
  ell(c,10,-84,8.6,9.6,'#ffffff',dark,2.6);
  ell(c,12.5,-84,4.6,5.4,'#17242e');ell(c,14.2,-86.6,1.7,1.7,'#ffffff');
  ell(c,2,-66,7,4.6,'rgba(255,140,110,0.5)');
  c.restore();}
// filhotinho saindo da bolsa / nadando (mini cavalo-marinho)
function baby(c,x,y,s,t,dir,ph){seahorse(c,x,y,s,t,{dir:dir||1,pouch:0,ph:ph||0,
  body:'#ffcf6e',belly:'#ffe9b0',dark:'#8a5a16',fin:'rgba(255,235,180,0.6)'});}
function counter(c,n,label){const s=label+' '+Math.round(n).toLocaleString('pt-BR');
  c.save();c.beginPath();c.roundRect(-42,54,84,20,10);
  c.fillStyle='rgba(3,40,52,0.85)';c.fill();
  c.strokeStyle='rgba(255,233,138,0.9)';c.lineWidth=1.6;c.stroke();c.restore();
  txt(c,s,0,64.5,9,'#ffe98a');}
function numBadge(c,n){paint(c,circle(-38,-76,13),{fill:'#ffd23e',ink:0.35,gloss:0.6});
  txt(c,String(n),-38,-75.5,16,'#123a44');}
function midLayer(c,t,v){ell(c,0,98,95,26,'#0d5a63');
  ell(c,-30,90,60,16,'rgba(46,150,140,0.55)');
  coral(c,-47,86,0.5,v===2?'#ff7d9c':'#ff8a5c',t,0);
  coral(c,49,88,0.44,'#c77dff',t,2.2);
  coral(c,34,92,0.3,'#ffb35c',t,4.1);
  grass(c,t,'grass'+v,18,90);
  bubbles(c,t,16,'bub'+v);plankton(c,t,26,'plk'+v);}

// ---------- cenas ----------
scenes.gancho=(S)=>{S.look('morning');S.draw((c,t)=>seaFar(c,t,0),{depth:0.55,blur:3});
  S.draw((c,t)=>{midLayer(c,t,0);
    seahorse(c,-26,-16,1.06,t,{pouch:1,contract:Math.max(0,Math.sin(t*4.6))*0.7,inside:true});
    // filhotes ja saindo da bolsa no frame 1, nadando p/ fora
    for(let i=0;i<14;i++){const ph=((t*0.42+i/14)%1);
      baby(c,lerp(4,50,ph),lerp(26,-72,ph)+Math.sin(ph*11+i*2.4)*10,0.15+ph*0.04,t,1,i*1.7);}
    counter(c,span(t,0,2.7)*1000,'FILHOTES');});
  S.subject([-125,-150,150,120],{name:'pai soltando filhotes'});
  S.callout('ATÉ 1.000 FILHOTES!',{at:'Até',y:0.11,size:0.072});S.captions({y:0.79});
  S.cam.move({from:{x:4,y:-16,h:208},to:{x:-2,y:-22,h:186}});};
scenes.macho=(S)=>{S.look('morning');S.draw((c,t)=>seaFar(c,t,1),{depth:0.55,blur:3});
  S.draw((c,t)=>{midLayer(c,t,1);
    // casal dancando frente a frente; macho de bolsa cheia em destaque
    seahorse(c,-32,-24,0.58,t,{dir:1,pouch:1,inside:true});
    seahorse(c,34,-28,0.52,t,{dir:-1,pouch:0,ph:2.1,body:'#c77dff',belly:'#e6ccff',dark:'#5b2a7d',fin:'rgba(220,190,255,0.55)'});
    for(let i=0;i<6;i++)glow(c,Math.sin(t*2+i*2.2)*20,-84+Math.cos(t*1.7+i)*8,7,'#ffe98a',0.7);});
  S.subject([-140,-150,150,115],{name:'casal dancando'});
  S.callout('O PAI FICA GRÁVIDO',{at:'grávido',y:0.11,size:0.07});S.captions({y:0.79});
  S.cam.move({from:{x:0,y:-14,h:212},to:{x:2,y:-20,h:192}});};
scenes.um=(S)=>{S.look('golden');S.draw((c,t)=>seaFar(c,t,2),{depth:0.55,blur:3});
  S.draw((c,t)=>{midLayer(c,t,2);
    seahorse(c,-28,-20,0.62,t,{dir:1,pouch:0.55+span(t,0.4,2.6)*0.45});
    seahorse(c,34,-30,0.54,t,{dir:-1,pouch:0,ph:1.4,body:'#ff8fab',belly:'#ffd3e0',dark:'#7d2a4a',fin:'rgba(255,205,225,0.55)'});
    // ovinhos dourados passando da femea p/ a bolsa do macho
    for(let i=0;i<9;i++){const ph=((t*0.5+i/9)%1);
      ell(c,lerp(20,-14,ph),lerp(-8,8,ph)+Math.sin(ph*Math.PI)*-20,3.4,3.4,'#ffe98a','rgba(160,110,20,0.9)',1.2);}
    numBadge(c,1);});
  S.subject([-145,-155,150,120],{name:'ovos na bolsa'});
  S.callout('1. OVOS NA BOLSA',{at:'bolsa',y:0.10,size:0.066});S.captions({y:0.79});
  S.cam.move({from:{x:2,y:-12,h:210},to:{x:-2,y:-18,h:190}});};
scenes.dois=(S)=>{S.look('morning');S.draw((c,t)=>seaFar(c,t,3),{depth:0.55,blur:3});
  S.draw((c,t)=>{midLayer(c,t,3);
    seahorse(c,Math.sin(t*0.9)*8,-14,1.04,t,{pouch:1,inside:true});
    // 4 marcas de semana acendendo (2 a 4 semanas)
    const on=1+Math.floor(span(t,0.3,2.9)*3.99);
    for(let i=0;i<4;i++){const mx=-36+i*24;
      paint(c,circle(mx,64,10),{fill:i<on?'#ffd23e':'rgba(190,230,240,0.35)',ink:0.3,gloss:0.6});
      txt(c,String(i+1),mx,64.5,11,i<on?'#123a44':'rgba(255,255,255,0.75)');}
    numBadge(c,2);});
  S.subject([-125,-155,125,130],{name:'semanas cuidando'});
  S.callout('2. CUIDA POR SEMANAS',{at:'semanas',y:0.10,size:0.06});S.captions({y:0.79});
  S.cam.move({from:{x:-4,y:-16,h:206},to:{x:4,y:-20,h:188}});};
scenes.tres=(S)=>{S.look('night');S.draw((c,t)=>seaFar(c,t,0),{depth:0.55,blur:4});
  S.draw((c,t)=>{midLayer(c,t,0);
    // close: macho maior, bolsa translucida com filhotinhos dentro
    seahorse(c,-34,-6,1.22,t,{pouch:1,inside:true});
    // bolhas de oxigenio entrando na bolsa
    for(let i=0;i<12;i++){const ph=((t*0.55+i/12)%1);
      ell(c,lerp(52,6,ph),lerp(-84,44,ph)+Math.sin(ph*8+i)*12,5-ph*2,5-ph*2,
        'rgba(170,240,255,0.35)','rgba(230,255,255,0.9)',1.6);}
    glow(c,4,46,64,'#9fe8ff',0.4);
    numBadge(c,3);});
  S.subject([-150,-165,140,125],{name:'oxigenio na bolsa'});
  S.callout('3. OXIGÊNIO NA BOLSA',{at:'oxigênio',y:0.11,size:0.066});S.captions({y:0.79});
  S.cam.move({from:{x:0,y:-12,h:200},to:{x:-4,y:-18,h:180}});};
scenes.nasce=(S)=>{S.look('golden');S.draw((c,t)=>seaFar(c,t,1),{depth:0.55,blur:3});
  S.draw((c,t)=>{midLayer(c,t,1);
    const con=Math.max(0,Math.sin(t*7.5))*span(t,0,1.4);
    seahorse(c,-18,-12,1.1,t,{pouch:1,contract:con,inside:true,tilt:Math.sin(t*7.5)*0.05});
    for(let i=0;i<5;i++)glow(c,26+Math.sin(t*6+i*2.5)*30,40+Math.cos(t*5+i)*24,12,'#ffe98a',0.65);});
  S.subject([-130,-155,120,120],{name:'bolsa contraindo'});
  S.callout('A BARRIGA CONTRAI...',{at:'barriga',y:0.11,size:0.066});S.captions({y:0.79});
  S.cam.move({from:{x:0,y:-14,h:204},to:{x:0,y:-18,h:184}});};
scenes.nascimento=(S)=>{S.look('morning');S.draw((c,t)=>seaFar(c,t,0),{depth:0.55,blur:3});
  S.draw((c,t)=>{midLayer(c,t,0);
    seahorse(c,-72,-6,1.02,t,{pouch:1-span(t,0,2.2)*0.55,contract:Math.max(0,Math.sin(t*5.2))*0.6});
    // explosao de filhotinhos prontinhos nadando
    for(let i=0;i<22;i++){const ph=((t*0.5+i/22)%1),ang=-1.25+(i%7)*0.36;
      baby(c,lerp(-30,-30+Math.cos(ang)*82,ph),lerp(30,30+Math.sin(ang)*104,ph)+Math.sin(ph*9+i*2.1)*8,
        0.14+ph*0.05,t,Math.cos(ang)>=0?1:-1,i*1.3);}
    counter(c,span(t,0,2.4)*1000,'FILHOTES');});
  S.subject([-160,-160,165,125],{name:'nascimento em massa'});
  S.callout('NASCEM PRONTINHOS!',{at:'prontinhos',y:0.11,size:0.07});S.captions({y:0.79});
  S.cam.move({from:{x:0,y:-16,h:214},to:{x:2,y:-20,h:194}});};
scenes.sobrevive=(S)=>{S.look('night');S.draw((c,t)=>seaFar(c,t,0),{depth:0.55,blur:4});
  S.draw((c,t)=>{ell(c,0,98,95,26,'#0a4a55');grass(c,t,'grassS',16,90,'rgba(10,80,80,0.9)');
    bubbles(c,t,10,'bubS');plankton(c,t,20,'plkS');
    // enxame se dispersando; poucos destacados com anel dourado
    const R=RNG('swarm',21);
    for(let i=0;i<26;i++){const bx=R.r(-50,50)+Math.sin(t*0.8+i*2.3)*7,by=R.r(-96,34)+Math.cos(t*0.7+i*1.8)*7;
      baby(c,bx,by,0.15,t,i%2?1:-1,i*1.9);}
    for(let i=0;i<3;i++){const hx=-34+i*34+Math.sin(t*1.2+i*2.4)*5,hy=-30+Math.cos(t+i*2)*8;
      glow(c,hx,hy,30,'#ffd23e',0.55);
      c.save();c.strokeStyle='rgba(255,210,62,0.95)';c.lineWidth=2.6;
      c.beginPath();c.ellipse(hx,hy,15,24,0,0,7);c.stroke();c.restore();
      baby(c,hx,hy,0.22,t,1,i*2.6);}
    seahorse(c,0,52,0.42,t,{pouch:0.35});});
  S.subject([-170,-190,170,165],{name:'poucos sobrevivem'});
  S.callout('SÓ 0,5% CHEGA A ADULTO',{at:'meio',y:0.11,size:0.06});S.captions({y:0.79});
  S.cam.move({from:{x:0,y:-20,h:222},to:{x:0,y:-24,h:202}});};
scenes.pai=(S)=>{S.look('morning');S.draw((c,t)=>seaFar(c,t,1),{depth:0.55,blur:3});
  S.draw((c,t)=>{midLayer(c,t,1);
    seahorse(c,-16,-18,1.12,t,{pouch:0.8,inside:true});
    for(let i=0;i<7;i++){const a=t*0.85+i*0.9;
      baby(c,-8+Math.cos(a)*44,-26+Math.sin(a)*52,0.16,t,Math.cos(a)>0?-1:1,i*1.6);}
    glow(c,-16,-40,130,'#ffe98a',0.32);});
  S.subject([-150,-165,150,120],{name:'pai orgulhoso'});
  S.callout('PAI GRÁVIDO DE VERDADE',{at:'verdade',y:0.11,size:0.066});S.captions({y:0.79});
  S.cam.move({from:{x:0,y:-16,h:208},to:{x:0,y:-22,h:188}});};
scenes.checklist=(S)=>{S.look('morning');S.draw((c,t)=>seaFar(c,t,0),{depth:0.55,blur:3});
  S.draw((c,t)=>{midLayer(c,t,0);
    baby(c,-42,58+Math.sin(t*2.2)*4,0.2,t,1,1);
    baby(c,44,58+Math.cos(t*1.9)*4,0.17,t,-1,3);
    // checklist final fotografavel (caixa visivel da camera: x +-58)
    const items=['PAI FICA GRÁVIDO','BOLSA COM OXIGÊNIO','ATÉ 1.000 FILHOTES'];
    c.save();c.beginPath();c.roundRect(-50,-82,100,118,10);
    c.fillStyle='rgba(3,40,52,0.88)';c.fill();
    c.strokeStyle='rgba(255,233,138,0.95)';c.lineWidth=2;c.stroke();c.restore();
    items.forEach((s,i)=>{const k=span(t,0.12+i*0.34,0.42+i*0.34),iy=-56+i*36;
      if(k<=0)return;
      c.save();c.globalAlpha=k;c.translate(0,(1-k)*6);
      paint(c,circle(-40,iy,7.5),{fill:'#2ee6a8',ink:0.3,gloss:0.6});
      line(c,[[-44,iy],[-41,iy+3.4],[-35.5,iy-4]],{color:'#06382e',width:2.4});
      txt(c,s,11,iy+0.5,6.4,'#ffffff');
      c.restore();});});
  S.subject([-165,-165,175,125],{name:'checklist final'});
  S.callout('COMENTA: PAI',{at:'PAI',y:0.11,size:0.085});S.captions({y:0.79});
  S.cam.move({from:{x:0,y:-14,h:216},to:{x:0,y:-18,h:200}});};
