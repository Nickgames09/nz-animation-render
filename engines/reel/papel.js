// A preparação injeta as funções de corte e sombra do pack fixado (licença MIT).
const C={cream:'#fff4dc',red:'#fc6351',navy:'#14183e',blue:'#3158a0',teal:'#32b7af',sun:'#ffce4b'};
const tau=Math.PI*2, sin=Math.sin, cos=Math.cos;
const paper=(g,pts,col,seed=3,z=9)=>sheet(g,cut(pts,2,seed),col,z);
function group(g,x,y,s,a,fn){g.save();g.translate(x,y);g.scale(s,s);g.rotate(a);fn();g.restore()}
function star(g,x,y,r,rot,color=C.sun){
  group(g,x,y,1,rot,()=>{
    const pts=Array.from({length:8},(_,i)=>{
      const v=i*Math.PI/4,d=i%2?r*.32:r;return [d*cos(v),d*sin(v)]
    });paper(g,pts,color,3,6)
  })
}
function mail(g,x,y,s,a,fold=0){
  group(g,x,y,s,a,()=>{
    const h=123-67*fold,w=194-48*fold;
    paper(g,[[-w,-h],[w,-h],[w,h],[-w,h]],'#edb481');
    paper(g,[[-w,-h],[0,h*.55],[w,-h],[w,h],[-w,h]],C.cream);
    paper(g,[[-w,h],[0,-h*.27],[w,h]],'#ffdcac');
    paper(g,[[-w,-h],[0,h*.28],[w,-h]],C.cream,6);
    sheet(g,disc(0,h*.25,32,8),C.red,5); star(g,0,h*.25,17,.18);
  })
}
function bird(g,x,y,s,a,t){
  group(g,x,y,s,a,()=>{
    const v=sin(10*t),lift=-88+99*v;
    paper(g,[[-80,14],[-188,lift-28],[56,-11]],'#edb484',1);
    paper(g,[[-118,0],[-220,-92],[-185,38],[4,89],[118,10]],C.cream,5);
    paper(g,[[0,88],[79,-133],[128,-116],[113,15]],'#ffdc94');
    paper(g,[[112,-112],[182,-76],[115,-72]],C.red);
    sheet(g,disc(95,-94,8,5),C.navy,3,false);
    paper(g,[[-5,82],[-188,lift+18],[46,8]],'#fffef5',6);
    sheet(g,disc(22,37,20,8),C.red,4);
    star(g,22,37,11,.22);
  })
}
function moon(g,x,y,s,smile){
  group(g,x,y,s,0,()=>{
    sheet(g,disc(0,0,155,44,35),'#ffca53',17);
    sheet(g,disc(-7,-7,142,57,42),'#ffe897',6);
    for(const [dx,dy,r] of [[-76,-64,23],[68,-76,29],[87,48,11],[-108,-22,9]])sheet(g,disc(dx,dy,r,44),'#ffd772',3);
    for(const dx of [-50,32]){
      sheet(g,disc(dx,-4,11,7),C.navy,3,false);
      sheet(g,disc(dx-4,-7,3,6),'#fff',0,false);
      sheet(g,disc(dx*1.63,27,15,4),'#ff986d',2)
    }
    if(smile)paper(g,[[-39,30],[15,30],[3,52],[-16,56],[-31,46]],C.navy,7,2);
    else sheet(g,disc(-9,40,9),C.navy,4)
  })
}
function sky(g,k,where){
  const storm=where==='temporal';
  g.fillStyle=storm?'#2d355d':where==='mesa'?'#0b686e':'#142652';g.fillRect(-50,-50,820,1400);
  if(where==='mesa'){
    for(let j=-6;j<13;j++)paper(g,[[j*92,-20],[j*92+85,-20],[j*92+465,1310],[j*92+380,1310]],'#15817f',j+33,3);
    return
  }
  for(let i=0;i<43;i++)star(g,((i*113-k.t*8)%830+830)%830-30,30+i*41%1020,5+4*sin(i+k.t*3),i*.37, i%3?'#81bacc':C.cream);
  if(storm){
    for(let i=0;i<70;i++){
      let y=(i*61+k.t*640)%1530-100,x=(i*147-y*.31+980)%980-70;
      paper(g,[[x,y],[x-18,y+42],[x-14,y+42]],'#7ad2da',4,2)
    }
  }
  for(let j=0;j<3;j++)cloud(g,((j*320-k.t*33)%990+990)%990-135,205+165*(j%2),1+.36*(j%2),j+2,storm?'#535681':'#365a97');
  if(where==='cidade'){
    hill(g,927,104,24,'#346a9b',12);
    for(let i=-2;i<11;i++){
      let x=i*92+25*cos(k.t*.6),y=903+91*sin(37*i);
      paper(g,[[x,y],[x+85,y],[x+85,1312],[x,1312]],i%2?'#294578':'#16637b',i+5);
      paper(g,[[x-8,y],[x+53,y-92],[x+91,y]],i%3?'#ed664d':'#ffa952',i+7);
      for(let h=0;h<4;h++){
        const a=x+14+h%2*36,b=y+17+Math.floor(h/2)*40;
        paper(g,[[a,b],[a+19,b],[a+19,b+23],[a,b+23]],'#ffe284',7,3);
      }
    }
    hill(g,1120,97,93,'#182d54',16);
  }
}

