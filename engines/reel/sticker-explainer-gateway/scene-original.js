// Original sticker art and continuous motions; native make/stick/bend/note.
const ids=['preparar','mapa','garrafa','lanterna','fechar','pronto'];
if(RS.story.beats.map(b=>b.id).join('|')!==ids.join('|'))throw Error('IDs');
const smooth=x=>x*x*(3-2*x),ph=(t,a,b)=>smooth(clamp((t-a)/(b-a)));
const fill=(g,p,c,st=INK,lw=5)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=c;g.fill();if(st){g.strokeStyle=st;g.lineWidth=lw;g.stroke();}};
const o=(g,x,y,rx,ry,c,st=INK,lw=5)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=c;g.fill();if(st){g.strokeStyle=st;g.lineWidth=lw;g.stroke();}};
const rect=(g,x,y,w,h,r,c)=>{rr(g,x,y,w,h,r,c,INK,5);};
const art={};
function init(){
 art.frog=make(180,153,(g)=>{o(g,90,93,79,56,C.green);o(g,36,36,29,34,C.green);o(g,142,36,29,34,C.green);o(g,36,36,17,20,'#fff');o(g,142,36,17,20,'#fff');o(g,40,37,7,11,INK,null);o(g,138,37,7,11,INK,null);o(g,48,99,14,9,'#ff9d95',null);o(g,132,99,14,9,'#ff9d95',null);g.beginPath();g.moveTo(67,100);g.quadraticCurveTo(90,123,114,100);g.strokeStyle=INK;g.lineWidth=5;g.stroke();});
 art.map=make(135,110,(g)=>{fill(g,[[7,19],[49,4],[89,20],[128,4],[128,90],[89,107],[49,90],[7,105]],'#fff0a9');RS.line(g,[[49,4],[49,90]],INK,4);RS.line(g,[[89,20],[89,107]],INK,4);RS.line(g,[[20,75],[38,55],[65,67],[98,40],[115,53]],C.green,7,[8,5]);o(g,112,52,7,7,C.red);});
 art.bottle=make(91,142,(g)=>{rect(g,15,29,61,106,22,C.blue);rect(g,24,7,43,24,6,INK);rect(g,23,65,46,33,8,'#dbf5ff');o(g,47,82,9,11,C.blue,null);});
 art.torch=make(125,115,(g)=>{g.save();g.translate(13,93);g.rotate(-.72);rect(g,0,-22,76,42,10,C.purple);fill(g,[[75,-30],[110,-36],[110,36],[75,29]],C.yellow);o(g,110,0,9,35,'#fff3a2');rect(g,25,-15,22,11,3,C.red);g.restore();});
 art.bag=make(300,235,(g)=>{rect(g,115,3,70,25,12,INK);rect(g,22,30,257,197,38,C.blue);o(g,151,44,107,28,INK);rect(g,69,130,162,75,20,'#4ee0d6');rect(g,123,151,54,23,8,C.yellow);});
 art.flap=make(250,103,(g)=>{fill(g,[[7,10],[243,10],[228,65],[164,89],[86,89],[22,65]],C.blue);rect(g,113,61,24,35,8,C.yellow);rect(g,110,70,30,17,5,INK);});
 art.done=make(232,91,(g)=>{rect(g,4,4,224,83,26,C.green);text(g,'PRONTO!',116,46,{size:43,weight:900,align:'center',color:INK,font:'Arial, sans-serif'});});
}
const keys=['map','bottle','torch'],xs=[120,360,600],starts=[1.75,3.35,4.95];
function pose(t){const settle=ph(t,6.45,7.85),lift=ph(t,8.05,9.58),bagY=804-20*settle-58*lift;
return {bagY,settle,lift,items:starts.map((a,i)=>{let q=ph(t,a,a+1.37),down=ph(t,a,a+(i===1?1.12:.48)),across=ph(t,a+.48,a+1.12),hide=ph(t,a+1.12,a+1.37);return {x:lerp(xs[i],360,across),y:lerp(475,bagY-141,down)+33*hide,scale:.98*(1-.85*hide),alpha:1-hide,q};})};}
function frame(g,k){const t=k.t,p=pose(t),z=1+.02*ph(t,0,6.4)+.035*p.lift;g.fillStyle='#f2ecfe';g.fillRect(0,0,720,1280);
g.save();g.translate(360,665);g.scale(z,z);g.translate(-360,-665);
for(let y=90;y<1100;y+=32)for(let x=18;x<720;x+=32)disc(g,x,y,2.15,'#c7b8e4');
const K={t,u:t};stick(g,K,-.3,art.frog,145,270,{scale:1.03,rot:-.04+.04*Math.sin(t*1.8)});
text(g,'CHECKLIST',432,192,{size:35,weight:900,align:'center',color:INK,font:'Arial, sans-serif'});
const labels=['MAPA','ÁGUA','LUZ'];for(let i=0;i<3;i++){let y=248+i*53,a=ph(t,starts[i]+1.12,starts[i]+1.4);rr(g,300,y-18,29,29,7,'#fff',INK,3);if(a>0){let pts=[[305,y-3],[312,y+5],[323,y-11]];const q=RS.bez(pts,a);RS.line(g,[pts[0],[q.x,q.y]],C.green,6);if(a>.8)RS.line(g,pts,C.green,6);}text(g,labels[i],350,y,{size:28,weight:900,color:INK,font:'Arial, sans-serif'});}
if(t>.89&&t<1.75){g.save();g.globalAlpha=1-ph(t,1.48,1.75);bend(g,K,.89,166,535,225,600,280,655,C.purple);g.restore();}
RS.put(g,art.bag,360,p.bagY,{scale:1.11,shadow:['rgba(40,36,70,.25)',3,12,9]});
for(let i=0;i<3;i++){const v=p.items[i];if(t<starts[i])stick(g,K,.17+i*.25,art[keys[i]],v.x,v.y,{scale:.98,rot:.025*(i-1)});else if(v.alpha>.01)RS.put(g,art[keys[i]],v.x,v.y,{scale:v.scale,alpha:v.alpha,rot:.12*Math.sin(v.q*Math.PI)*(i-1),shadow:['rgba(40,36,70,.25)',3,12,9]});}
if(t>=6.45)RS.put(g,art.flap,360,p.bagY-65-85*(1-p.settle),{scale:1.08*p.settle,alpha:p.settle,shadow:['rgba(40,36,70,.2)',2,6,4]});
if(t>=8.05)stick(g,K,8.05,art.done,360,960-15*p.lift,{scale:1.04,rot:-.05});
g.restore();};
RS.cues=()=>[];RS.define({init,scenes:ids.map(()=>frame),transition:'cut',transDur:0,caption:{y:1130,size:42,weight:900,mode:'line',color:INK,key:C.purple},sound:{}});
if(globalThis.NZ_STICKER_TEST)globalThis.NZ_STICKER_TEST={pose};
