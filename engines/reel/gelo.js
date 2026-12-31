// NZ: curiosidade original de ciência, colagem editorial sem marca, mídias ou porcentagens.
// art / strip / board / burst são funções genéricas MIT do pack pinado.
const ids=['pergunta','massa','rede','volume','densidade','flutua'];
if(RS.story.beats.map(b=>b.id).join('|')!==ids.join('|'))throw Error('Planos do gelo divergentes');

const AQUA='#76c8e6',DEEP='#287aa7',PALE='#d7f0ef',ICE='#a5dce6',BLUE='#2f6bd6',INK='#16233f';
// Seis moléculas esquemáticas, todas da mesma forma e tamanho.
var liquidPositions=[[60,84],[115,70],[170,99],[68,144],[127,133],[167,192]];
var icePositions=[[121,32],[192,74],[192,158],[121,201],[50,158],[50,74]];
var volumeLiquid={w:128,h:158};
var volumeSolid={w:180,h:216};
var floatSpec={tankLeft:17,tankRight:443,tankTop:24,tankBottom:421,waterY:155,cubeTop:131,cubeH:204,cubeW:180};

function mol(g,x,y,s=1){
  // Tríade ilustrativa H2O, desenho próprio. Não representa escala/ângulos reais.
  const r=12*s;
  disc(g,x-10*s,y+9*s,8*s,N);disc(g,x+10*s,y+9*s,8*s,N);
  disc(g,x-10*s,y+9*s,6.5*s,W);disc(g,x+10*s,y+9*s,6.5*s,W);
  disc(g,x,y,r+1.5*s,N);disc(g,x,y,r,BLUE);disc(g,x-3*s,y-4*s,3*s,AQUA)
}
function shape(g,pts,col){g.fillStyle=col;g.fill(RS.poly(pts))}
function boxRect(g,x,y,w,h,fill){g.fillStyle=fill;g.fillRect(x,y,w,h);g.strokeStyle=N;g.lineWidth=5;g.strokeRect(x+2.5,y+2.5,w-5,h-5)}
function dash(g,pts){g.save();g.strokeStyle='#6f9fae';g.lineWidth=4;g.setLineDash([9,7]);g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.restore()}
function molCard(solid){
 return art(242,252,(g,w,h)=>{
   g.fillStyle=W;g.fillRect(0,0,w,h);
   if(solid){boxRect(g,25,10,191,226,PALE);const p=icePositions.map(([x,y])=>[x,y+10]);dash(g,[...p,p[0]]);for(const [x,y] of p)mol(g,x,y,.88)}
   else{boxRect(g,36,38,171,182,'#a9dce9');for(const [x,y] of liquidPositions)mol(g,x,y,.88)}
 },{dots:false,b:9})
}
function latticeCard(){
 return art(398,350,(g,w,h)=>{
   g.fillStyle=PALE;g.fillRect(0,0,w,h);g.strokeStyle=N;g.lineWidth=5;g.strokeRect(3,3,w-6,h-6);
   const p=icePositions.map(([x,y])=>[(x-121)*1.77+199,(y-116.5)*1.62+175]);
   dash(g,[...p,p[0]]);
   for(const [x,y] of p)mol(g,x,y,1.24);
   // Centro aberto, sem novas moléculas; o círculo é um destaque gráfico.
   g.save();g.strokeStyle=COL.orange;g.lineWidth=5;g.setLineDash([12,8]);g.beginPath();g.arc(199,175,44,0,Math.PI*2);g.stroke();g.restore()
 },{dots:false,b:10})
}
function volumeCard(solid){
 const sp=solid?volumeSolid:volumeLiquid;
 return art(solid?246:202,solid?280:254,(g,w,h)=>{
   const dx=30,dy=23,x=(w-sp.w-dx)/2,y=(h-sp.h-dy)/2+dy;
   shape(g,[[x,y],[x+dx,y-dy],[x+sp.w+dx,y-dy],[x+sp.w,y]],PALE);
   shape(g,[[x+sp.w,y],[x+sp.w+dx,y-dy],[x+sp.w+dx,y+sp.h-dy],[x+sp.w,y+sp.h]],solid?DEEP:'#327fa4');
   boxRect(g,x,y,sp.w,sp.h,solid?ICE:AQUA);
   // Ícones de massa iguais mesmo nos desenhos de volumes distintos.
   const xx=solid?[.26,.50,.74]:[.24,.50,.76],yy=solid?[.25,.74]:[.33,.66];
   for(const fy of yy)for(const fx of xx)mol(g,x+sp.w*fx,y+sp.h*fy,.65);
   g.strokeStyle=W;g.lineWidth=4;g.beginPath();g.moveTo(x+12,y+10);g.lineTo(x+sp.w-12,y+10);g.stroke()
 },{dots:false,b:9})
}
function tankCard(){
 const f=floatSpec,x=230-f.cubeW/2,y=f.cubeTop,w=f.cubeW,h=f.cubeH;
 return art(460,452,(g)=>{
   g.fillStyle=W;g.fillRect(0,0,460,452);boxRect(g,f.tankLeft,f.tankTop,f.tankRight-f.tankLeft,f.tankBottom-f.tankTop,'#e9f5f3');
   g.fillStyle=AQUA;g.fillRect(f.tankLeft+5,f.waterY,f.tankRight-f.tankLeft-10,f.tankBottom-f.waterY-4);
   g.fillStyle='#61bbdf';g.fillRect(f.tankLeft+5,f.waterY+92,f.tankRight-f.tankLeft-10,f.tankBottom-f.waterY-96);
   // Cubo comum de gelo, não porção numérica: linha da água corta a face
   // perto do topo e o cubo não toca o fundo; diagrama ilustrativo.
   shape(g,[[x,y],[x+22,y-18],[x+w+22,y-18],[x+w,y]],W);
   shape(g,[[x+w,y],[x+w+22,y-18],[x+w+22,y+h-18],[x+w,y+h]],DEEP);
   boxRect(g,x,y,w,h,PALE);g.fillStyle=ICE;g.fillRect(x+w-45,y+7,37,h-14);
   g.fillStyle=W;g.fillRect(x+13,y+14,10,65);g.fillRect(x+13,y+14,42,8);
   // Sobreposição da água SOBRE a porção imersa — não esconde a linha.
   g.fillStyle='rgba(41,139,199,.42)';g.fillRect(f.tankLeft+5,f.waterY,f.tankRight-f.tankLeft-10,f.tankBottom-f.waterY-4);
   g.strokeStyle=W;g.lineWidth=7;g.beginPath();g.moveTo(f.tankLeft+7,f.waterY);g.lineTo(f.tankRight-7,f.waterY);g.stroke();
   g.strokeStyle=DEEP;g.lineWidth=3;g.beginPath();g.moveTo(f.tankLeft+8,f.waterY+7);g.lineTo(f.tankRight-8,f.waterY+7);g.stroke();
   for(const [a,b,wid] of [[35,188,40],[358,202,55],[48,340,52],[336,369,59]]){g.fillStyle='rgba(255,255,255,.45)';g.fillRect(a,b,wid,4)}
   g.strokeStyle=N;g.lineWidth=5;g.strokeRect(f.tankLeft+2.5,f.tankTop+2.5,f.tankRight-f.tankLeft-5,f.tankBottom-f.tankTop-5)
 },{dots:false,b:10})
}
function arrowArt(w,h,down=false){
 return art(w,h,(g)=>{const m=w/2;
   if(down)shape(g,[[m-18,5],[m+18,5],[m+18,h*.55],[w-2,h*.55],[m,h-1],[2,h*.55],[m-18,h*.55]],COL.red);
   else shape(g,[[4,h*.34],[w*.57,h*.34],[w*.57,5],[w-4,h*.50],[w*.57,h-5],[w*.57,h*.66],[4,h*.66]],COL.red)
 },{dots:true,b:7})
}
function label(n,str,size,bg,fg){A[n]=strip(str,size,bg,fg,str.length)}
const layouts=[];
function staged(color,list){layouts.push(list);return board(color,list)}
function initGelo(){
 A.copo=tankCard();A.liquid=molCard(false);A.ice=molCard(true);A.lattice=latticeCard();
 A.volL=volumeCard(false);A.volS=volumeCard(true);
 A.arrow=arrowArt(56,50,false);A.down=arrowArt(94,156,true);
 A.divider=art(270,16,(g,w,h)=>{g.fillStyle=N;g.fillRect(0,0,w,h)},{dots:false,b:6});
 for(const a of [
 ['q1','POR QUE O GELO',42,W,N],['q2','FLUTUA?',64,COL.red,W],
 ['mass','MESMA MASSA',53,W,N],['liq','LÍQUIDA',34,N,W],['sol','SÓLIDA',34,COL.blue,W],
 ['schema','ESQUEMA',28,W,N],['freeze','AO CONGELAR',31,W,N],['open','REDE ABERTA',55,N,W],['volume','MAIS VOLUME',52,W,N],
 ['den','DENSIDADE =',48,W,N],['m','MASSA',55,N,W],['v','VOLUME',55,COL.yellow,N],
 ['end','GELO FLUTUA',56,COL.red,W],['low','MENOS DENSO',40,W,N],['water','ÁGUA',29,COL.blue,W]
 ])label(...a);
 for(const list of layouts)for(const [name,x,y] of list){
  if(name==='*')continue;const img=A[name];
  if(!img||x-img.width/2<0||x+img.width/2>720||y-img.height/2<65||y+img.height/2>955)throw Error('Peça editorial fora da área de leitura: '+name);
 }
}
RS.define({
 step:30,init:initGelo,
 scenes:[
 staged(COL.blue,[['q1',340,175,-.05,'slap',-.06],['q2',388,263,.035,'slap',.10],['copo',360,600,0,'drop',.02],['water',510,735,.015,'pop',.42]]),
 staged(COL.orange,[['mass',360,222,-.025,'slap',-.02],['liquid',190,560,-.02,'flyL',.08],['ice',530,560,.02,'flyR',.15],['liq',190,758,-.03,'slap',.31],['sol',530,758,.03,'slap',.36],['schema',360,865,0,'pop',.45]]),
 staged(COL.yellow,[['open',360,202,-.025,'slap',-.02],['freeze',360,301,0,'slap',.14],['lattice',360,551,0,'drop',.11],['schema',360,828,-.03,'pop',.40]]),
 staged(COL.teal,[['volume',360,202,-.03,'slap',-.03],['schema',360,302,0,'pop',.05],['volL',182,535,-.015,'flyL',.06],['volS',538,535,.015,'flyR',.14],['arrow',360,550,0,'pop',.31,(k)=>({scale:.85})],['liq',182,748,0,'slap',.30],['sol',538,748,0,'slap',.34],['mass',365,872,0,'slap',.43,(k)=>({scale:.72})]]),
 staged(COL.red,[['den',360,226,-.03,'slap',-.04],['m',305,408,-.025,'drop',.06],['divider',305,502,0,'flyL',.15],['v',305,594,.02,'rise',.18],['down',570,566,.025,'pop',.35],['low',360,827,0,'slap',.48]]),
 staged(COL.night,[['end',360,210,-.02,'slap',-.04],burst(360,476,.07,COL.yellow),['copo',360,571,0,'drop',.05],['water',510,704,.01,'pop',.34],['low',360,875,0,'slap',.45]])
 ],
 transition:'whip',transDur:.24,
 caption:{font:'Arial, Helvetica, sans-serif',size:43,weight:800,y:1040,color:N,hi:W,hiBox:{fill:COL.red,px:8,r:3},box:{fill:W,r:3,px:21,py:12,shadow:'rgba(10,16,34,.38)',dy:8,dx:5,blur:7},rot:-.01,maxw:600}
});
