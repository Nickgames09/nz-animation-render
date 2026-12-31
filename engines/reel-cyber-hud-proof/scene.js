/* Original benign virtual hinged flower sculpture, native Cyber HUD software projector and wireframe paths (MIT). No targeting or surveillance function. */
(()=>{
 const {lerp,clamp,seg,hash,TAU,E}=RS,MONO='"Cascadia Mono", Consolas, "Courier New", monospace',CY='#34f0ff',DIM='rgba(52,240,255,.26)',RED='#ff6c91',Q=NZ_CYBER_PLAN;
 let st;
 const P = (o) => { const cy = Math.cos(o.yaw || 0), sy = Math.sin(o.yaw || 0), cp = Math.cos(o.pitch || 0), sp = Math.sin(o.pitch || 0), cr = Math.cos(o.roll || 0), sr = Math.sin(o.roll || 0); return (x, y, z) => { const X = x * cy + z * sy, Z = -x * sy + z * cy, Y = y * cp - Z * sp, D = y * sp + Z * cp, f = 1 / (1 - D * 0.018); return [o.x + (X * cr + Y * sr) * o.s * f, o.y - (Y * cr - X * sr) * o.s * f, D]; }; };
  const path = (g, pts, c, w = 2) => { let on = null; g.lineWidth = w; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], back = (a[2] + b[2]) / 2 < -0.12; if (back !== on) { if (on !== null) g.stroke(); g.beginPath(); g.moveTo(a[0], a[1]); g.strokeStyle = c; g.globalAlpha = back ? 0.2 : 1; on = back; } g.lineTo(b[0], b[1]); } if (on !== null) g.stroke(); g.globalAlpha = 1; };
  const ringAt = (p, y, r, dx = 0) => Array.from({ length: 29 }, (_, i) => p(Math.sin((i / 28) * TAU) * r, y, Math.cos((i / 28) * TAU) * r));
  const read = (g, s, sub, x, y, c = CY, al = 'left') => { RS.text(g, s, x, y, { font: MONO, size: 66, weight: 700, color: c, align: al }); RS.text(g, sub, x, y + 38, { font: MONO, size: 27, weight: 500, color: '#a9dbe2', align: al }); };
 function background(g){g.fillStyle='#0a2029';g.fillRect(0,0,720,1280);const d=g.createRadialGradient(360,616,20,360,616,670);d.addColorStop(0,'rgba(48,113,124,.57)');d.addColorStop(1,'rgba(6,17,26,0)');g.fillStyle=d;g.fillRect(0,0,720,1280);g.strokeStyle='rgba(52,240,255,.09)';g.lineWidth=1.4;g.beginPath();for(let x=0;x<=720;x+=60){g.moveTo(x,0);g.lineTo(x,1280);}for(let y=0;y<=1280;y+=60){g.moveTo(0,y);g.lineTo(720,y);}g.stroke();}
 function line(g,p,c,w=2){g.strokeStyle=c;g.lineWidth=w;g.beginPath();p.forEach((a,i)=>i?g.lineTo(a[0],a[1]):g.moveTo(a[0],a[1]));g.stroke();}
 function mix(a,b,t){return [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];}
 function tri(g,panel,project,active){const {a,b,tip,id}=panel,v=[a,b,tip].map(v=>project(...v));g.save();const shade=g.createLinearGradient(v[0][0],v[0][1],v[2][0],v[2][1]);shade.addColorStop(0,active?'rgba(255,108,145,.42)':'rgba(52,240,255,.30)');shade.addColorStop(1,active?'rgba(255,108,145,.16)':'rgba(52,240,255,.13)');g.fillStyle=shade;g.beginPath();g.moveTo(v[0][0],v[0][1]);g.lineTo(v[1][0],v[1][1]);g.lineTo(v[2][0],v[2][1]);g.closePath();g.fill();
  const c=active?RED:CY;path(g,[...v,v[0]],c,active?4.5:3.2);
  for(let j=1;j<=5;j++){const t=j/6;path(g,[project(...mix(a,tip,t)),project(...mix(b,tip,t))],c,1.3);}
  for(let j=1;j<=3;j++){const t=j/4;path(g,[project(...mix(a,b,t)),v[2]],c,1.1);}
  // Two fixed visible hinge pins coincide with the panel/base shared edge.
  for(const p of [v[0],v[1]]){g.fillStyle='#e0fbff';g.beginPath();g.arc(p[0],p[1],3.6,0,TAU);g.fill();}
  g.restore();
 }
 function sphere(g,project,q){const r=Q.coreR,cy=Q.centerY;const center=project(0,cy,0);const glow=g.createRadialGradient(center[0],center[1],5,center[0],center[1],88);glow.addColorStop(0,'rgba(52,240,255,.23)');glow.addColorStop(1,'rgba(52,240,255,0)');g.fillStyle=glow;g.fillRect(center[0]-90,center[1]-90,180,180);
  // Rigid sphere spins about its own supported vertical axis; camera projection never changes.
  for(let i=0;i<12;i++){const a=i*TAU/12+q.coreYaw,pts=[];for(let j=0;j<=38;j++){const t=j*TAU/38;pts.push(project(r*Math.sin(t)*Math.cos(a),cy+r*Math.cos(t),r*Math.sin(t)*Math.sin(a)));}path(g,pts,CY,2);}
  for(let i=1;i<8;i++){const a=i*Math.PI/8,yy=cy+r*Math.cos(a),rr=r*Math.sin(a);path(g,ringAt(project,yy,rr),CY,1.5);}
  for(let j=0;j<4;j++){const a=q.coreYaw+j*TAU/4,lat=j%2?.45:-.38;const pts=[[lat-.18,a-.24],[lat-.18,a+.24],[lat+.18,a+.24],[lat+.18,a-.24]].map(([b,l])=>project(r*Math.cos(b)*Math.cos(l),cy+r*Math.sin(b),r*Math.cos(b)*Math.sin(l)));if(pts.reduce((s,v)=>s+v[2],0)/4>center[2]){g.fillStyle=j%2?'rgba(211,254,255,.72)':'rgba(52,240,255,.42)';g.beginPath();pts.forEach((v,i)=>i?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]));g.closePath();g.fill();}}
 }
 function draw(g,k){const q=Q.at(k.t);st=q;background(g);const project=P({x:360,y:640,s:98,yaw:-.45,pitch:.52,roll:0});
  // Fixed display floor lines behind sculpture, no world/camera translation.
  for(let i=-4;i<=4;i++)for(const p of [[[i,0,-4],[i,0,4]],[[-4,0,i],[4,0,i]]])line(g,p.map(v=>project(...v)),'rgba(52,240,255,.16)',1);
  const ring=Q.ring.map(v=>project(...v));g.fillStyle='rgba(52,240,255,.12)';g.beginPath();ring.forEach((a,i)=>i?g.lineTo(a[0],a[1]):g.moveTo(a[0],a[1]));g.closePath();g.fill();path(g,[...ring,ring[0]],CY,3.8);
  // Short centered support touching sphere at y=baseHeight.
  for(const y of [0,.12,.24,Q.baseHeight])path(g,ringAt(project,y,.55),DIM,2);for(let j=0;j<8;j++){const a=j*TAU/8;path(g,[project(.55*Math.cos(a),0,.55*Math.sin(a)),project(.55*Math.cos(a),Q.baseHeight,.55*Math.sin(a))],CY,1.8);}
  const centerD=project(0,Q.centerY,0)[2],panels=q.panels.map(p=>({p,d:[p.a,p.b,p.tip].reduce((v,a)=>v+project(...a)[2],0)/3})).sort((a,b)=>a.d-b.d);
  const active=p=>p.open>0&&p.open<1||p.settle>0&&p.settle<1;
  for(const {p,d} of panels)if(d<centerD)tri(g,p,project,active(p));sphere(g,project,q);for(const {p,d} of panels)if(d>=centerD)tri(g,p,project,active(p));
  RS.text(g,'DOBRA.EXE',360,135,{font:MONO,size:66,weight:700,color:'#e8fdff',align:'center'});RS.text(g,'ESCULTURA VIRTUAL • FLOR GEOMÉTRICA',360,178,{font:MONO,size:23,weight:500,color:'#a9dbe2',align:'center'});
  const lab=['ABRIR PARES','DESDOBRAR','ACOMODAR'][Math.min(2,Math.floor(q.t/3))];RS.text(g,lab,360,260,{font:MONO,size:30,weight:700,color:CY,align:'center'});
  for(let i=0;i<6;i++){const a=q.panels[i],x=78+i*94,y=992;g.strokeStyle=active(a)?RED:DIM;g.lineWidth=2;g.strokeRect(x,y,82,82);g.fillStyle=active(a)?'rgba(255,108,145,.15)':'rgba(52,240,255,.07)';g.fillRect(x+3,y+3,76,76);RS.text(g,'P'+(i+1),x+41,y+28,{font:MONO,size:20,weight:600,color:'#bdeff4',align:'center'});RS.text(g,Math.round(a.angle*180/Math.PI)+'°',x+41,y+62,{font:MONO,size:27,weight:700,color:active(a)?RED:CY,align:'center'});}
  RS.text(g,'DOBRADIÇAS FIXAS • 6 PAINÉIS',360,1141,{font:MONO,size:22,weight:500,color:'#a9dbe2',align:'center'});g.fillStyle=DIM;g.fillRect(140,1176,440,4);g.fillStyle=CY;g.fillRect(140,1176,440*q.progress,4);
 }
 RS.cues=()=>[];
 RS.define({scenes:Array(3).fill(draw),transition:'cut',after:(g,k)=>{RS.bloom(g,.35,12,{bright:.92,contrast:1.25});RS.scan(g,.09,4);RS.vignette(g,.20,'0,6,10');},caption:()=>{}});
 window.nzState=()=>st;
})();