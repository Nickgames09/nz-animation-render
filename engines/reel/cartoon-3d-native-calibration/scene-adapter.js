(()=>{
let g,p,renderer,last;
function init(){
 p=NZ_ARM.compile(NZ_REQUEST);g=NZ_ARM.build(p,true);
 const T=THREE;renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setSize(720,1280,false);renderer.setClearColor(0,0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
}
function draw(ctx,k){
 last=NZ_ARM.apply(p,g,Math.max(0,Math.min(539,Math.round(k.t*60))));
 renderer.render(g.scene,g.camera);renderer.getContext().finish();
 ctx.fillStyle=RS.vgrad(ctx,[[0,'#d4e7f1'],[.62,'#b1d5dc'],[1,'#91aabb']]);ctx.fillRect(0,0,720,1280);ctx.drawImage(renderer.domElement,0,0,720,1280);
}
RS.cues=()=>[];RS.define({step:60,scenes:[draw,draw,draw],init,transition:'cut',transDur:0,caption:()=>{}});
globalThis.NZ_ARM_REAL={check:()=>NZ_ARM.check(p,g)};window.nzState=()=>last;
})();
