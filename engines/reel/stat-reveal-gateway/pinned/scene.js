(()=>{
// Original mathematical arrangement. Native num/sub helpers from Stat Reveal.
const {seg,lerp,clamp,text,rr,disc}=RS,F='Impact, "Arial Narrow", sans-serif',S='"Segoe UI", Arial, sans-serif',C={bg:'#f4d03f',ink:'#1a1a1a',red:'#e8402a',blue:'#1f6feb',soft:'#e0bb22',white:'#fffaf0'},GROUPCOL=[C.red,C.blue,C.ink,C.white],STARTX=[125,282,438,595],TARGETX=[220,500,220,500],END=575/60;
const num = (g, s, u, size = 330, c = C.ink, y = 440) => { const z = 1 + 0.07 * Math.sin(Math.PI * clamp(u)); g.font = `400 ${size}px ${F}`; const w = g.measureText(s).width; text(g, s, 360, y, { font: F, weight: 400, size, align: 'center', color: c, sx: Math.min(1, 640 / w) * z, sy: z }); };
  const sub = (g, s, q, y = 506) => text(g, s, 360, y, { font: S, weight: 700, size: 36, align: 'center', color: C.ink, alpha: q });
const smooth=x=>x*x*(3-2*x),ph=(t,a,b)=>smooth(clamp((t-a)/(b-a)));
function pose(t){const shiftY=ph(t,5.96,7.85),shiftX=clamp((t-7.85)/(END-7.85)),groups=STARTX.map((x,i)=>({x:lerp(x,TARGETX[i],shiftX),dy:(i<2?-120:170)*shiftY,count:0})),items=[];
for(let row=0;row<3;row++)for(let g=0;g<4;g++)for(let col=0;col<2;col++){const lane=g*2+col,at=row*1.85+lane*.18,q=clamp((t-at)/1),z=smooth(q);if(q>=1)groups[g].count++;
items.push({id:row*8+lane,g,col,row,q,visible:q>0,landed:q>=1,x:groups[g].x+(col?28:-28),y:lerp(1014,640+row*85,z)+groups[g].dy,alpha:clamp(q*8)});}
return {groups,items,count:groups.reduce((s,g)=>s+g.count,0),shiftY,shiftX};}
function frame(g,k){const p=pose(k.t);g.fillStyle=C.bg;g.fillRect(0,0,720,1280);
text(g,'CONTAR É AGRUPAR',360,104,{font:F,size:49,weight:900,align:'center',color:C.ink});text(g,'ILUSTRAÇÃO MATEMÁTICA',360,145,{font:S,size:24,weight:700,align:'center',color:C.ink});
num(g,String(p.count),0,196,C.ink,330);sub(g,p.count<24?'PEÇAS ENCAIXADAS':'PEÇAS AO TODO',1,410);
if(p.count===24){text(g,'4 × 6 = 24',360,452,{font:F,size:38,weight:900,align:'center',color:C.red});}
for(let j=0;j<4;j++){const b=p.groups[j],x=b.x,y=610+b.dy;rr(g,x-62,y-10,124,236,15,'#ffe57e');g.strokeStyle=C.ink;g.lineWidth=3;g.stroke();for(let row=0;row<3;row++)for(let col=0;col<2;col++){g.fillStyle='#dfbd3e';rr(g,x+(col?28:-28)-25,640+row*85+b.dy-25,50,50,7,'#edc648');}
if(b.count===6){rr(g,x-53,y+228,106,37,8,GROUPCOL[j]);text(g,b.count+' / 6',x,y+247,{font:S,size:25,weight:900,align:'center',color:j===2?C.white:C.ink});}}
for(const item of p.items)if(item.visible){g.save();g.globalAlpha=item.alpha;rr(g,item.x-22,item.y-22,44,44,7,GROUPCOL[item.g]);g.strokeStyle=C.ink;g.lineWidth=3;g.stroke();disc(g,item.x,item.y,5,item.g===2?C.white:C.ink);g.restore();}
}
RS.cues=()=>[];RS.define({scenes:['comecar','contar','encher','completar','organizar','resultado'].map(()=>frame),transition:'cut',transDur:0,caption:{y:1160,size:43,weight:900,mode:'line',color:C.ink,key:C.red},sound:{}});
if(globalThis.NZ_STAT_TEST)globalThis.NZ_STAT_TEST={pose,STARTX,TARGETX,END};
})();
