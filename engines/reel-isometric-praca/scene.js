  // One continuous miniature neighbourhood, drawn with the original native style projection/three-tone shapes.
  const ST=NZISO.stateAt;
  const base='#8fd6a4', road='#666d8d', paving='#e2ccad', dark='#4a4c78', accent='#f0524f';
  const R=(x,y,w,d,z,c)=>({x,y,w,d,z,c});
  const patch=(g,x,y,w,d,z,c)=>poly(g,[iso(x,y,z),iso(x+w,y,z),iso(x+w,y+d,z),iso(x,y+d,z)],c);
  const queue=[];
  const add=(x,y,w,d,fn)=>queue.push({depth:x+y+w+d,fn});
  function building(g,x,y,w,d,h,c){
    shadow(g,x+w/2,y+d/2,0,Math.min(w,d)*.68,.14);
    block(g,x,y,0,w,d,h,c);block(g,x-.07,y-.07,h,w+.14,d+.14,.15,'#f3f1fa');
    block(g,x+.15,y+.14,h+.15,w-.30,d-.28,.10,dark);
    // Symmetric windows on the two visible faces and front door, all projected in native 30°.
    for(let i=0;i<2;i++)for(let z=.58;z<h-.35;z+=.68){
      block(g,x+.18+i*(w-.6)/2,y+d,z,.34,.028,.38,'#4f8ef0');
      block(g,x+w,y+.20+i*(d-.53)/2,z,.027,.34,.38,'#7195af');
    }
    block(g,x+w*.50-.19,y+d,0,.38,.06,.66,'#4a4c78');
    block(g,x+w*.50-.28,y+d-.02,.72,.56,.25,.10,'#ffb03a');
    block(g,x+.22,y+.21,h+.25,.25,.25,.24,'#b9bddb');
  }
  function bench(g,x,y,q){
    if(q<=0)return;shadow(g,x+.43,y+.19,0,.45,.13);
    for(const dx of [.08,.70]) block(g,x+dx,y+.04,0,.09,.30,.18*q,dark);
    block(g,x,y,.18*q,.88,.4,.12*q,'#d59f71');
    block(g,x+.03,y+.02,.30*q,.82,.09,.27*q,'#d59f71');
  }
  function plant(g,x,y,q,c){if(q<=0)return;shadow(g,x,y,0,.32,.12);block(g,x-.27,y-.27,0,.54,.54,.17*q,'#f1d9b2');
    for(let i=0;i<4;i++){const a=i*Math.PI/2,p=iso(x+.17*Math.cos(a),y+.17*Math.sin(a),.17*q+.24*q);ball(g,p[0],p[1],6.5*q,c);}
  }
  function fountain(g,x,y,q,t){
    if(q<=0)return;shadow(g,x+.60,y+.60,0,.85,.18);
    block(g,x,y,0,1.18,1.18,.15*q,'#b9bddb');
    block(g,x+.10,y+.10,.15*q,.98,.98,.07*q,'#4f8ef0');
    block(g,x+.46,y+.46,.23*q,.25,.25,.42*q,'#f3f1fa');
    const p=iso(x+.59,y+.59,.66*q);
    for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;const phase=(t*1.25+i*.25)%1;
      let j=iso(x+.59+.30*Math.cos(a)*phase,y+.59+.30*Math.sin(a)*phase,.67*q+Math.sin(Math.PI*phase)*.37*q);
      g.strokeStyle='rgba(114,185,241,.80)';g.lineWidth=2.1*q;g.beginPath();g.moveTo(p[0],p[1]);g.quadraticCurveTo((p[0]+j[0])/2,Math.min(p[1],j[1])-8*q,j[0],j[1]);g.stroke();
      RS.disc(g,j[0],j[1],2.1*q,'#e4f6ff');
    }
    for(let i=0;i<2;i++){const r=(t*.9+i*.5)%1,center=iso(x+.59,y+.59,.23*q);g.save();g.strokeStyle='rgba(255,255,255,'+(.40*(1-r))+')';g.lineWidth=1.3;g.beginPath();g.ellipse(center[0],center[1],(.17+r*.75)*15*q,(.17+r*.75)*8*q,0,0,7);g.stroke();g.restore();}
  }
  // Native 30° projection; rotating tyre geometry sits on the actual road plane, spokes derive from travel.
  function wheel(g,x,y,z,r,angle){
    const circle=(r,n=24)=>Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n;return iso(x+Math.cos(a)*r,y,z+Math.sin(a)*r);});
    poly(g,circle(r),'#2d2b5c');poly(g,circle(r*.60),'#b9bddb');
    const p=iso(x,y+.002,z);
    g.strokeStyle='#4a4c78';g.lineWidth=1.5;g.lineCap='round';
    for(let i=0;i<4;i++){const a=angle+i*Math.PI/2,e=iso(x+r*.53*Math.cos(a),y+.002,z+r*.53*Math.sin(a));g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(e[0],e[1]);g.stroke();}
    RS.disc(g,p[0],p[1],1.8,'#f3f1fa');
  }
  function bus(g,v){
    const {x,y,z,door,wheelZ,radius,wheelAngle}=v;
    shadow(g,x+.88,y+.36,z,.87,.17);
    // Curb-side door is at the plaza side (small y), NOT facing traffic. Aperture and sliding leaf are on the far face.
    block(g,x,y,z+.14,1.80,.88,.06,'#4a4c78');
    block(g,x,y,z+.20,1.28,.08,.65,'#4f8ef0');block(g,x+1.64,y,z+.20,.16,.08,.65,'#4f8ef0');
    block(g,x+1.28,y+.012,z+.20,.36,.06,.64,'#263b58');
    block(g,x+1.28-door*.32,y-.015,z+.20,.36,.08,.64,'#5e95e1');
    // Main body is set behind the door gap, roof continuous.
    block(g,x,y+.08,z+.20,1.80,.80,.65,'#4f8ef0');block(g,x+.06,y+.05,z+.85,1.68,.78,.10,'#f3f1fa');
    for(let i=0;i<5;i++)block(g,x+.10+i*.31,y+.885,z+.49,.24,.022,.25,'#304b6b');
    block(g,x+1.80,y+.09,z+.47,.025,.67,.31,'#304b6b');block(g,x+1.81,y+.08,z+.26,.021,.12,.095,'#ffd257');block(g,x+1.81,y+.69,z+.26,.021,.12,.095,'#ffd257');
    block(g,x+.07,y+.88,z+.79,1.52,.025,.07,'#ffd257');
    // Arrival light changes only on brake/stop. Animated door is physically at curb and occluded from this angle.
    block(g,x+1.825,y+.36,z+.82,.025,.18,.045,v.speed<1e-6&&door>0?'#8fd6a4':v.brake?'#ffb03a':'#4a4c78');
    for(const dx of [.24,1.36])wheel(g,x+dx,y+.895,wheelZ,radius,wheelAngle);
  }
  function gardenTruck(g,x,y,t){
    shadow(g,x+.70,y+.30,0,.70,.19);
    for(const dx of [.20,1.08])block(g,x+dx,y+.50,0,.23,.145,.26,'#2d2b5c');
    block(g,x,y,.12,1.45,.62,.23,'#d28a55');
    block(g,x,y,.35,.49,.62,.46,'#ffb03a');
    block(g,x-.012,y+.10,.48,.023,.43,.24,'#304b6b');
    block(g,x+.10,y+.63,.49,.28,.022,.19,'#304b6b');
    block(g,x+.49,y,.35,.91,.10,.18,'#9a7456');block(g,x+.49,y+.52,.35,.91,.10,.18,'#9a7456');
    block(g,x+1.32,y+.1,.35,.13,.42,.19,'#9a7456');
    for(let i=0;i<3;i++){const xx=x+.64+i*.26;block(g,xx,y+.16,.36,.21,.30,.19,'#98715c');block(g,xx+.035,y+.20,.55,.14,.20,.23,'#4fb583');}
  }
  function limb(g,a,b,c,w){
    const A=iso(...a),B=iso(...b);g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1]);g.stroke();
  }
  function citizen(g,p,c){
    const {x,y,z,feet,bob,armNear,armFar}=p;
    shadow(g,x,y,z,.14,.14);
    // Hip -> knee -> ankle are continuous; stance world foot is locked, swing foot follows a raised arc.
    for(let i=0;i<2;i++){
      const f=feet[i],side=i?1:-1;
      const hip=[x,y+.063*side,z+.235+bob],knee=[(x+f.x)*.5+.035,f.y,z+.125+(f.z-z)*.5],ankle=[f.x,f.y,f.z+.06];
      limb(g,hip,knee,'#4a4c78',4.3);limb(g,knee,ankle,'#4a4c78',4.0);
      block(g,f.x-.054,f.y-.046,f.z,.108,.092,.063,'#33355e');
    }
    const drawArm=(side,angle)=>{
      const sh=[x,y+side*.127,z+.43+bob],el=[x+.13*Math.sin(angle),y+side*.16,z+.43+bob-.13*Math.cos(angle)];
      const theta=angle+.27,w=[el[0]+.12*Math.sin(theta),el[1],el[2]-.12*Math.cos(theta)];
      limb(g,sh,el,c,4.0);limb(g,el,w,'#d8a586',3.25);const W=iso(...w);RS.disc(g,W[0],W[1],2.0,'#d8a586');
    };
    drawArm(-1,armFar);
    block(g,x-.13,y-.10,z+.22+bob,.26,.20,.27,c);
    drawArm(1,armNear);
    const h=iso(x,y,z+.575+bob);ball(g,h[0],h[1],5.1,'#d8a586');
  }
  const Z=0.012;
  function world(g,k){
    const t=k.t,s=ST(t);
    bg('#d6dcff','#f7e9ff')(g);
    g.save();slab(g,{...k,u:0.55},base,'#8d6a9c',9.4);
    patch(g,-4.62,2.72,9.24,1.82,Z,road);patch(g,-4.62,2.52,9.24,.20,Z,paving);
    for(let i=0;i<7;i++)patch(g,-4.25+1.38*i,3.58,.62,.06,.018,'#f6e4af');
    for(let i=0;i<5;i++)patch(g,2.42,2.82+i*.27,.48,.125,.024,'#f3f1fa');
    // Two houses and a storefront already present; no construction pop-in from scene transitions.
    patch(g,-4.43,-4.43,3.08,2.93,.032,'#d2c4b9');patch(g,-.91,-4.43,2.56,2.93,.032,'#d2c4b9');
    patch(g,2.0,-4.43,2.42,2.93,.032,'#d2c4b9');
    // Empty dirt lot becomes a plaza through continuous in-plane growth, grass, fountain, furniture and trees.
    patch(g,-4.35,-1.35,8.72,3.56,.025,'#d0b29e');
    // Build a visibly animated raised chain of individual paving stones rather than a changing flat colour.
    // Each rises from the lot, then settles at the common grade. Tiles never overlap.
    for(let i=0;i<10;i++){
      const q=NZISO.grow(t,.16+i*.11,.65+i*.11);
      const rise=.76*Math.sin(Math.PI*q),w=.847,h=.085+.10*Math.sin(Math.PI*q);
      if(q>0)block(g,-4.35+i*.872,1.80,.025+rise,w,.41*q,h,paving);
    }
    for(let i=0;i<5;i++){
      const q=NZISO.grow(t,.76+i*.13,1.34+i*.13);
      const rise=.80*Math.sin(Math.PI*q),d=.64;
      if(q>0)block(g,-.36,-1.35+i*.63,.026+rise,.72*q,d-.025,.085+.11*Math.sin(Math.PI*q),paving);
    }
    if(s.lawn>0){patch(g,-4.21,-1.18,3.72*s.lawn,2.78,.043,'#8fd6a4');patch(g,.50,-1.18,3.72*s.lawn,2.78,.043,'#8fd6a4');}
    queue.length=0;
    add(-4.18,-4.12,2.52,2.28,()=>building(g,-4.18,-4.12,2.52,2.28,2.40,'#e0ac93'));
    add(-.70,-4.12,2.14,2.27,()=>building(g,-.70,-4.12,2.14,2.27,3.12,'#a7a9d2'));
    add(2.24,-4.12,1.93,2.27,()=>building(g,2.24,-4.12,1.93,2.27,1.89,'#f4cb90'));
    for(const [i,x,y] of [[0,-3.56,-.88],[1,3.76,-.86],[2,-3.57,1.18],[3,3.73,1.18]]){
      const q=NZISO.grow(t,2.55+i*.34,3.25+i*.34);
      if(q>0)add(x-.50,y-.50,1,1,()=>tree(g,x,y,q,1.75-i*.09));
    }
    for(const [i,x,y] of [[0,-2.50,-.70],[1,2.55,-.70],[2,-2.56,1.24],[3,2.60,1.22]]){
      const q=NZISO.grow(t,2.75+i*.28,3.4+i*.28);
      if(q>0)add(x-.3,y-.3,.6,.6,()=>plant(g,x,y,q,i%2?'#f0a6c8':'#4fb583'));
    }
    add(-1.90,-.38,1.18,1.18,()=>fountain(g,-1.90,-.38,s.fountain,t));
    add(.72,.90,.88,.4,()=>bench(g,.72,.90,s.benches));add(-3.06,.25,.88,.4,()=>bench(g,-3.06,.25,s.benches));
    // Stop pole and shelter are raised from the sidewalk. Bus translates smoothly along X at constant roadway Y.
    const q=NZISO.grow(t,3.4,4.2);
    if(q>0)add(2.15,2.16,1.12,.31,()=>{block(g,2.15,2.16,0,.09,.09,.90*q,dark);block(g,3.18,2.16,0,.09,.09,.90*q,dark);block(g,2.10,2.10,.90*q,1.25,.41,.12*q,'#ffb03a');block(g,2.25,2.17,.11*q,.80,.15,.12*q,'#f3f1fa');});
    add(s.truck,3.80,1.45,.62,()=>gardenTruck(g,s.truck,3.80,t));
    if(t>=NZISO.BUS_START)add(s.vehicle.x,s.vehicle.y,1.8,.88,()=>bus(g,s.vehicle));
    if(t>=4.3){
      const p=s.passenger,gr=s.gardener;
      add(p.x-.2,p.y-.18,.4,.36,()=>citizen(g,p,accent));
      add(gr.x-.2,gr.y-.18,.4,.36,()=>citizen(g,gr,'#ffb03a'));
    }
    window.NZ_PHYSICS_LAST=NZISO.traceFrame(t,s);
    queue.sort((a,b)=>a.depth-b.depth).forEach(o=>o.fn());
    g.restore();
  }
  RS.define({scenes:[world],caption:(g,k)=>{
    text(g,'PRAÇA DO BAIRRO',360,135,{font:F,weight:900,size:48,align:'center',color:dark});
    text(g,'Uma pequena transformação',360,192,{font:F,weight:600,size:27,align:'center',color:'#666d8d'});
    const line=k.t<2.2?'Chegam os materiais do jardim':k.t<4.3?'Verde, sombra e descanso':k.t<NZISO.BUS_STOP?'O ônibus está chegando':'Chegou! O bairro ganhou vida';
    const a=.95;g.fillStyle='rgba(58,58,120,'+a+')';g.beginPath();g.roundRect(57,1081,606,76,18);g.fill();
    text(g,line,360,1130,{font:F,weight:800,size:32,align:'center',color:'#ffffff'});
  }});
