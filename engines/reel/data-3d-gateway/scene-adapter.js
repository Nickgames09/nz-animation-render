/* New neutral Data 3D presentation. Exact RS native runtime; no historical story or assets. */
(()=>{
 const p=NZ_DATA.compile(globalThis.NZ_REQUEST),T=THREE;
 let g,r,last;
 function init(){
   g=NZ_DATA.geometry(p);
   r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});
   r.setPixelRatio(1);r.setSize(720,1280,false);r.setClearColor(0,0);
   r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.95;
   r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
 }
 const frame=t=>Math.max(0,Math.min(539,Math.round(t*60)));
 function draw(ctx,k){
   last=NZ_DATA.apply(p,g,frame(k.t));
   r.render(g.scene,g.camera);r.getContext().finish();
   ctx.fillStyle=RS.vgrad(ctx,[[0,'#f3f6fb'],[1,'#d9e0e9']]);ctx.fillRect(0,0,720,1280);ctx.drawImage(r.domElement,0,0,720,1280);
   p.xs.forEach((x,i)=>{
    const visible=last.blocks[i].filter(b=>b.visible);
    const top=Math.max(p.baseY,...visible.map(b=>b.y+p.height/2));
    const v=new T.Vector3(x,top+.2,0).project(g.camera);
    RS.text(ctx,String(last.counts[i]),(v.x+1)*360,(1-v.y)*640-8,{font:'Arial',size:35,align:'center',weight:900,color:'#263342',stroke:'#ffffff',sw:5});
   });
 }
 RS.cues=()=>[];
 RS.define({scenes:[draw,draw,draw],transition:'cut',init,caption(ctx,k){
   const q=NZ_DATA.at(p,frame(k.t)),total=q.counts.reduce((a,b)=>a+b,0);
   RS.text(ctx,'GEOMETRIA',360,135,{font:'Arial',size:55,weight:900,align:'center',color:'#263342'});
   RS.text(ctx,p.profile==='prismas'?'Prismas':'Discos',360,190,{font:'Arial',size:32,align:'center',color:'#46576a'});
   RS.text(ctx,String(total)+' peças',360,1115,{font:'Arial',size:44,align:'center',weight:900,color:'#263342'});
   RS.text(ctx,'Amostra sintética',360,1180,{font:'Arial',size:25,align:'center',color:'#46576a'});
 }});
 window.nzState=()=>last;
})();
