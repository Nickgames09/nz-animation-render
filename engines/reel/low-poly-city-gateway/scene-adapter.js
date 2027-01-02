/* Native Reel template registration; loadCandidate is inserted by prepare, after Three/R3 init. */
(()=>{
 let g,p,renderer,last;
 function init(){
   loadCandidate();p=NZ_CITY_LIB.compile(globalThis.NZ_REQUEST);g=NZ_CITY_LIB.build(p);
   const T=THREE;
   renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
   renderer.setPixelRatio(1);renderer.setSize(720,1280,false);renderer.setClearColor(0,0);
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 }
 function draw(ctx,k){
   last=NZ_CITY_LIB.apply(p,g,Math.max(0,Math.min(539,Math.round(k.t*60))));
   renderer.render(g.scene,g.camera);renderer.getContext().finish();
   ctx.fillStyle=RS.vgrad(ctx,[[0,'#e5ebef'],[1,'#c5ccd1']]);ctx.fillRect(0,0,720,1280);ctx.drawImage(renderer.domElement,0,0,720,1280);
 }
 RS.cues=()=>[];
 RS.define({three:true,step:60,scenes:[draw,draw,draw],init,transition:'cut',transDur:0,caption:{size:36,weight:800,y:1080,color:'#ffffff',stroke:'#34434e',sw:8,maxw:630}});
 globalThis.NZ_CITY={check:()=>NZ_CITY_LIB.check(p,g),state:()=>last};
})();