/* Direção NZ: a semente mantém cor, silhueta e ponto de contato entre os planos. */
const gardenColor={sky:'#dce7ce',far:'#a2bc96',mid:'#739d77',dry:'#c08b57',earth:'#87573a',dark:'#5b3d36',yellow:'#ecb94a',green:'#3d8a52',light:'#86b85f',water:'#63b9d5'};
const smooth01=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
function ribbon(g,pts,w,col,seed=8){
  const left=[],right=[];
  for(let i=0;i<pts.length;i++){
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
    const k=w*(1-.65*i/(pts.length-1))/2;
    left.push([pts[i][0]-dy/len*k,pts[i][1]+dx/len*k]);right.push([pts[i][0]+dy/len*k,pts[i][1]-dx/len*k]);
  }
  paper(g,left.concat(right.reverse()),col,seed,4)
}
function ovalPaper(g,x,y,rx,ry,a,col,seed=7,z=5){
  group(g,x,y,1,a,()=>paper(g,Array.from({length:24},(_,i)=>[rx*cos(i*tau/24),ry*sin(i*tau/24)]),col,seed,z))
}
function seedPaper(g,x,y,s,a,open=0){
  group(g,x,y,s,a,()=>{
    ovalPaper(g,-7-open*9,0,55,31,-.25-open*.31,gardenColor.yellow,17,9);
    ovalPaper(g,10+open*12,0,42,21,.2+open*.42,'#ad7336',19,3);
    ribbon(g,[[-32,-3],[-17,-8],[9,-9],[31,-2]],6,'#ffdd8a');
  })
}
function leaf(g,x,y,side,size,a,col){
  if(size<=.02)return;
  group(g,x,y,size,a,()=>{
    const s=side;paper(g,[[0,0],[s*30,-44],[s*105,-82],[s*136,-59],[s*102,-12],[s*40,11]],col,16,7);
    ribbon(g,[[0,0],[s*40,-25],[s*101,-59]],6,'#cfdea2',11);
  })
}
function plant(g,x,y,grow,petal=0,t=0){
  const h=Math.max(3,350*grow),s=sin(t*2)*9*grow,top=[x+s,y-h];
  ribbon(g,[[x,y],[x-15*grow,y-h*.45],[x+9*grow,y-h*.74],top],25,gardenColor.green,5);
  for(const [p,side,col] of [[.43,-1,'#63ab5a'],[.69,1,'#479c5e']]){
    const q=smooth01((grow-p)/.32);
    leaf(g,x+3*grow,y-h*p,side,q,side*.08+sin(t*2+p)*.09+sin(q*Math.PI*2)*.06*(1-q),col)
  }
  if(petal>0){
    for(let i=0;i<9;i++){const a=i*tau/9, q=smooth01((petal-i*.035)/(.72+(8-i)*.035));if(q>.01)ovalPaper(g,top[0]+cos(a)*72*q,top[1]+sin(a)*72*q,53*q,32*q,a+sin(t*2+i)*.03,'#ea805b',i+31,7)}
    ovalPaper(g,top[0],top[1],35*petal,35*petal,0,'#ffd86b',55,7);
    for(let i=0;i<5;i++)ovalPaper(g,top[0]+cos(i*tau/5)*13*petal,top[1]+sin(i*tau/5)*13*petal,3*petal,4*petal,0,'#925c36',i,1)
  }
}
function waterDrop(g,x,y,s){
  group(g,x,y,s,0,()=>{
    paper(g,[[0,-64],[-35,-13],[-42,14],[-35,44],[0,58],[35,44],[42,14],[35,-13]],gardenColor.water,13,9);
    ovalPaper(g,-14,9,8,21,.28,'#d3f4f6',16,2)
  })
}
function gardenBackdrop(g,where){
  const rainy=where==='chuva-jardim',live=where==='terra-viva',cutaway=where==='terra-janela';
  const groundY=758;
  g.fillStyle=rainy?'#a9c5c9':live?'#e3eccb':'#e8dfba';g.fillRect(-50,-50,820,1400);
  ovalPaper(g,570,154,84,84,0,rainy?'#d2dbcf':'#f4ca75',15,4);
  // Camadas contínuas, com relevo e cores próprias para cada etapa do jardim.
  const far=rainy?'#97b3b3':live?'#b2cbb0':'#c7c6a0';
  const middle=rainy?'#799e9c':live?'#82aa79':'#a5b28b';
  hill(g,525,62,62,far,3);hill(g,618,58,64,middle,5);hill(g,706,48,66,rainy?'#638b8c':live?'#5e9670':'#8e9d75',7);
  if(cutaway){
    paper(g,[[-30,groundY],[180,groundY-14],[470,groundY-9],[750,groundY],[750,1350],[-30,1350]],'#865939',60,8);
    paper(g,[[-30,920],[125,899],[265,940],[420,905],[550,918],[750,884],[750,1350],[-30,1350]],'#634039',61,6);
    paper(g,[[-30,1114],[130,1080],[315,1103],[510,1067],[750,1112],[750,1350],[-30,1350]],'#4d3935',62,5);
    for(let i=0;i<22;i++)ovalPaper(g,(i*131)%790-30,797+(i*59)%470,9+i%14,4+i%5,i*.6,i%2?'#b88550':'#5f493a',i,2)
  }else{
    paper(g,[[-50,groundY],[90,groundY-12],[230,groundY+4],[360,groundY-5],[540,groundY-13],[780,groundY],[780,1350],[-50,1350]],live?'#91b978':rainy?'#ae855d':gardenColor.dry,48,9);
    paper(g,[[-40,988],[127,940],[344,974],[534,948],[780,1010],[780,1350],[-40,1350]],live?'#52845d':rainy?'#765b45':'#8f6344',49,10);
    for(let i=0;i<12;i++){const x=(i*113)%770-25,y=811+(i*67)%132;
      ovalPaper(g,x,y,8+i%8,4+i%5,i*.27,live?'#b6d18f':rainy?'#956e51':'#d29b69',i,2)}
    if(!live){
      for(const [x,y,sg] of [[65,816,1],[630,794,-1],[171,878,-1],[542,916,1]])
        ribbon(g,[[x,y],[x+30*sg,y+13],[x+10*sg,y+45],[x+50*sg,y+71]],5,'#79543b');
      // Pequenos tufos/pedras na borda, sem disputar espaço com a semente.
      for(const [x,y,sg] of [[56,743,1],[663,746,-1]]){
        ribbon(g,[[x,y],[x+sg*10,y-45],[x+sg*40,y-65]],8,'#9a844e');
        ovalPaper(g,x+sg*48,y+1,38,12,.12,'#b79364',37,5)
      }
      if(rainy){ovalPaper(g,143,788,77,11,-.06,'#88aeb2',61,2);ovalPaper(g,581,804,70,12,.05,'#779ba7',62,2)}
    }else{
      for(const [x,y] of [[38,742],[100,748],[641,741],[700,747]]){
        leaf(g,x,y,-1,.32,-.23,'#578d5e');leaf(g,x,y,1,.36,.15,'#79ab67')
      }
      for(const [x,y] of [[30,990],[689,1000]]){leaf(g,x,y,1,.62,-.21,'#669857');leaf(g,x,y,-1,.5,.4,'#41784c')}
    }
  }
}
function gardenCachedBackdrop(where){
  // 3x as dimensões lógicas: o macro de até 2,18x mantém nitidez Full HD.
  return RS.cache('nz-jardim-v3-'+where,(g)=>{g.save();g.scale(3,3);gardenBackdrop(g,where);g.restore()},2160,3840);
}
function garden(g,k,where){
  const rainy=where==='chuva-jardim';
  g.drawImage(gardenCachedBackdrop(where),0,0,720,1280);
  for(let j=0;j<2;j++)cloud(g,((j*450-k.t*12)%1080+1080)%1080-135,222+78*j,.94+j*.24,j+31,rainy?'#78999d':'#f6ecd4');
  if(rainy)for(let i=0;i<18;i++){
    const y=(i*97+k.t*475)%1000-80,x=(i*143-y*.19+980)%790-30;
    ribbon(g,[[x,y],[x-13,y+43]],4,'#c5e9e9',i)
  }
}
const easeWindow=(p,a,b)=>smooth01((p-a)/(b-a));
const mixGarden=(a,b,q)=>a+(b-a)*q;
const landedAngle=.25+tau*1.3;
function crack(g,q=1){
  if(q<=0)return;
  ribbon(g,[[354,758],[mixGarden(354,325,q),758+20*q],[mixGarden(354,369,q),758+41*q],[mixGarden(354,335,q),758+71*q]],9,'#5d4031');
}
function seedFalling(p){
  const q=easeWindow(p,.01,.69),settle=easeWindow(p,.69,.94),idle=(1-settle);
  const bounce=p<.69?0:Math.abs(sin(settle*Math.PI*2))*20*idle;
  const flutter=sin(q*Math.PI*2)*20*(1-q);
  return {x:130+230*q+flutter,y:250+474*q-bounce,a:.25+q*tau*1.3+sin(settle*Math.PI*2)*.18*idle}
}
const gardenShots={
  queda(g,k){const {x,y,a}=seedFalling(k.p),q=easeWindow(k.p,.01,.69);
    crack(g,easeWindow(k.p,.58,.94));
    ovalPaper(g,x,752,50*q+8,6+3*q,0,'#a4774f',30,1);seedPaper(g,x,y,.94,a)
  },
  fenda(g,k){const q=easeWindow(k.p,.15,.82);crack(g);
    const wobble=sin(q*Math.PI*2)*.045;
    seedPaper(g,360,724,.94,landedAngle+wobble,.13*q);
    for(let i=0;i<3;i++)ovalPaper(g,327+i*29,755-q*6,6,4,i,'#d8a77a',i,2)
  },
  rega(g,k){const fall=easeWindow(k.p,.06,.58),open=easeWindow(k.p,.49,.94),splash=easeWindow(k.p,.58,.88);
    crack(g);if(k.p>.58)ovalPaper(g,360,751,34+49*splash,8+4*splash,0,'#9a7759',33,2);
    seedPaper(g,360,724,.94,landedAngle,.13+.47*open);
    if(k.p<.58)waterDrop(g,360,238+421*fall,1.02-.12*fall);
    else if(splash<1){for(let i=0;i<7;i++){const a=i*Math.PI/6;ovalPaper(g,360+cos(a)*(24+71*splash),722-sin(a)*52*sin(splash*Math.PI),8*(1-splash)+2,5*(1-splash)+2,a,'#74cce3',i,3)}}
  },
  raizes(g,k){const q=easeWindow(k.p,.06,.79);seedPaper(g,360,724,.94,landedAngle,.6);
    if(q>.015){
      const pts=[[360,751],[360-q,751+59*q],[360-15*q,751+104*q],[360+15*q,751+138*q]];
      ribbon(g,pts,17,'#f4e0b0',8);
      for(const side of [-1,1]){const z=easeWindow(k.p,.31+side*.03,.87);
        if(z>.02)ribbon(g,[[359,751+59*q],[359+side*35*z,751+59*q+24*z],[359+side*71*z,751+59*q+52*z]],9,'#e6c58e',11+side)}
    }
  },
  broto(g,k){const q=easeWindow(k.p,.08,.78),bury=easeWindow(k.p,.66,.98);
    seedPaper(g,360,724+31*bury,.94*(1-.75*bury),landedAngle,.6+.4*q);
    if(q>.01)plant(g,360,730,.7*q,0,k.t)
  },
  flor(g,k){const q=easeWindow(k.p,.04,.71),petal=easeWindow(k.p,.15,.64),bury=easeWindow(k.p,0,.22);
    if(bury<1)seedPaper(g,360,755+15*bury,.235*(1-bury),landedAngle,1);
    plant(g,360,730,.7+.3*q,petal,k.t);
    const s1=easeWindow(k.p,.30,.82),s2=easeWindow(k.p,.40,.89);
    if(s1>.03)plant(g,166,750,.42*s1,.48*easeWindow(k.p,.44,.82),k.t+.6);
    if(s2>.03)plant(g,563,753,.53*s2,.63*easeWindow(k.p,.54,.89),k.t+1);
    for(let i=0;i<3;i++)if(k.p>.5){const d=easeWindow(k.p,.5,.75),y=315+85*sin(i*2+.4*k.t)-25*d;
      ovalPaper(g,190+i*140+18*sin(k.t*.9+i),y,5*d+1,3*d+1,k.t*.2+i,'#f5d785',44+i,1)}
  }
};

