(()=>{
const {seg,lerp,clamp,rng,fbm,K,E,TAU}=RS,RES=[360,640];
let T,uni,g,p,renderer,last;
// PSX_HELPERS_INSERT
function init(){
 T=globalThis.THREE;if(T?.REVISION!=='160')throw Error('Three revision');
 const tex=new Map();uni={sun:{value:new T.Vector3(.7,.65,.65)},sunCol:{value:new T.Vector3(.70,.62,.52)},amb:{value:new T.Vector3(.58,.63,.68)},rimCol:{value:new T.Vector3(.03,.08,.10)},snap:{value:new T.Vector2(130,230)},fogR:{value:new T.Vector2(23,65)},fogC:{value:new T.Vector3(.64,.69,.71)}};
 p=NZ_PS_LIB.compile(NZ_REQUEST);g=NZ_PS_LIB.build(p,color=>{if(!tex.has(color)){let texture=paint(64,64,color,{seed:13,s:.14,spread:.22},(ctx,w,h)=>{seams(ctx,w,h,3,3,'#56666a');stains(ctx,w,h,'#66747c',11,21)});tex.set(color,psx(texture,{double:true}));}return tex.get(color);});
 g.scene.traverse(o=>{if(o.isMesh){/* Native flat shading preserves exact triangle positions. */flat(o);}});
 renderer=new T.WebGLRenderer({antialias:false,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(1);renderer.setSize(...RES,false);renderer.setClearColor(0,0);
}
function draw(ctx,k){last=NZ_PS_LIB.apply(p,g,Math.max(0,Math.min(539,Math.round(k.t*60))));renderer.render(g.scene,g.camera);renderer.getContext().finish();ctx.fillStyle=RS.vgrad(ctx,[[0,'#303f54'],[.68,'#8b9aa5'],[1,'#c8c0b0']],0,1280);ctx.fillRect(0,0,720,1280);ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(renderer.domElement,0,0,720,1280);ctx.restore();}
globalThis.NZ_PS={check:()=>NZ_PS_LIB.check(p,g),state:()=>last};
RS.cues=()=>[];
RS.define({three:true,res:RES,step:60,scenes:[draw,draw,draw],init,transition:'cut',transDur:0,small:c=>RS.levels(c,32,1.1),caption:()=>{}});
})();
