/* Native Reel registration; uses original Three/R3 runtime. */
(()=>{
let p,g,r,last;
function init(){
 loadCandidate();p=NZ_LIMINAL.compile(NZ_REQUEST);g=NZ_LIMINAL.build(p);
 r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 r.setPixelRatio(1);r.setSize(720,1280,false);
}
function draw(c,k){
 const frame=Math.max(0,Math.min(539,Math.round(k.t*60)));
 last=NZ_LIMINAL.apply(p,g,frame);NZ_LIMINAL.measure(g);
 r.render(g.scene,g.camera);r.getContext().finish();c.drawImage(r.domElement,0,0,720,1280);
}
RS.cues=()=>[];
RS.define({three:true,step:60,scenes:[draw,draw,draw],init,transition:'cut',transDur:0,caption:()=>{}});
window.NZ_LIMINAL_RUNTIME={check:()=>NZ_LIMINAL.check(p,g),state:()=>last,projection:()=>NZ_LIMINAL.measure(g)};
})();
