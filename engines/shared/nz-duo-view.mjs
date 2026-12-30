// Adaptador de desenho para Canvas. A Geo fornece os PNGs do laboratório NZ.
import {joint} from './nz-motion.mjs';
import {pose,smooth} from './nz-duo.mjs';
export function frame(c,A,t){
 const ink='#18132b',gold='#ffce71',teal='#117b78';
 const scope=(x,y,r,s,draw)=>{c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);draw();c.restore()};
 function shape(color,l=3){c.fillStyle=color;c.fill();if(l){c.strokeStyle=ink;c.lineWidth=l;c.stroke()}}
 const oval=(x,y,w,h,color,l)=>{c.beginPath();c.ellipse(x,y,w,h,0,0,7);shape(color,l)};
 const box=(x,y,w,h,r,color,l)=>{c.beginPath();c.roundRect(x,y,w,h,r);shape(color,l)};
 function line(x,y,u,v,w,color){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.stroke()}
 const label=(s,x,y,size,col)=>{c.font='900 '+size+'px sans-serif';c.textAlign='center';c.fillStyle=col;c.fillText(s,x,y)};
 const img=(id,x,y,w,h)=>c.drawImage(A[id],x,y,w,h);
 function segment(a,b,w,color,id){
   const x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y);
   scope(a.x,a.y,-Math.atan2(x,y),1,()=>{
    box(-w/2,-w*.36,w,d+w*.68,w*.46,color,4);
    if(id)img(id,-w*.68,-w*.46,w*1.36,d+w*.95);
    else line(-w*.27,1,-w*.27,d,3,'#fff2');
   });
 }
 function glow(x,y,r,col){
   const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');oval(x,y,r,r,g,0)
 }
 const hit=smooth((t-4.64)/.21)*(1-smooth((t-5.04)/.55));
 const magic=smooth((t-2.8)/.65)*(1-smooth((t-5.3)/1.1));
 const step=Math.min(1,t*.6),dash=Math.min(.5,Math.max(0,(t-3.95)*1.45));
 const nx=103+step*128+dash*92;
 const pulse=Math.sin(t*3);
 function draw(role,x,y,s,mode,phase,extra=false){
   const m=role==='Mira';
   let p=pose(t,role,mode,phase,hit);
   // Interpolar alvos e reconstruir as juntas, sem interpolar os comprimentos.
   const blend=(a,b,u)=>{
    const f=(x,y)=>x+(y-x)*u, pt=(x,y)=>({x:f(x.x,y.x),y:f(x.y,y.y)});
    const limb=(name,i)=>{
      const x=a[name][i],y=b[name][i],root=pt(x.root,y.root);
      return {root,...joint(root,pt(x.end,y.end),...(name==='legs'?[78,78,-1]:[66,65,1]))};
    };
    const arms=[limb('arms',0),limb('arms',1)];
    return {...b,arms,grip:arms[1].end,angle:f(a.angle,b.angle),legs:[limb('legs',0),limb('legs',1)],hip:pt(a.hip,b.hip),chest:pt(a.chest,b.chest)};
   };
   if(!extra){
    const idle=pose(t,role,m?'idle':'guard',0);
    if(m){
      const hand=pose(t,role,'cast',phase);
      p=blend(idle,hand,magic);
      // Dois cotovelos pelo lado de fora.
      for(const [i,a] of p.arms.entries()) Object.assign(a,joint(a.root,a.end,66,65,i?1:-1));
      p.grip=p.arms[1].end;
    } else if(t<2){
      p=blend(pose(t,role,'walk',step),idle,smooth((t-1.45)/.5));
    } else if(t>3.75&&t<4.6){
      p=blend(idle,pose(t,role,'run',dash),smooth((t-3.75)/.25)*(1-smooth((t-4.19)/.38)));
    }
   }
   const {chest:b,hip:h,grip}=p;
   scope(x,y,0,s,()=>{
    oval(0,0,97,14,'#110f285e',0);
    function arm(a,r){
      segment(a.root,a.middle,30,m?teal:'#14505a',m?null:'upper');
      segment(a.middle,a.end,27,m?'#237e80':'#5e3930',m?null:'forearm');
      const {x,y}=a.end;
      if(r&&!m&&!extra)scope(grip.x,grip.y,p.angle-.63*(1-smooth((t-1.45)/.5)),1,()=>{
        img('sword',-34,-173,68,208);
        if(hit>.25)glow(0,-141,75,'#ffd27888');
      });
      if(m)oval(x,y,14,15,'#f3bf95');
      else img('hand',x-24,y-23,47,45);
    }
    arm(p.arms[0],false);
    for(const a of p.legs){
     segment(a.root,a.middle,35,'#392c40');
     segment(a.middle,a.end,32,'#543431','boot');
     box(a.end.x-14,a.end.y-9,40,21,8,'#40252a');
    }
    if(m){
      scope(b.x,b.y,0,1,()=>{
        c.beginPath();c.moveTo(-35,-11);c.quadraticCurveTo(-50,85,-79,154);c.quadraticCurveTo(0,176,77,154);c.lineTo(36,-11);c.closePath();shape(teal,5);
        line(-65,149,64,149,8,gold);box(-48,66,96,15,5,'#ae662c');oval(0,74,11,11,gold);
        box(-6,5,12,41,2,'ivory',0);box(-20,19,40,12,2,'ivory',0);
        scope(0,-79,.05*pulse,1,()=>{
         oval(64,16,30,74,'#613126');oval(0,0,70,71,'#ffcd9e',5);
         oval(-4,-48,73,33,'#743524',5);oval(59,-41,14,14,gold);
         for(const z of [-1,1]){
          oval(z*26-4,2,10,p.blink?1:15,ink,0);
          if(!p.blink)oval(z*26-7,-4,3,4,'white',0);
          line(z*14,-19,z*35,mode==='cast'?-27:-19,5,ink);
          oval(z*40,24,12,5,'#e69378',0);
         }
         if(mode==='cast')oval(-4,34,6,8,'#9b403e');
         else {line(-14,32,-3,38,4,ink);line(-3,38,10,31,4,ink)}
        });
      })
    }else{
      img('pelvis',h.x-63,h.y-32,126,108);
      img('torso',b.x-66,b.y-36,132,157);
      scope(b.x+7,b.y-74,.04*pulse+.19*hit,1,()=>{
       img('head',-92,-103,181,181);
       if(p.blink){oval(23,-15,16,9,'#eaa26c',0);line(12,-14,34,-12,3,ink)}
      });
    }
    arm(p.arms[1],true);
    if(!extra){
      const top=b.y-224;
      box(-73,top,146,34,10,'#1a1834',2);label(m?'MIRA  •  NV 5':'NICK  •  NV 1',0,top+24,18,gold);
    }
   })
 }
 c.save();c.scale(c.canvas.width/720,c.canvas.height/1280);
 const zoom=1+.12*smooth(t/2)+.035*magic-.11*smooth((t-5)/1.4);
 scope(360+Math.sin(t*67)*hit*3,718,0,zoom,()=>{
  c.translate(-360,-718);
  img('background',-12,-8,744,1300);
  c.fillStyle='#251e5266';c.fillRect(0,0,720,1280);
  c.save();c.globalAlpha=.35;c.filter='grayscale(1)';
  for(let k=0;k<6;k++)draw('Nick',k*135+27,775+(k%2)*15,.42,'idle',0,true);
  c.restore();
  glow(485,548,328,'#ffb56a99');
  draw('Mira',558,906,.78,magic>.12?'cast':'idle',0);
  draw('Nick',nx,940,1.05,t<1.66667?'walk':t>=3.95&&t<4.295?'run':t>=4.5&&t<5.65?'strike':'guard',step+dash);
  if(magic>0){
   const a=433+12*hit,b=600+12*pulse;
   glow(a,b,146*magic,'#40ffeca8');
   scope(a,b,t,magic,()=>{
     for(let i=0;i<8;i++){c.rotate(Math.PI/4);line(0,39,0,53,4,gold)}
     box(-19,-19,38,38,5,'#87fff6',4);box(-10,-10,20,20,3,'#fff7ca',1);
   });
  }
  if(t>4.84)for(let i=0;i<38;i++){
    const d=t-4.84,r=d*(65+(i*77)%215);
    oval(449+Math.sin(i*88)*r,600+Math.cos(i*88)*r+70*d*d,3,4,'#ffe28a',0);
  }
 });
 const g=c.createLinearGradient(0,0,0,1280);
 for(const [a,b] of [[0,'#100d29dd'],[.35,'#130e2700'],[.7,'#130e2700'],[1,'#100d29ed']])g.addColorStop(a,b);
 c.fillStyle=g;c.fillRect(0,0,720,1280);
 box(62,155,563,86,19,'#111830ee',2);
 label('NZ',113,211,34,gold);label('CLASSE   '+(t<5?'???':'SECRETA'),273,205,22,'white');
 box(410,190,180,12,5,'#454259',0);box(410,190,65+115*smooth((t-4.85)/.55),12,5,'#47e5ce',0);
 if(t>5.65){for(let i=0;i<2;i++){box(106+244*i,981,218,60,15,i?'#1b2444':gold,3);label(i?'GUARDAR':'USAR',215+i*244,1021,24,i?'white':ink)}}
 c.restore()
}
