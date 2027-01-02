/* Native Pixel Science 3D low-resolution renderer and palette/dither technique; neutral original design. */
(()=>{
 const T=THREE,p=NZ_PIXEL3D_LIB.compile(globalThis.NZ_REQUEST);let g,r,last;
 const PAL=['#182335','#26384d','#40576d','#607d8d','#8aa8b0','#bcd0d1','#e5e7d9','#f5d27b','#e8ab62','#d46e4c','#914d62','#b875ce','#725a9b','#659dbb','#59b5b5','#3b816e'];
 globalThis.NZ_PIXEL3D_PALETTE=PAL.slice();
 function init(){g=NZ_PIXEL3D_LIB.build(p);r=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,alpha:true});r.setSize(180,320,false);r.setPixelRatio(1);r.setClearColor(0,0);r.toneMapping=T.NoToneMapping;}
 function draw(ctx,k){last=NZ_PIXEL3D_LIB.apply(p,g,Math.max(0,Math.min(539,Math.round(k.t*60))));
  ctx.fillStyle=PAL[2];ctx.fillRect(0,0,720,1280);
  ctx.fillStyle=PAL[3];ctx.fillRect(20,208,680,770);ctx.fillStyle=PAL[4];ctx.fillRect(20,208,680,4);ctx.fillRect(20,974,680,4);
  r.render(g.scene,g.camera);r.getContext().finish();ctx.imageSmoothingEnabled=false;ctx.drawImage(r.domElement,0,0,720,1280);ctx.imageSmoothingEnabled=true;
 }
 RS.cues=()=>[];
 RS.define({res:[180,320],scenes:[draw,draw,draw],transition:'cut',init,small:c=>RS.palettize(c,PAL,30),caption(ctx,k){
  PX.draw(ctx,'CALIBRACAO',360,72,6,PAL[6],{align:'center'});
  PX.draw(ctx,p.profile==='duas-formas'?'DUAS FORMAS':'TRES FORMAS',360,141,4,PAL[7],{align:'center'});
  PX.draw(ctx,'ROTOR GEOMETRICO',360,1072,4,PAL[6],{align:'center'});
  PX.draw(ctx,'AMOSTRA SINTETICA',360,1140,3,PAL[5],{align:'center'});
 }});window.nzState=()=>last;
})();