function gardenCamera(id,k){
  const q=easeWindow(k.p,.03,.94);
  let s=1,x=360,y=640;
  switch(id){
    case 'queda':s=mixGarden(1.55,2.15,q);x=mixGarden(235,360,q);y=mixGarden(418,680,q);break;
    case 'fenda':{const p=easeWindow(k.p,.40,.98);s=mixGarden(2.15,1.35,p);y=mixGarden(680,570,p);break}
    case 'rega':s=mixGarden(1.35,2.05,q);y=mixGarden(570,700,q);break;
    case 'raizes':s=mixGarden(2.05,2.18,q);y=mixGarden(700,800,q);break;
    case 'broto':s=mixGarden(2.18,1.55,q);y=mixGarden(800,660,q);break;
    case 'flor':s=mixGarden(1.55,1.05,easeWindow(k.p,.06,.82));y=mixGarden(660,630,easeWindow(k.p,.06,.82));break;
  }
  x=Math.max(360/s,Math.min(720-360/s,x));y=Math.max(640/s,Math.min(1280-640/s,y));
  return {s,x,y};
}
function gardenFrame(g,k,b){
  const {s,x,y}=gardenCamera(b.id,k);
  g.save();g.translate(360-s*x,640-s*y);g.scale(s,s);
  garden(g,k,b.fundo);gardenShots[b.id](g,k);g.restore();
}
function gardenTransition(g,A,B,q,k){
  const cut=RS.story.beats.slice(1).reduce((a,b)=>Math.abs(k.t-b.t)<Math.abs(k.t-a.t)?b:a,RS.story.beats[1]);
  // Virada de página só na abertura/fechamento do corte subterrâneo; nas
  // demais cenas o enquadramento casado e a dissolução preservam o objeto.
  if(cut.id==='raizes'||cut.id==='broto')RS.TRANS.page(g,A,B,q,k);
  else RS.TRANS.fade(g,A,B,q,k);
}

