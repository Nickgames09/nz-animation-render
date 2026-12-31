/* Native Reel Terrain flyover — original fictional valley, continuous perspective on procedural banks. */
(() => {
 const {lerp,clamp,seg,hash,noise,TAU}=RS,F='"Segoe UI", "Helvetica Neue", Arial, sans-serif';
   const h = (x, s, f) => { let v = 0, a = 1, n = 0; for (let o = 0; o < 4; o++) { v += (1 - Math.abs(noise(x * f, s + o * 7))) * a; n += a; a *= 0.45; f *= 2.1; } return v / n; };
  /** ridge i of N: far ones pale, warm and slow (0.2x); near ones dark and fast (1x) */
  const ridge = (g, k, d, i, N, off, base, amp) => { const q = i / (N - 1), sp = lerp(0.2, 1, q), f = lerp(0.011, 0.0042, q), y0 = base(q), c = RS.mix(d[2], d[5], 0.12 + q * 0.88); const p = new Path2D(); p.moveTo(-10, 1290); let top = 1e9; for (let x = -10; x <= 730; x += 6) { const y = y0 - (h(x + off * sp + i * 900, i * 13 + 2, f) - 0.55) * amp * lerp(0.6, 1.5, q) * 2; top = Math.min(top, y); p.lineTo(x, y); } p.lineTo(730, 1290); p.closePath(); g.fillStyle = RS.vgrad(g, [[0, RS.mix(c, d[2], 0.1)], [1, RS.mix(c, d[2], 0.62 * (1 - q * 0.55))]], top, y0 + 190); g.fill(p); return { top, y0 }; };
  const night = (g, k) => { for (const s of STARS) { g.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(k.t * 1.3 + s.p)); RS.disc(g, s.x, s.y, s.r * 0.7, '#e8eeff'); } g.globalAlpha = 1; }, STARS = RS.stars(130, 4, 820);
  const sky = (g, k, d) => { g.fillStyle = RS.vgrad(g, [[0, d[0]], [0.55, d[1]], [1, d[2]]], 0, 860); g.fillRect(0, 0, 720, 1280); const [x, y] = d[4], l = g.createRadialGradient(x, y, 20, x, y, 420); l.addColorStop(0, d[3] + 'cc'); l.addColorStop(0.2, d[3] + '55'); l.addColorStop(1, d[3] + '00'); g.fillStyle = l; g.fillRect(0, 0, 720, 1280); if (k.i > 3) night(g, k); RS.disc(g, x, y, k.i === 4 ? 40 : 56, d[3]); };

   /** fog bank: layered soft noise strips, clipped to a level */
  const fog = (g, k, y, depth, c, a = 1, seed = 1) => { const p = new Path2D(); p.moveTo(-10, 1290); for (let x = -10; x <= 730; x += 10) p.lineTo(x, y + noise(x * 0.012 + k.t * 0.25, seed) * 9 + noise(x * 0.04 - k.t * 0.3, seed + 3) * 4); p.lineTo(730, 1290); p.closePath(); g.save(); g.globalAlpha = a; g.filter = 'blur(3px)'; g.fillStyle = RS.vgrad(g, [[0, c], [1, c + '00']], y, y + depth); g.fill(p); g.restore(); };

 const P=NZ_VALLEY_PLAN;let st;
 const day0=['#3d6385','#b3b8bf','#f6d6ac','#ffe8c2',[525,365],'#254a54'],day1=['#507da2','#c5d6d1','#f9dfa9','#fff0bf',[540,288],'#355253'];
 function palette(q){return day0.map((v,i)=>i===4?[lerp(v[0],day1[i][0],q.day),lerp(v[1],day1[i][1],q.day)]:RS.mix(v,day1[i],q.day));}
 function poly(g,pts,c,stroke=null){if(!pts.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))return;g.beginPath();g.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)g.lineTo(pts[i].x,pts[i].y);g.closePath();g.fillStyle=c;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=.7;g.stroke();}}
 function project(q,x,y,z){return P.project(q,x,y,z);}
 const offsets=[0,1.6,4.0,7.5,12.6,19.0,28,42,60,82];
 function bank(q,z,s,d){const x=P.river(z)+s*(P.halfWidth(z)+d);return project(q,x,P.terrain(x,z),z);}
 const warm='#e6cfb2',farFog='#b5cad0',baseCols=['#a7b17a','#91ad76','#779b70','#608b6b','#5d846e','#5e8077','#6d8883','#7c908d','#8d9b9b'];
 function tint(c,depth,q){const f=clamp((depth-15)/185,0,.87);return RS.mix(RS.mix(c,warm,.12*q.day),farFog,f);}
 function groundStrip(g,q,z0,z1){
  const depth=(z0+z1)/2-q.z;
  for(const s of [-1,1])for(let j=0;j<offsets.length-1;j++){
    const a=offsets[j],b=offsets[j+1],v=hash(Math.floor(z0/3)*17+j*6+s*320),base=RS.mix(baseCols[j],s<0?'#426963':'#91a576',.10+v*.16);
    let col=tint(base,depth,q);poly(g,[bank(q,z0,s,a),bank(q,z0,s,b),bank(q,z1,s,b),bank(q,z1,s,a)],col);
  }
  const row=(z,s,delta=0)=>project(q,P.river(z)+s*(P.halfWidth(z)-delta),.10,z);
  const col=tint(RS.mix('#498d99','#6bb3c6',.14+.19*hash(Math.floor(z0/3)+12)),depth,q);
  poly(g,[row(z0,-1),row(z0,1),row(z1,1),row(z1,-1)],col);
  for(const s of [-1,1])poly(g,[row(z0,s),row(z0,s,.33),row(z1,s,.33),row(z1,s)],tint('#a2c5bc',depth,q));
  // Seeded, tiny visual glints follow the water surface, not technical flow data.
  const glow=hash(Math.floor(z0/3)+91);
  if(glow>.40){const f=.30*Math.sin(q.t*1.9+z0*.45)+.33*glow,z=z0+1.5,c=P.river(z),w=P.halfWidth(z);
   const a=project(q,c+f*w-w*.17,.112,z),b=project(q,c+f*w+w*.17,.112,z+.48);g.strokeStyle='rgba(220,247,240,'+(.14+.15*(1-clamp(depth/100)))+')';g.lineWidth=Math.max(.55,1.9*(1-clamp(depth/100)));g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();}
 }
 function shadow(g,q,o,ww,dd){const a=project(q,o.x+ww*.4,o.y+.014,o.z-dd*.5),b=project(q,o.x+ww*.6,o.y+.014,o.z+dd*.8),c=project(q,o.x-ww*.5,o.y+.014,o.z+dd*.6),d=project(q,o.x-ww*.6,o.y+.014,o.z-dd*.5);g.save();g.globalAlpha=.19*(1-clamp((o.z-q.z)/190));poly(g,[a,b,c,d],'#254952');g.restore();}
 function tree(g,q,o){
  const b=project(q,o.x,o.y,o.z),tip=project(q,o.x,o.y+o.h,o.z),s=b.scale*o.w*.50,hh=b.y-tip.y,dep=o.z-q.z;
  if(b.depth<=.1||s<.55||b.x<-s*3||b.x>720+s*3||tip.y>1280||b.y<-100)return;
  const c=tint(['#315e52','#3d705b','#4a7d63'][o.seed%3],dep,q),c2=tint(['#4f806a','#5c8d6f','#6b9878'][o.seed%3],dep,q);
  if(s>4)shadow(g,q,o,o.w,o.w*.55);
  const trunk=tint('#665f45',dep,q);poly(g,[{x:b.x-s*.07,y:b.y},{x:b.x+s*.07,y:b.y},{x:b.x+s*.055,y:b.y-hh*.49},{x:b.x-s*.055,y:b.y-hh*.49}],trunk);
  for(let j=0;j<3;j++){const y=tip.y+hh*j*.19,r=s*(.54+j*.21),by=y+hh*.50;poly(g,[{x:b.x,y},{x:b.x-r,y:by},{x:b.x+r*.97,y:by}],c);poly(g,[{x:b.x,y},{x:b.x-r,y:by},{x:b.x+.12*r,y:by}],c2);}
 }
 function house(g,q,o){
  const ww=o.w*.5,dd=o.d*.5,base=Math.max(...[-ww,ww].flatMap(x=>[-dd,dd].map(z=>P.terrain(o.x+x,o.z+z))))+.02,wallH=o.h*.68;
  const corner=(x,y,z)=>project(q,o.x+x,base+y,o.z+z),roof=['#aa6759','#bd8460','#8b7880'][o.seed%3],wall=['#e7d9ad','#e2bd93','#f1d6ae'][o.seed%3],dep=o.z-q.z;
  const b=corner(0,0,0);if(b.depth<=.1||b.x<-180||b.x>900||b.y>1470)return;
  const col=(c)=>tint(c,dep,q),A=corner(-ww,0,-dd),B=corner(ww,0,-dd),C=corner(ww,0,dd),D=corner(-ww,0,dd),At=corner(-ww,wallH,-dd),Bt=corner(ww,wallH,-dd),Ct=corner(ww,wallH,dd),Dt=corner(-ww,wallH,dd),R1=corner(0,o.h,-dd),R2=corner(0,o.h,dd);
  // Low foundation follows the sloped ground so the cottage never floats.
  const fA=project(q,o.x-ww,P.terrain(o.x-ww,o.z-dd),o.z-dd),fB=project(q,o.x+ww,P.terrain(o.x+ww,o.z-dd),o.z-dd),fC=project(q,o.x+ww,P.terrain(o.x+ww,o.z+dd),o.z+dd),fD=project(q,o.x-ww,P.terrain(o.x-ww,o.z+dd),o.z+dd);
  shadow(g,q,o,o.w,o.d);
  poly(g,[fA,fB,B,A],col('#8f856d'));poly(g,[fA,fD,D,A],col('#7a7968'));poly(g,[fB,fC,C,B],col('#92866d'));
  // Painter's order: far sides, then face facing camera, then full gabled roof.
  poly(g,[A,D,Dt,At],col(RS.mix(wall,'#6e8679',.26)));poly(g,[B,C,Ct,Bt],col(RS.mix(wall,'#b7a586',.18)));poly(g,[A,B,Bt,At],col(wall));
  poly(g,[At,Bt,R1],col(wall));poly(g,[At,Dt,R2,R1],col(RS.mix(roof,'#715a61',.22)));poly(g,[Bt,Ct,R2,R1],col(roof));
  // Tiny warm windows and doorway on near face, no real infrastructure.
  if(b.scale>2.2){for(const xx of [-.67,.67])poly(g,[corner(xx-.22,.54,-dd-.012),corner(xx+.22,.54,-dd-.012),corner(xx+.22,.95,-dd-.012),corner(xx-.22,.95,-dd-.012)],col('#6c887e'));poly(g,[corner(-.23,.03,-dd-.015),corner(.23,.03,-dd-.015),corner(.23,.72,-dd-.015),corner(-.23,.72,-dd-.015)],col('#9d765c'));}
 }
 function draw(g,k){
  const q=P.at(k.t);st={...q,villageVisible:P.props.filter(o=>o.type==='house').filter(o=>{const a=project(q,o.x,o.y+o.h*.5,o.z);return a.depth>0&&a.x>0&&a.x<720&&a.y>0&&a.y<1280;}).length};
  const d=palette(q);sky(g,k,d);
  // Exact native parallax ridge code and soft fog banks form the distant silhouette.
  for(let i=0;i<6;i++){ridge(g,k,d,i,6,q.z*4.2+q.x*3,(r)=>lerp(495,730,r**1.25)+q.high*90,130);if(i<4)fog(g,k,lerp(520,670,i/4)+q.high*62,110,'#e0d5bc',.18,i*5);}
  const near=Math.floor((q.z+1.5)/3)*3,far=Math.floor((q.z+195)/3)*3;
  let pi=0;while(pi<P.props.length&&P.props[pi].z>far+3)pi++;
  for(let z=far;z>=near;z-=3){groundStrip(g,q,z,z+3);
   while(pi<P.props.length&&P.props[pi].z>=z){const o=P.props[pi++];if(o.z>=q.z+2.2&&o.z<=q.z+198){if(o.type==='tree')tree(g,q,o);else house(g,q,o);}}
  }
  // Far moisture haze only over the horizon, keeping midground river/village sharp.
  g.save();const h=g.createLinearGradient(0,385,0,680);h.addColorStop(0,'rgba(243,221,188,0)');h.addColorStop(.48,'rgba(231,219,194,.12)');h.addColorStop(1,'rgba(231,219,194,0)');g.fillStyle=h;g.fillRect(0,365,720,330);g.restore();
 }
 RS.cues=()=>[];RS.define({scenes:Array(3).fill(draw),transition:'cut',after:(g,k)=>{RS.grain(g,.14,k.t,{fps:24});RS.vignette(g,.26,'5,10,30');},caption(g,k){
  if(k.t<1.7){RS.text(g,'VALE DAS NUVENS',360,145,{font:F,size:38,weight:700,color:'#fff4da',align:'center',shadow:'rgba(10,20,40,.65)',blur:12,dy:3});RS.text(g,'paisagem fictícia',360,180,{font:F,size:23,weight:500,color:'#fff1d8',align:'center',shadow:'rgba(10,20,40,.75)',blur:8,dy:2});}
  if(k.t>8.0){RS.text(g,'UM HORIZONTE SEM FIM',360,160,{font:F,size:29,weight:650,color:'#fff3d9',align:'center',shadow:'rgba(10,20,40,.70)',blur:12,dy:2});}
 }});
 window.nzState=()=>st;
})();