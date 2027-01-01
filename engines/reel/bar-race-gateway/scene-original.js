(()=>{
// Original fictional data; rank helper taken from native MIT Bar Race template.
const {text,rr,disc,line}=RS,F='"Arial Black", Impact, sans-serif',N='Bahnschrift, Arial, sans-serif',C={bg:'#f6f3ec',ink:'#1c1b22',dim:'#8d8999'};
const ids=['manga','ceu','lilas','menta','coral'],K=[0,1.6,3.2,4.8,6.4,8,575/60],RUN={
 manga:['MANGA','#ff8a2a',[300,680,1100,1600,2000,2310,2600]],
 ceu:['CÉU','#38b6e8',[500,760,950,1290,1820,2450,2980]],
 lilas:['LILÁS','#7a5cff',[200,550,1050,1730,2200,2580,2800]],
 menta:['MENTA','#19b37b',[400,750,1160,1510,1970,2350,2750]],
 coral:['CORAL','#e24a5a',[350,550,820,1400,1900,2550,3100]]};
const MAX=3200,X=184,W=430,Y=345,H=100,STEP=121;
function interpolate(t,A){const q=Math.max(0,Math.min(K.at(-1),t)),i=Math.min(5,Math.floor(q/1.6)),span=K[i+1]-K[i],u=(q-K[i])/span,sl=A.slice(1).map((v,j)=>(v-A[j])/(K[j+1]-K[j])),m=[sl[0],...sl.slice(1).map((v,j)=>2/(1/v+1/sl[j])),sl.at(-1)],u2=u*u,u3=u2*u;return (2*u3-3*u2+1)*A[i]+(u3-2*u2+u)*span*m[i]+(-2*u3+3*u2)*A[i+1]+(u3-u2)*span*m[i+1];}
const val=(t,id)=>Math.round(interpolate(t,RUN[id][2]));
// Native rank helper appended by adapter below, no demo.
const rank = (q) => ids.map((id) => [id, val(q, id)]).sort((a, b) => b[1] - a[1]).map((r) => r[0]);
const rankFor=(t,id)=>1+ids.filter(x=>val(t,x)>val(t,id)).length;
const data=t=>ids.map((id,i)=>({id,name:RUN[id][0],c:RUN[id][1],v:val(t,id),rank:rankFor(t,id),y:Y+i*STEP,w:W*val(t,id)/MAX}));
function bar(g,row){const {y,name,c,v,rank,w}=row;rr(g,X,y,W,H,12,'#e5e2da');if(w>0)rr(g,X,y,w,H,[0,12,12,0],c);
disc(g,39,y+H/2,25,c);text(g,String(rank),39,y+H/2+1,{font:N,size:33,weight:900,align:'center',color:C.ink});
text(g,name,76,y+H/2+1,{font:N,size:28,weight:900,color:C.ink});
text(g,String(v),690,y+H/2+2,{font:N,size:35,weight:900,align:'right',color:C.ink});
}
function frame(g,k){const t=k.t,rows=data(t),leaders=rank(t).filter(id=>rankFor(t,id)===1);g.fillStyle=C.bg;g.fillRect(0,0,720,1280);
text(g,'CORRIDA DE PÁGINAS',360,190,{font:F,size:48,weight:900,align:'center',color:C.ink});text(g,'DADOS FICTÍCIOS • CONTAGEM SIMULADA',360,237,{font:N,size:24,weight:700,align:'center',color:C.dim});
const leader=RUN[leaders[0]];rr(g,35,268,650,53,13,leader[1]);text(g,leaders.length>1?'LIDERANÇA EMPATADA':'LÍDER: '+leader[0],360,295,{font:N,size:29,weight:900,align:'center',color:C.ink});
for(let i=0;i<=4;i++){let x=X+i*W/4;g.strokeStyle='#d7d3ca';g.lineWidth=2;g.beginPath();g.moveTo(x,332);g.lineTo(x,950);g.stroke();text(g,String(i*800),x,978,{font:N,size:23,weight:700,align:'center',color:C.dim});}
rows.forEach(row=>bar(g,row));
text(g,'POSIÇÃO NOS SELOS • FAIXAS FIXAS',360,1040,{font:N,size:23,weight:700,align:'center',color:C.dim});
g.fillStyle='#d7d3ca';g.fillRect(40,1065,640,8);g.fillStyle=leader[1];g.fillRect(40,1065,640*Math.max(0,Math.min(1,t/9.6)),8);
}
RS.cues=()=>[];RS.define({scenes:pids().map(()=>frame),transition:'cut',transDur:0,caption:{y:1140,size:41,weight:900,mode:'line',color:C.ink,key:'#7a5cff'},sound:{}});
function pids(){return ['inicio','crescer','competir','liderar','ultrapassar','final'];}
if(globalThis.NZ_RACE_TEST)globalThis.NZ_RACE_TEST={val,rank,rankFor,data,interpolate,K,MAX,X,W,Y,H,STEP};
})();
