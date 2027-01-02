/* Original neutral miniature calibration + exact historical generic tilt-shift post. */
(()=>{
 const T=THREE,{clamp}=RS;const p=NZ_ROOM_LIB.compile(globalThis.NZ_REQUEST);let g,r,last;
 function init(){
  g=NZ_ROOM_LIB.build(p);g.scene.background=new T.Color('#bacbd0');
  r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(720,1280,false);r.setPixelRatio(1);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.12;
 }
 function draw(ctx,k){last=NZ_ROOM_LIB.apply(p,g,Math.max(0,Math.min(599,Math.round(k.t*60))));r.render(g.scene,g.camera);r.getContext().finish();ctx.drawImage(r.domElement,0,0,720,1280);}
 const after=(g,k)=>{const c=g.canvas,y=635,hh=325;for(const [b,d] of [[5,0],[12,130]]){const L=RS.layer('ts');L.filter='blur('+b+'px)';L.drawImage(c,0,0,720,1280);L.filter='none';L.globalCompositeOperation='destination-in';const m=L.createLinearGradient(0,0,0,1280),s=v=>clamp(v/1280);m.addColorStop(0,'#000');m.addColorStop(s(y-hh-d-90),'#000');m.addColorStop(s(y-hh-d+40),'rgba(0,0,0,0)');m.addColorStop(s(y+hh+d-10),'rgba(0,0,0,0)');m.addColorStop(s(y+hh+d+110),'#000');m.addColorStop(1,'#000');L.fillStyle=m;L.fillRect(0,0,720,1280);L.globalCompositeOperation='source-over';g.drawImage(L.canvas,0,0,720,1280);}
 const S=RS.layer('sat');S.filter='saturate(1.35) contrast(1.05)';S.drawImage(c,0,0,720,1280);g.drawImage(S.canvas,0,0,720,1280);
 };
 RS.cues=()=>[];RS.define({scenes:[draw,draw,draw,draw,draw],transition:'cut',init,after,caption:()=>{}});window.nzState=()=>last;
})();
