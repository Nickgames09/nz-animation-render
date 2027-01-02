// Episode-only director, appended to exact P4 source by preparar_geo_ep.py.
// A frame is always the original global integer; no elapsed-time state or random seek effects.
const LIM=[0,194,315,424,655,934,1128,1334,1492,1613,1844,1978,2162];
const mixEP=(a,b,q)=>a+(b-a)*q, pulseEP=(p,at,w)=>Math.sin(Math.PI*clamp((p-at)/w));
function clockFor(b,u){return Math.max(b.global_frame_start,Math.min(b.global_frame_start+b.frames-1,b.global_frame_start+Math.round(u*30)))}
function phaseModelEP(f,p,id){
  if(id===4){const o=model(f);return {a:o.a,illumination:o.illumination,orbit:o};}
  const p4End=model(654).a;
  let a,focus=0,pan=0;
  if(id===5){a=mixEP(p4End,-Math.PI-.10,p); pan=10*sin(Math.PI*2*p);}
  if(id===6){a=mixEP(-Math.PI-.10,-4.84,.65*p+.35*p*p);pan=8*sin(Math.PI*p);}
  if(id===7){a=mixEP(-4.84,-TAU,ease(p/.30))-.025*ease((p-.30)/.70);focus=ease(p/.80);}
  if(id===8){a=mixEP(-TAU-.025,-7.68,p);focus=1-ease(p/.57);pan=6*sin(Math.PI*p);}
  const earth={x:414,y:455},moon={x:earth.x+158*cos(a),y:earth.y+158*sin(a)};
  return {a,illumination:(1+cos(a))/2,orbit:{frame:f,t:f/30,p,arrive:1,zoom:1,a,earth,moon,sun:{x:115,y:455},illumination:(1+cos(a))/2,limb:sin(a)>=0?1:-1,orbit:158,inset:1},focus,pan};
}
function homeModelEP(f,id,p){
  let x=285,y=340,r=109,cover=.76,cam=1,lean=0,wave=0,waveBlend=0,point=0;
  if(id===1){cam=mixEP(1,1.07,ease(p));lean=.12*pulseEP(p,.45,.42);}
  if(id===2){cam=mixEP(1.07,1.13,ease(p));cover=mixEP(.76,0,ease(p/.7));}
  if(id===9){
    cover=0;cam=1+.008*sin(f*.09);
    r*=1-.17*pulseEP(p,.14,.23)+.16*pulseEP(p,.39,.23);
    cover=.45*pulseEP(p,.64,.23);lean=.15*sin(TAU*4*p)*ease(p/.2);
  }
  if(id===10){cam=1;point=ease((p-.18)/.33);lean=.11*sin(TAU*p);}
  if(id===11){x=475;y=309;r=82;cover=0;cam=1;lean=-.13*ease(p/.7);point=ease(p/.35);}
  if(id===12){x=360;y=302;r=133;cover=0;cam=1+.035*ease(p);waveBlend=ease((p-.28)/.33);wave=waveBlend*sin(f*.17);lean=.04*sin(f*.08);}
  return {moon:{x,y,r,cover},cam,lean,wave,waveBlend,point};
}
function state(f){
  if(!Number.isInteger(f)||f<0||f>=2162)throw Error('episode frame outside source');
  const plan=LIM.findIndex((v,i)=>i>0&&f<v), p=(f-LIM[plan-1])/(LIM[plan]-LIM[plan-1]-1),s={frame:f,plan,p,t:f/30};
  if(plan>=4&&plan<=8)Object.assign(s,phaseModelEP(f,p,plan));
  if([1,2,9,10,11,12].includes(plan))s.home=homeModelEP(f,plan,p);
  if(plan===3||plan===9)s.transition=ease(p/.20);
  return s;
}
function starEP(g,x,y,r,i){paper(g,[[x,y-r],[x+r*.45,y-r*.45],[x+r,y],[x+r*.45,y+r*.45],[x,y+r],[x-r*.45,y+r*.45],[x-r,y],[x-r*.45,y-r*.45]],i%3?'#80a4bb':'#e2d9ae',i,2)}
function skyEP(g,f,cam=1,sunset=0,pan=0){
  g.fillStyle=sunset?'#24305b':C.night;g.fillRect(-100,-100,920,1480);
  for(let i=0;i<33;i++){const x=24+((i*109+pan*.2+12*sin(f*.008+i))%680+680)%680,y=20+(i*79)%970;starEP(g,x,y,3+(i%4)*1.3+sin(f*.035+i)*.7,i+50)}
}
function terrainEP(g,f,pan=0,sunSetting=false){
  g.save();g.translate(pan*.5,0);
  if(sunSetting){sheet(g,paperDisc(125,664,66,81),'#e79b51',10);sheet(g,paperDisc(125,664,46,82),'#ffcf78',4);}
  hill(g,720,47,43,'#29456b',10);hill(g,871,45,47,'#1e3656',11);hill(g,1020,36,49,'#182a47',12);g.restore();
}
function lunarDiscEP(g,x,y,r,a=0,roll=0){
  sheet(g,paperDisc(x,y,r,55),'#3d4e6c',9);
  g.save();g.translate(x,y);g.rotate(roll);g.beginPath();g.arc(0,0,r-1,0,TAU);g.clip();
  if((1+cos(a))/2>1e-7)paper(g,phasePts(a,r-1),C.light,36,2);
  g.restore();
}
function fullDiscEP(g,x,y,r,gold=false){
  sheet(g,paperDisc(x,y,r,55),gold?'#f6cb71':C.light,12);
  for(const [dx,dy,rr] of [[-.38,-.31,.15],[.31,-.32,.11],[.45,.28,.17],[-.38,.36,.10]])sheet(g,paperDisc(x+r*dx,y+r*dy,r*rr,51+rr*100),'#debf86',3);
}
function metaphorMoonEP(g,m){
  fullDiscEP(g,m.x,m.y,m.r);
  // Dark cutout is the child's visual misconception, not physical shadow/eclipsing.
  // 0 means absent, otherwise slide a same-sized paper piece across the disk.
  if(m.cover>.001){
    g.save();g.beginPath();g.arc(m.x,m.y,m.r+1,0,TAU);g.clip();
    sheet(g,paperDisc(m.x+m.r*(2-2*m.cover),m.y,m.r,53),C.night,0,false);g.restore();
  }
}
function armEP(shoulder,target,side){
  const [sx,sy]=shoulder,dx=target[0]-sx,dy=target[1]-sy,raw=Math.hypot(dx,dy),len=raw||1,d=Math.min(73,Math.max(2,raw)),ux=raw?dx/len:side,uy=raw?dy/len:0,L=38,M=39;
  const along=(L*L-M*M+d*d)/(2*d),h=Math.sqrt(Math.max(0,L*L-along*along));
  return {shoulder,elbow:[sx+ux*along-side*uy*h,sy+uy*along+side*ux*h],hand:[sx+ux*d,sy+uy*d]};
}
function childEP(g,x,y,s,lean=0,wave=0,point=0,back=false,waveBlend=0){
  g.save();g.translate(x,y);g.scale(s,s);
  paper(g,[[-44,19],[36,19],[69,91],[55,159],[-58,159],[-69,90]],'#e9ad6f',33,7);
  const hand=[mixEP(-58,-79+wave*10,waveBlend),mixEP(116,2+Math.abs(wave)*11,waveBlend)];
  if(point>0){hand[0]=mixEP(hand[0],-99,point);hand[1]=mixEP(hand[1],30,point)}
  for(const a of [armEP([-32,55],hand,1),armEP([32,55],[58,116],-1)]){
    line(g,...a.shoulder,...a.elbow,'#cc895e',24);line(g,...a.elbow,...a.hand,'#e3af81',23);
    sheet(g,paperDisc(a.hand[0],a.hand[1],12,41),'#f0c694',4);
  }
  g.save();g.translate(-4,-15);g.rotate(lean);
  sheet(g,paperDisc(0,-19,48,28),'#d7a67f',8);
  paper(g,[[-45,-30],[-42,-61],[-12,-77],[25,-70],[46,-47],[49,-26],[25,-43],[-1,-49],[-30,-39]],'#4c3b49',14,5);
  if(!back){sheet(g,paperDisc(-15,-25,5,20),'#30405b',2);sheet(g,paperDisc(15,-25,5,21),'#30405b',2);line(g,-10,-1,9,-1,'#a96657',3);}
  else sheet(g,paperDisc(0,-24,40,22),'#59444d',5);
  g.restore();g.restore();
}
function houseEP(g,s,pan=0){
  const x=500+pan,y=721;g.save();g.translate(x,y);
  paper(g,[[-8,-4],[196,-4],[196,325],[-8,325]],'#b86753',51,12);
  paper(g,[[-34,1],[93,-109],[224,1]],'#734b58',52,14);
  paper(g,[[13,52],[167,52],[167,216],[13,216]],'#f6cb8c',53,7);
  paper(g,[[25,63],[155,63],[155,202],[25,202]],'#35435c',54,3);
  g.save();g.beginPath();g.rect(25,63,130,139);g.clip();
  childEP(g,98,145,.69,s.lean,s.wave,s.point,false,s.waveBlend);g.restore();
  // Fixed frame in front of child keeps the window and grip readable.
  line(g,23,202,157,202,'#e5b078',8);line(g,13,219,167,219,'#7f4a4b',9);
  g.restore();
}
function homeEP(g,s){
  const h=s.home, f=s.frame;skyEP(g,f,h.cam,s.plan===11,0);
  g.save();g.translate(360*(1-h.cam),520*(1-h.cam));g.scale(h.cam,h.cam);
  terrainEP(g,f,0,s.plan===11);
  if(s.plan===1||s.plan===2||s.plan===9){metaphorMoonEP(g,h.moon);
    if(s.plan===2){const q=ease(s.p/.60);for(const dy of [-22,0,22])line(g,30,320+dy,h.moon.x-h.moon.r-9,320+dy,'rgba(252,207,115,'+(.23*q)+')',7);}
    if(s.plan===1||s.plan===9)label(g,'Impressão visual',h.moon.x,h.moon.y+h.moon.r+31,21,'#e7d9bb');
  }
  if(s.plan===12){
    fullDiscEP(g,h.moon.x,h.moon.y,h.moon.r,true);
    const p=s.p, q=sin(f*.07);
    lunarDiscEP(g,188,525+6*q,58,-4.18);lunarDiscEP(g,531,525-6*q,58,-8.40);
    label(g,'CRESCENTE',188,596,23);label(g,'MINGUANTE',531,596,23);
  }
  houseEP(g,h);g.restore();
  if(s.plan===12){
    paper(g,[[45,991],[312,991],[312,1053],[45,1053]],'#285277',58,7);
    paper(g,[[408,991],[675,991],[675,1053],[408,1053]],'#285277',59,7);
    label(g,'CRESCENTE',178,1022,21,'#ffdc83');label(g,'MINGUANTE',542,1022,21,'#ffdc83');
  }
}
function diagram3EP(g,s){
  const q=ease(s.p), m=model(424);m.t=s.t;
  backdrop(g,m);label(g,'LUZ DO SOL',360,112,25,'#f7ce79');label(g,'Esquema • fora de escala',360,149,17,'#b6c9db');
  const z=m.zoom, pan=24*(1-q);g.save();g.translate(360*(1-z)-pan,440*(1-z));g.scale(z,z);
  for(const dy of [-75,0,75]){const y=455+dy;line(g,182,y,653,y,'rgba(251,204,106,.24)',8);paper(g,[[653,y],[631,y-9],[631,y+9]],'#d7a958',17,1)}
  sun(g,115,455);overheadMoon(g,m.moon.x,m.moon.y,32);
  // Pulse glow around the lit edge, never changing the illuminated hemisphere.
  g.save();g.globalAlpha=.11+.08*sin(s.frame*.08);g.strokeStyle='#ffe8ac';g.lineWidth=4;g.beginPath();g.arc(m.moon.x,m.moon.y,35,Math.PI/2,3*Math.PI/2);g.stroke();g.restore();
  label(g,'SOL',115,555,23,'#ffdc83');label(g,'LUA',m.moon.x,m.moon.y-50,21,'#fff1c5');g.restore();
}
function moonLabelEP(m){
 const vx=cos(m.a),vy=sin(m.a),q=ease((vy-.68)/.23),side=vx<0?-1:1;
 return {x:m.moon.x+side*70*(q<1/3?ease(q*3):q>2/3?ease((1-q)*3):1),y:m.moon.y+mixEP(-54,54,ease((q-1/3)*3))};
}
function diagramLayoutEP(s){
 const focus=s.focus||0,z=mixEP(1,.74,focus),pan=s.pan||0;
 return {focus,z,pan,moonLabel:moonLabelEP(s.orbit),lowerLine:mixEP(662+(s.plan===5?39*ease(s.p/.18):39),523,focus),
        insetScale:1+.38*focus,insetY:mixEP(s.plan===5?853+12*ease(s.p/.18):865,779,focus)};
}
function diagramEP(g,s){
  const m=s.orbit,L=diagramLayoutEP(s),{focus,pan,z}=L;
  backdrop(g,m);
  label(g,'LUZ DO SOL',360,112-28*focus,25,'#f7ce79');
  label(g,'Esquema • órbita inclinada • fora de escala',360,149-27*focus,19,'#b6c9db');
  g.save();g.translate(360*(1-z)+pan,440*(1-z)-105*focus);g.scale(z,z);
  for(const dy of [-75,0,75]){const y=455+dy;line(g,182,y,653,y,'rgba(251,204,106,.24)',8);paper(g,[[653,y],[631,y-9],[631,y+9]],'#d7a958',17,1)}
  g.save();g.beginPath();g.arc(m.earth.x,m.earth.y,m.orbit,0,TAU);g.strokeStyle='#8190ad';g.lineWidth=2;g.setLineDash([6,10]);g.stroke();g.restore();
  const vx=cos(m.a),vy=sin(m.a);line(g,m.earth.x+vx*67,m.earth.y+vy*67,m.moon.x-vx*34,m.moon.y-vy*34,'#e9f5ff',3,[4,9]);
  sun(g,115,455);globe(g,m.earth.x,m.earth.y,59);overheadMoon(g,m.moon.x,m.moon.y,32);
  label(g,'SOL',115,555,23,'#ffdc83');label(g,'TERRA',414,535,23,'#e8f2ec');
  // Moon label faces away from Earth in each quadrant.
  label(g,'LUA',L.moonLabel.x,L.moonLabel.y,22,'#fff1c5');g.restore();
  label(g,'Linha de visão • Lua em órbita',360,L.lowerLine,21,'#d2e3f0');
  // Enlarge the same native inset (not a different Moon) on the full phase.
  const z2=L.insetScale,y=L.insetY;
  g.save();g.translate(360*(1-z2),y-853*z2);g.scale(z2,z2);inset(g,m);g.restore();
}
function windowEP(g,s){
  const f=s.frame, p=s.p,pan=mixEP(23,-23,ease(p));skyEP(g,f,1,0,pan);
  terrainEP(g,f,pan,false);
  label(g,'FASES DA LUA',360,137,27,'#f8e3b6');
  // Three recortes in a moving carousel, not three actual moons in a sky.
  for(let i=0;i<3;i++){
    const x=130+i*230+16*sin(TAU*p+i*.7),y=342+39*cos(TAU*p+i*TAU/3),r=62;
    paper(g,[[x-82,y-87],[x+82,y-87],[x+82,y+93],[x-82,y+93]],'#263b5d',70+i,9);
    lunarDiscEP(g,x,y,r,-Math.PI+(i+.55+.75*p)*Math.PI/1.55);
  }
  g.save();g.translate(pan,0);
  // OTS foreground: move frame independently of sky, child points toward carousel.
  paper(g,[[-25,0],[37,0],[37,1034],[-25,1034]],'#a36b60',75,13);
  paper(g,[[685,0],[745,0],[745,1034],[685,1034]],'#a36b60',76,13);
  paper(g,[[-30,952],[750,952],[750,1034],[-30,1034]],'#c38a69',77,12);
  g.save();g.beginPath();g.rect(0,0,720,1028);g.clip();childEP(g,565,840,1.9,s.home.lean,0,s.home.point,true);g.restore();g.restore();
}
function duskEP(g,s){
  const h=s.home,p=s.p,pan=mixEP(14,-14,ease(p));skyEP(g,s.frame,1,ease(p),pan);terrainEP(g,s.frame,pan,true);
  g.save();g.translate(pan,0);
  const mx=h.moon.x,my=h.moon.y, sx=125,sy=664,ang=Math.atan2(sy-my,sx-mx);
  // phasePts at waning angle is left-lit; rotate toward geometric direction of sunset.
  lunarDiscEP(g,mx,my,h.moon.r,-2.45,ang-Math.PI);
  const q=ease((p-.10)/.55),dx=cos(ang),dy=sin(ang);
  if(q>0){const ax=mx+dx*(h.moon.r+10),ay=my+dy*(h.moon.r+10),len=(Math.hypot(sx-mx,sy-my)-h.moon.r-75)*q;
    const ex=ax+dx*len,ey=ay+dy*len;
    line(g,ax,ay,ex,ey,'#ffce63',8);paper(g,[[ex,ey],[ex-dx*26-dy*12,ey-dy*26+dx*12],[ex-dx*26+dy*12,ey-dy*26-dx*12]],'#ffce63',79,4);
  }
  houseEP(g,h);g.restore();
}
function slideEP(g,q,from,to){
  if(q>=1){to(g);return}
  g.fillStyle=C.night;g.fillRect(0,0,720,1280);
  g.save();g.translate(-720*q,0);g.beginPath();g.rect(0,0,720,1280);g.clip();from(g);g.restore();
  g.save();g.translate(720*(1-q),0);g.beginPath();g.rect(0,0,720,1280);g.clip();to(g);g.restore();
}
function episodeDraw(g,b,k){
  const f=clockFor(b,k.u),s=state(f);
  if(s.plan!==b.id)throw Error('interval/shot clock mismatch');
  if(s.plan===4){draw(g,{...k,u:(f-424)/30,beat:{global_frame_start:424,frames:231}});return}
  if(s.plan===3){
    const h=state(314);slideEP(g,s.transition,G=>homeEP(G,{...h,frame:f}),G=>diagram3EP(G,s));return;
  }
  if(s.plan===9){
    const prev=state(1491);slideEP(g,s.transition,G=>diagramEP(G,{...prev,frame:f}),G=>homeEP(G,s));return;
  }
  if(s.plan>=5&&s.plan<=8){diagramEP(g,s);return}
  if(s.plan===10){windowEP(g,s);return}
  if(s.plan===11){duskEP(g,s);return}
  homeEP(g,s);
}
globalThis.NZ_LUA_EP={state,clockFor,armEP,diagramLayoutEP};
RS.define({step:30,scenes:RS.story.beats.map(b=>(g,k)=>episodeDraw(g,b,k)),transition:'cut',transDur:0,
  after:(g,k)=>{RS.grain(g,.12,0,{blend:'multiply',scale:1.4});RS.grain(g,.06,.3,{blend:'screen'})},
  caption:{font:'sans-serif',size:43,weight:800,x:360,y:1110,color:'#fffbee',hi:'#ffdc3d',stroke:'#151833',sw:7,maxw:635,upper:true,space:10,pop:true}});
