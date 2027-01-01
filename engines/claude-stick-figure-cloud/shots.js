// Reconstructed V2 from explicit prior patch; original generic scene.
const WORDS=[];window.WARP=null;
const S=880, X=540, GROUND=1450, ROOT=GROUND-.036*S, SIZE=84;
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const src=i=>[490,1218-SIZE*(2-i)-SIZE/2], dst=i=>[670,1218-SIZE*i-SIZE/2];
function state(raw){const t=Math.min(8.999999,Math.max(0,raw)),idx=Math.min(2,Math.floor(t/3)),u=t-3*idx,A=src(idx),B=dst(idx),top=Math.min(A[1],B[1])-10;
 let px=A[0],py=A[1];
 if(u>=.55&&u<1.14)py=lerp(A[1],top,smooth((u-.55)/.59));
 else if(u>=1.14&&u<2.12){px=lerp(A[0],B[0],smooth((u-1.14)/.98));py=top;}
 else if(u>=2.12&&u<2.75){px=B[0];py=lerp(top,B[1],smooth((u-2.12)/.63));}
 else if(u>=2.75){[px,py]=B;}
 const prev=[620,1040]; let hand=[px+SIZE/2,py];
 if(u<.55){const p=smooth(u/.55);hand=[lerp(prev[0],A[0]+SIZE/2,p),lerp(prev[1],A[1],p)-20*Math.sin(p*Math.PI)];}
 if(u>=2.75){const p=smooth((u-2.75)/.25);hand=[lerp(B[0]+SIZE/2,620,p),lerp(B[1],1040,p)-18*Math.sin(p*Math.PI)];}
 const rootX=540+.45*(hand[0]-622),rootY=ROOT+27+6*Math.cos(Math.PI*2*u/3);
 const blocks=Array.from({length:3},(_,i)=>({i,pos:i<idx?dst(i):i===idx?[px,py]:src(i)}));
 const done=idx+(u>=2.75?1:0);return{t,idx,u,blocks,hand,rootX,rootY,done,grip:u>=.55&&u<2.75};}
window.nzStateAt=state;
function panel(ctx,x,y,w,h,c,sw=7){rrect(ctx,x,y,w,h,18);fillStroke(ctx,c,sw);}
function draw(ctx,lt,t){const q=state(t);const sky=ctx.createLinearGradient(0,0,0,1920);sky.addColorStop(0,'#8bd8f2');sky.addColorStop(.65,'#e1f6d5');sky.addColorStop(1,'#a2c77f');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 drawCloud(ctx,230,365,100,3);drawCloud(ctx,823,395,90,8);ctx.fillStyle='#a6cc88';ctx.fillRect(0,GROUND,W,H-GROUND);line(ctx,0,GROUND,W,GROUND,10,'#477c58');
 panel(ctx,160,220,760,150,'#fff8da');text(ctx,'TRÊS BLOCOS',540,285,56,INK,INK,0,'sans-serif');text(ctx,'UM DE CADA VEZ',540,340,30,'#537762',INK,0,'sans-serif');
 for(const xx of [285,795])panel(ctx,xx-20,1224,40,226,'#aa7047');
 const ty=(q.hand[1]-q.rootY)/S,tx=(q.hand[0]-q.rootX)/S,left=[(q.rootX-132-q.rootX)/S,(q.rootY-350+30*Math.sin(q.t*2.6)-q.rootY)/S];
 const legs={L:ik(-1,-.055,-.3,(480-q.rootX)/S,(GROUND-.026*S-q.rootY)/S,.155,.155,1),R:ik(1,.055,-.3,(600-q.rootX)/S,(GROUND-.026*S-q.rootY)/S,.155,.155,1)};
 drawStick(ctx,{x:q.rootX,y:q.rootY,s:S,hat:'none',cols:PAL.purple,belt:false,legs,arms:{L:{ik:left,bend:-1},R:{ik:[tx,ty],bend:1}},face:{look:[q.hand[0]<X?-.55:.55,0.15],mouth:q.done===3?'grin':q.grip?'o':'smile',blink:.9*Math.max(0,1-Math.abs((q.t%3)-2.85)/.1)},t:q.t,headTilt:.07*Math.sin(q.t*2.1)});
 const palette=['#f2b52a','#3fa35b','#2f63c9'];for(const b of q.blocks){const [x,y]=b.pos;panel(ctx,x-SIZE/2,y-SIZE/2,SIZE,SIZE,palette[b.i],5);rrect(ctx,x-SIZE/2+10,y-SIZE/2+10,SIZE-20,12,6);fillStroke(ctx,'rgba(255,255,255,.45)',0);}
 if(q.grip){circle(ctx,q.hand[0],q.hand[1],.03*S);ctx.fillStyle=INK;ctx.fill();}
 panel(ctx,245,1218,590,25,'#c18a58',5);
 text(ctx,'PILHA '+q.done+'/3',540,1610,50,INK,INK,0,'sans-serif');
 for(let i=0;i<3;i++){circle(ctx,440+100*i,1690,29);fillStroke(ctx,i<q.done?palette[i]:'#e7f2c9',6);}
}
const SHOTS=[{start:0,end:3,tr:'cut',draw},{start:3,end:6,tr:'cut',draw},{start:6,end:9,tr:'cut',draw}];