const shots={
  ...gardenShots,
  carta(g,k){mail(g,355,555+29*sin(k.u*5),1.28+.13*k.p,-.09+.22*k.p);
    for(let i=0;i<5;i++)star(g,124+i*118,300+24*sin(i+k.u*6),16,k.u)
  },
  dobra(g,k){let q=RS.seg(k.p,.12,.82,'io');
    if(q<.55)mail(g,360,543,1.36-.42*q,q*.97,q);
    else bird(g,359,548,1+q*.32,(1-q)*1.06,k.t);
    for(let j=0;j<8;j++)star(g,360+(235+32*q)*sin(j*tau/8),550+(234+32*q)*cos(j*tau/8),6+14*sin(q*Math.PI),k.t)
  },
  asas(g,k){bird(g,193+340*k.p,667-250*k.p+32*sin(k.t*7),.91+.25*k.p,-.16,k.t)},
  chuva(g,k){bird(g,320+95*sin(6*k.p),448+213*sin(3.1*k.p),1.02,.26*cos(5*k.p),k.t);
    cloud(g,632-36*k.p,787,1.5,56,'#596994')},
  lua(g,k){const q=RS.seg(k.p,.12,.82,'io');moon(g,430,423,1.16+.24*k.p,q>.71);
    if(q<.77)bird(g,142+220*q,829-207*q,.72,-.29,k.t);
    else mail(g,350,711-28*q,.8,.14)},
  estrela(g,k){moon(g,359,356,.97-.3*k.p,true);
    for(let j=0;j<12;j++){
      const q=RS.seg(k.p,0,.68+j*.027,'io'),a=j*.54;
      star(g,360+(64+236*q)*sin(a),408+237*q+q*186*cos(a),11+21*q,k.t+j);
    }
    mail(g,357,640+91*k.p,.7,-.13)
  }
};
const gardenMode=RS.story.beats.every(b=>Object.hasOwn(gardenShots,b.id));
RS.define({
  step:gardenMode?15:12,scenes:RS.story.beats.map(b=>{
    if(!Object.hasOwn(shots,b.id))throw Error('Cena sem direção artística');
    return (g,k)=>{if(Object.hasOwn(gardenShots,b.id))gardenFrame(g,k,b);else {sky(g,k,b.fundo);shots[b.id](g,k)}}
  }),
  after:(g,k)=>{RS.grain(g,.16,0,{blend:'multiply',scale:1.4});RS.grain(g,.08,.3,{blend:'screen'})},
  transition:gardenMode?gardenTransition:'tear',transDur:gardenMode ? .56 : .26,
  caption:{font:'sans-serif',size:gardenMode?42:47,weight:800,x:344,y:gardenMode?1050:942,color:'#fffbee',hi:'#ffdc3d',
    stroke:'#151833',sw:8,maxw:gardenMode?625:540,upper:true,space:gardenMode?10:15,pop:true}
});
