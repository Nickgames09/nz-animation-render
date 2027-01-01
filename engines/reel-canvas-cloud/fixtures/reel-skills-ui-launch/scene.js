(()=>{
  const { lerp, clamp, seg, TAU, E } = RS, F = '"Segoe UI Variable Display", "Segoe UI", "Helvetica Neue", Arial, sans-serif', INK = '#14162b', MUT = '#7b7f9c', LINE = '#e8e9f3', BLUE = '#4a5cff', PINK = '#ff5c8a', SKY = '#3bb8ff', AMB = '#ffa63d', GREEN = '#1fb978';
  const t = (g, s, x, y, size, c = INK, w = 600, al = 'left') => { g.font = `${w} ${size}px ${F}`; g.textAlign = al; g.fillStyle = c; g.fillText(s, x, y); }, rr = (g, x, y, w, h, r, c) => RS.rr(g, x, y, w, h, r, c);
  const card = (g, x, y, w, h, r = 34, c = '#ffffff') => { g.save(); g.shadowColor = 'rgba(24,16,90,.34)'; g.shadowBlur = 70; g.shadowOffsetY = 34; rr(g, x, y, w, h, r, c); g.shadowBlur = 8; g.shadowOffsetY = 3; g.shadowColor = 'rgba(24,16,90,.16)'; g.fill(); g.restore(); };
  const chip = (g, s, x, y, c, bg, q = 1) => { if (q <= 0) return; g.save(); g.font = `700 26px ${F}`; const w = g.measureText(s).width + 40; g.translate(x + w / 2, y); g.scale(q, q); g.shadowColor = 'rgba(24,16,90,.28)'; g.shadowBlur = 26; g.shadowOffsetY = 10; rr(g, -w / 2, -27, w, 54, 27, bg); g.shadowColor = 'transparent'; t(g, s, 0, 9, 26, c, 700, 'center'); g.restore(); };
  const button = (g, s, x, y, w, press, c = INK) => { g.save(); g.translate(x + w / 2, y + 36); const z = 1 - 0.05 * press; g.scale(z, z); g.shadowColor = 'rgba(20,22,43,.35)'; g.shadowBlur = 22 * (1 - press); g.shadowOffsetY = 10 * (1 - press); rr(g, -w / 2, -36, w, 72, 22, c); g.shadowColor = 'transparent'; t(g, s, 0, 10, 28, '#fff', 700, 'center'); g.restore(); };

 const smooth=x=>{x=clamp(x);return x*x*(3-2*x);},mix=(a,b,u)=>lerp(a,b,clamp(u));
 const down=[.08,3.36,6.08],up=[3.02,5.67,6.2];
 function state(raw){const z=clamp(raw/9)*9;let x=128,y=690;
   const slider=clamp((z-down[0])/(up[0]-down[0]));x=128+464*slider;
   if(z<down[0]){const p=z/down[0];x=mix(116,128,p);y=mix(710,690,p);}
   if(z>=up[0]&&z<down[1]){const p=smooth((z-up[0])/(down[1]-up[0]));x=mix(592,195,p);y=mix(690,825,p);}
   const drag=clamp((z-down[1])/(up[1]-down[1]));
   if(z>=down[1]){x=mix(195,500,drag);y=825-120*Math.sin(drag*Math.PI);}
   if(z>=up[1]){const p=smooth((z-up[1])/(down[2]-up[1]));x=mix(500,360,p);y=mix(825,985,p);}
   if(z>=up[2]){const p=clamp((z-up[2])/(9-up[2]));x=360+245*p;y=985+145*p;}
   const isDown=down.some((a,i)=>z>=a&&z<up[i]),dropped=z>=up[1],run=dropped&&z>=down[2],p=run?clamp((z-down[2])/(8.98-down[2])):0;
   return{z,x,y,isDown,slider,hue:198+145*slider,drag,tileX:mix(195,500,drag),tileY:825-120*Math.sin(drag*Math.PI),dropped,run,p,done:run&&p>=1};
 }
 window.nzStateAt=state;
 function pointer(g,q){const dip=q.isDown?1:0;g.save();g.translate(q.x,q.y);g.scale(1.5-dip*.2,1.5-dip*.2);g.shadowColor='rgba(10,10,40,.45)';g.shadowBlur=10;g.shadowOffsetY=5;g.fillStyle=INK;g.strokeStyle='#fff';g.lineWidth=3;g.lineJoin='round';const p=new Path2D('M0 0L0 27L7 21L12 32L17 30L12 19L21 19Z');g.stroke(p);g.shadowColor='transparent';g.fill(p);g.restore();}
 const color=(h,l)=>'hsl('+h+',78%,'+l+'%)';
 function preview(g,q){g.save();rr(g,94,302,532,314,28,'#eef0ff');g.clip();const h=q.hue;const gr=g.createLinearGradient(94,302,626,616);gr.addColorStop(0,color(h,75));gr.addColorStop(1,color((h+52)%360,41));g.fillStyle=gr;g.fillRect(94,302,532,314);
   g.save();g.translate(360,459);
   RS.disc(g,-58,0,117,color((h+28)%360,52));RS.disc(g,58,0,90,color((h+82)%360,80));g.restore();
   if(q.run){const v=q.p,yy=616-314*v;g.fillStyle='#f8fbff';g.fillRect(94,yy,532,314);
      const a=clamp(v*1.4),b=clamp((v-.07)*1.32),c=clamp((v-.15)*1.18);
      for(const [i,p] of [[0,a],[1,b],[2,c]]){const xx=112+i*168;rr(g,xx,yy+48+146*(1-p),148,200,16,color((h+i*52)%360,[44,63,82][i]));t(g,['A','B','C'][i],xx+74,yy+184+146*(1-p),37,i===2?INK:'#fff',800,'center');}
   }
   g.restore();
 }
 function draw(g,k){const q=state(k.t);g.fillStyle='#5b3df5';g.fillRect(0,0,720,1280);
   for(const [x,y,r,c] of [[120,220,560,'#3f8cff'],[640,420,520,'#b13cff'],[260,1100,600,'#ff5c8a'],[680,1180,420,'#ff9a5c']]){const l=g.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,c);l.addColorStop(1,c+'00');g.fillStyle=l;g.fillRect(0,0,720,1280);}
   card(g,60,176,600,920);rr(g,94,210,52,52,15,BLUE);RS.disc(g,120,236,14,'#fff');RS.disc(g,120,236,7,BLUE);
   t(g,'ATELIE DE CORES',166,244,31,INK,800);t(g,'DEMO FICTICIA',166,272,23,MUT,500);for(let i=0;i<3;i++)RS.disc(g,616-i*16,236,4.5,'#c3c6da');
   preview(g,q);
   t(g,'AJUSTAR TOM',98,657,25,MUT,700);t(g,Math.round(q.hue)+'°',618,657,29,INK,800,'right');
   const hg=g.createLinearGradient(128,0,592,0);for(let i=0;i<=6;i++)hg.addColorStop(i/6,color(198+145*i/6,55));rr(g,128,681,464,18,9,hg);RS.disc(g,128+464*q.slider,690,23,'#fff');RS.disc(g,128+464*q.slider,690,14,color(q.hue,54));
   t(g,'ARRASTAR AMOSTRA',98,753,24,MUT,700);rr(g,96,770,198,112,22,'#eef0ff');rr(g,398,770,204,112,22,q.dropped?'#ddf4eb':'#e8e9f3');
   if(!q.dropped){g.strokeStyle='#a4a9cb';g.lineWidth=3;g.setLineDash([9,8]);g.strokeRect(419,790,162,72);g.setLineDash([]);}
   const tx=q.tileX,ty=q.tileY;card(g,tx-78,ty-49,156,98,16,color(q.hue,48));t(g,'AMOSTRA',tx,ty+8,23,'#fff',700,'center');
   button(g,q.done?'PRONTO':q.run?'MONTANDO...':'MONTAR',96,949,532,q.isDown&&q.z>=down[2]?1:0,q.done?GREEN:q.dropped?BLUE:'#9498ad');
   rr(g,96,1050,532,11,5,LINE);if(q.run)rr(g,96,1050,Math.max(1,532*q.p),11,5,GREEN);
   t(g,q.done?'3 CORES • SIMULACAO':q.run?'GERANDO PREVIA':q.dropped?'AMOSTRA ACEITA':'PREVIA INTERATIVA',360,1137,26,'#fff',700,'center');
   pointer(g,q);
 }
 RS.cues=()=>[];RS.define({scenes:[draw,draw,draw],transition:'cut',caption:()=>{}});
})();