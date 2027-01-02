/* Neutral cutaway studio presentation, native WebGL/RS. */
(()=>{
 const T=THREE,p=NZ_SECTION_LIB.compile(globalThis.NZ_REQUEST);let g,r,last;
 function init(){g=NZ_SECTION_LIB.build(p);r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});r.setSize(720,1280,false);r.setPixelRatio(1);r.setClearColor(0,0);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;}
 function draw(ctx,k){last=NZ_SECTION_LIB.apply(p,g,Math.max(0,Math.min(539,Math.round(k.t*60))));r.render(g.scene,g.camera);r.getContext().finish();ctx.fillStyle=RS.vgrad(ctx,[[0,'#e7ecec'],[1,'#bcc8ce']]);ctx.fillRect(0,0,720,1280);ctx.drawImage(r.domElement,0,0,720,1280);}
 RS.cues=()=>[];
 RS.define({scenes:[draw,draw,draw],transition:'cut',init,caption(ctx,k){
  RS.text(ctx,'SEÇÃO',360,120,{font:'Arial',size:46,weight:900,color:'#263c4c',align:'center'});
  RS.text(ctx,p.profile==='anel-unico'?'Anel único':'Dois anéis',360,1116,{font:'Arial',size:32,weight:800,color:'#263c4c',align:'center'});
  RS.text(ctx,'Amostra geométrica',360,1172,{font:'Arial',size:23,weight:600,color:'#415767',align:'center'});
 }});window.nzState=()=>last;
})();
