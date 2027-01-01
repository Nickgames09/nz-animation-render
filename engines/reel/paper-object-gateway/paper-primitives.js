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

