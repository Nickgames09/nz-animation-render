/* New neutral module presentation, fixed physical camera. */
(()=>{
 let last;const p=NZ_PIXEL.compile(globalThis.NZ_REQUEST);
 function draw(g,k){last=NZ_PIXEL.state(p,Math.max(0,Math.min(539,Math.round(k.t*60))));NZ_PIXEL_DRAW.paint(g,last);}
 RS.cues=()=>[];
 RS.define({scenes:[draw,draw,draw],transition:'cut',caption(g,k){
  const q=NZ_PIXEL.state(p,Math.max(0,Math.min(539,Math.round(k.t*60))));
  PX.draw(g,'MODULOS',360,142,7,'#24384b',{align:'center'});
  PX.draw(g,p.profile==='quadrados'?'QUADRADOS':'RETANGULOS',360,219,4,'#405766',{align:'center'});
  PX.draw(g,String(q.count)+' / '+String(p.total),360,1115,8,'#24384b',{align:'center'});
  PX.draw(g,'AMOSTRA SINTETICA',360,1194,3,'#405766',{align:'center'});
 }});
 window.nzState=()=>last;
})();
