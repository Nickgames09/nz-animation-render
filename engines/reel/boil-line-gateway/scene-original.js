// Original physics fixture, native wobble line pass independent of real poses.
const ids=['cair','primeiro','segundo','terceiro','ultimo','rolar'];if(RS.story.beats.map(b=>b.id).join('|')!==ids.join('|'))throw Error('IDs');
const G=230,R=78,Y=840,drop=1.5,dt=[2.2,1.65,1.2375,.928125,.69609375];
const impacts=[drop];for(const d of dt)impacts.push(impacts.at(-1)+d);const end=impacts.at(-1);
function pose(t){let h=0,step=0;const q=Math.max(0,t);if(q<drop)h=.5*G*(drop*drop-q*q);else if(q<end){for(let i=0;i<dt.length;i++)if(q<impacts[i+1]){let u=q-impacts[i];h=.5*G*u*(dt[i]-u);step=i+1;break;}}else step=dt.length+1;
const sq=Math.max(...impacts.map(a=>Math.exp(-Math.pow((q-a)/.075,2)))),ry=R*(1-.14*sq),rx=R*(1+.19*sq),x=105+53*Math.min(q,end)+53*Math.max(0,q-end)-11*Math.max(0,q-end)**2;
return {x,y:Y-ry-h,h,rx,ry,step,rot:(x-105)/R,ground:Y};}
function stroke(g,p,c,w=4,s=21){ink(g,p,{close:false,c,w,amp:2,s,sub:4});}
function frame(g,k){const t=k.t,p=pose(t);B=Math.floor(t*8);g.fillStyle=C.paper;g.fillRect(0,0,720,1280);
g.strokeStyle='rgba(120,160,210,.22)';g.lineWidth=2;for(let y=92;y<1280;y+=46){g.beginPath();g.moveTo(0,y);g.lineTo(720,y);g.stroke();}
fill(g,[[0,Y],[720,Y],[720,1280],[0,1280]],'#dce8c4',{dx:0,dy:2,s:70});stroke(g,[[0,Y],[180,Y],[360,Y],[540,Y],[720,Y]],C.ink,5,12);
text(g,'OS QUIQUES',360,231,{size:43,weight:900,color:C.ink,align:'center',font:'Arial, sans-serif'});for(let i=0;i<5;i++){const x=210+i*75,on=t>=impacts[i];shape(g,circ(x,300,22,16),on?C.red:'#f4eee0',{s:85+i,dx:0,dy:0,amp:1.2,w:3});text(g,String(i+1),x,302,{size:24,weight:900,align:'center',color:C.ink,font:'Arial,sans-serif'});}
for(let i=0;i<dt.length;i++){const a=impacts[i],b=impacts[i+1];if(t<=a)continue;let pts=[];for(let j=0;j<=18;j++){let time=lerp(a,Math.min(b,t),j/18),q=pose(time);pts.push([q.x,Y-R-q.h]);}g.save();g.globalAlpha=.60;g.strokeStyle='#b38484';g.lineWidth=4;g.setLineDash([6,11]);g.beginPath();pts.forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.restore();}
const shade=1/(1+p.h/140);g.save();g.globalAlpha=.18*shade;g.fillStyle=C.ink;g.beginPath();g.ellipse(p.x,Y+7,Math.max(20,p.rx*shade),11*shade,0,0,Math.PI*2);g.fill();g.restore();
g.save();g.translate(p.x,p.y);g.scale(p.rx/R,p.ry/R);const rim=circ(0,0,R,28);shape(g,rim,C.red,{s:42,dx:1,dy:1,amp:1.5,w:4,sub:3});g.rotate(p.rot);
stroke(g,[[-25,-59],[-8,-27],[7,4],[12,35],[9,64]],'#f6d9a9',9,44);shape(g,circ(26,-13,12,13),C.yellow,{s:46,dx:0,dy:0,amp:1,w:2});stroke(g,[[-48,-14],[-38,-32],[-22,-45]],'#fff1d8',6,50);g.restore();
if(t>=end){const q=clamp((t-end)/(9.6-end));note(g,'rolando...',Math.max(70,Math.min(440,p.x-132)),685,38,-.03,C.ink);if(q>0)stroke(g,[[p.x-84,826],[p.x-84-60*q,826]],C.ink,4,55);}
}
RS.cues=()=>[];RS.define({scenes:ids.map(()=>frame),transition:'cut',transDur:0,caption:{y:1115,size:43,weight:900,mode:'line',color:C.ink,key:C.red},sound:{}});
if(globalThis.NZ_BOIL_TEST)globalThis.NZ_BOIL_TEST={pose,impacts,dt,G,R,Y,end};
