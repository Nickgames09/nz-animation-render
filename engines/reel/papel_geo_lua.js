// Geo, "A Lua não muda de forma", plan 4 only. Reuse pinned Reel cut-paper helpers.
// Diagram is schematic: Sun off-scale, parallel rays, orbit plane viewed from above.
// Moon light in overhead diagram always faces the Sun; inset uses same angle,
// projected illuminated hemisphere as seen FROM EARTH, not a shadow cast by Earth.
const C={cream:'#fff4d4',sun:'#ffcc62',navy:'#192b52',night:'#111c3b',blue:'#3e83bd',teal:'#61a991',shadow:'#354465',light:'#f4dfab'};
const TAU=Math.PI*2, sin=Math.sin,cos=Math.cos;
const sq=Math.sqrt,clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const paper=(g,pts,col,seed=5,z=5)=>sheet(g,cut(pts,1.8,seed),col,z);
const ring=(x,y,r,n=64)=>Array.from({length:n},(_,i)=>[x+r*cos(i*TAU/n),y+r*sin(i*TAU/n)]);
const paperDisc=(x,y,r,seed=1)=>cut(ring(x,y,r),Math.min(2,r*.04),seed,1);
function label(g,s,x,y,size=23,color=C.cream){g.save();g.fillStyle=color;g.font='bold '+size+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);g.restore()}
function line(g,x1,y1,x2,y2,color,width,dash=[]){g.save();g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);g.lineCap='round';g.stroke();g.restore()}
function model(frame,begin=424,count=231){
  if(!Number.isInteger(frame)||frame<begin||frame>=begin+count)throw Error('clock outside pilot interval');
  const t=frame/30, p=(frame-begin)/(count-1), arrive=ease(p/.19), zoom=1.07-.07*ease(p/.22);
  const a=-Math.PI/2-(1.38)*p, earth={x:414,y:455+48*(1-arrive)}, orbit=158;
  const moon={x:earth.x+orbit*cos(a),y:earth.y+orbit*sin(a)};
  const sun={x:115,y:455}; // symbolic Sun; rays from the left
  const illumination=(1+cos(a))/2, limb=sin(a)>=0?1:-1;
  return {frame,t,p,arrive,zoom,a,earth,moon,sun,illumination,limb,orbit,inset:ease((p-.06)/.25)};
}
function phasePts(a,r){
  // In projection the terminator x(y) = -side*cos(a)*sqrt(r²-y²).
  const side=sin(a)>=0?1:-1, pts=[];
  for(let i=0;i<=64;i++){const y=-r+2*r*i/64, w=sq(Math.max(0,r*r-y*y));pts.push([side*w,y]);}
  for(let i=64;i>=0;i--){const y=-r+2*r*i/64,w=sq(Math.max(0,r*r-y*y));pts.push([-side*cos(a)*w,y]);}
  return pts;
}
function globe(g,x,y,r){
  g.save();g.translate(x,y);
  sheet(g,paperDisc(0,0,r,44),C.blue,12);
  g.save();g.beginPath();g.arc(0,0,r-1,0,TAU);g.clip();
  paper(g,[[-r*.92,-r*.56],[-r*.48,-r*.86],[-r*.14,-r*.63],[r*.05,-r*.35],[-r*.24,-r*.12],[-r*.16,r*.12],[-r*.44,r*.24],[-r*.58,-r*.04]],'#78b58a',8,3);
  paper(g,[[r*.17,-r*.57],[r*.64,-r*.7],[r*.99,-r*.3],[r*.7,r*.14],[r*.43,r*.02],[r*.38,r*.53],[r*.14,r*.41],[r*.04,r*.09]],'#9bc49b',13,3);
  paper(g,[[-r*.62,r*.67],[-r*.22,r*.52],[r*.12,r*.77],[r*.38,r*.57],[r*.7,r*.81],[r*.56,r*1.1],[-r*.57,r*1.1]],'#d6e2d5',12,3);
  g.restore();g.restore();
}
function sun(g,x,y){
  const pts=Array.from({length:32},(_,i)=>{const a=i*TAU/32,r=i%2?57:70;return[x+r*cos(a),y+r*sin(a)]});
  paper(g,pts,'#e69e52',11,8);sheet(g,paperDisc(x,y,50,12),C.sun,6);
  sheet(g,paperDisc(x-5,y-4,39,15),'#ffdc83',3);
}
function overheadMoon(g,x,y,r){
  sheet(g,paperDisc(x,y,r,71),C.shadow,6);
  // Physical half of the sphere visible in overhead schematic, illuminated from left.
  const pts=Array.from({length:41},(_,i)=>{const a=Math.PI/2+Math.PI*i/40;return[x+r*cos(a),y+r*sin(a)]});
  paper(g,pts,C.light,72,2);
}
function backdrop(g,m){
  g.fillStyle=C.night;g.fillRect(0,0,720,1280);
  hill(g,1105,34,49,'#1d3053',8);hill(g,1215,26,55,'#223d60',9);
  for(let i=0;i<32;i++){
    const x=24+((i*109+12*sin(m.t*.6+i))%680+680)%680,y=20+(i*79)%1180;
    const r=3+(i%4)*1.5;
    paper(g,[[x,y-r],[x+r*.5,y-r*.5],[x+r,y],[x+r*.5,y+r*.5],[x,y+r],[x-r*.5,y+r*.5],[x-r,y],[x-r*.5,y-r*.5]],i%4?'#587794':'#c8c4b0',i+30,2);
  }
}
function inset(g,m){
  const p=m.inset, z=.65+.35*p; if(p<.001)return;
  g.save();g.translate(360,853+33*(1-p));g.scale(z,z);g.globalAlpha=p;
  paper(g,[[-218,-147],[218,-147],[218,147],[-218,147]],'#263b5d',19,14);
  paper(g,[[-208,-137],[208,-137],[208,137],[-208,137]],'#182946',18,3);
  label(g,'VISTA DA TERRA',0,-107,26,'#fff4db');
  sheet(g,paperDisc(0,7,78,53),'#414d68',12);
  // Bright paper piece projected exactly from the same orbital angle.
  const pts=phasePts(m.a,75).map(([x,y])=>[x,y+7]);
  // The exact path avoids wobble pushing a bright sliver past the lunar limb.
  g.save();g.beginPath();g.arc(0,7,76,0,TAU);g.clip();
  if(m.illumination>1e-8)paper(g,pts,C.light,33,2);
  g.restore();
  label(g,'Mesmo disco, outro ângulo',0,111,18,'#b5cae0');
  g.restore();
}
function draw(g,k){
  const b=RS.story.beats[0],frame=b.global_frame_start+Math.round(k.u*30),m=model(Math.min(frame,b.global_frame_start+b.frames-1),b.global_frame_start,b.frames);
  backdrop(g,m);
  label(g,'LUZ DO SOL',360,112,25,'#f7ce79');
  label(g,'Esquema • fora de escala',360,149,17,'#b6c9db');
  g.save();g.translate(360*(1-m.zoom),440*(1-m.zoom));g.scale(m.zoom,m.zoom);
  // Parallel rays are schematic; they cannot be confused with the white sightline.
  for(const dy of [-75,0,75]){const y=455+dy;line(g,182,y,653,y,'rgba(251,204,106,.24)',8);paper(g,[[653,y],[631,y-9],[631,y+9]],'#d7a958',17,1)}
  g.save();g.beginPath();g.arc(m.earth.x,m.earth.y,m.orbit,0,TAU);g.strokeStyle='#8190ad';g.lineWidth=2;g.setLineDash([6,10]);g.stroke();g.restore();
  const vx=cos(m.a),vy=sin(m.a);
  line(g,m.earth.x+vx*67,m.earth.y+vy*67,m.moon.x-vx*34,m.moon.y-vy*34,'#e9f5ff',3,[4,9]);
  sun(g,m.sun.x,m.sun.y); g.save();g.globalAlpha=.28+.72*m.arrive;globe(g,m.earth.x,m.earth.y,59);g.restore();
  overheadMoon(g,m.moon.x,m.moon.y,32);
  // Fixed, anchored labels outside swept path, never over the objects.
  label(g,'SOL',115,555,23,'#ffdc83');
  label(g,'LUA',m.moon.x,m.moon.y-50,21,'#fff1c5');
  label(g,'TERRA',414,535+48*(1-m.arrive),23,'#e8f2ec');
  g.restore();
  // Label below the orbital drawing; no moving label to collide with Moon or Sun.
  label(g,'Linha de visão • Lua em órbita',360,662,20,'#d2e3f0');
  inset(g,m);
}
globalThis.NZ_LUA_P4={model,phasePts};
RS.define({step:30,scenes:[draw],transition:'cut',transDur:0,
  after:(g,k)=>{RS.grain(g,.12,0,{blend:'multiply',scale:1.4});RS.grain(g,.06,.3,{blend:'screen'})},
  caption:{font:'sans-serif',size:43,weight:800,x:360,y:1110,color:'#fffbee',hi:'#ffdc3d',stroke:'#151833',sw:7,maxw:635,upper:true,space:10,pop:true}});
