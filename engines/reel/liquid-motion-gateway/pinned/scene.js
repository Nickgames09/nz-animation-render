const {lerp,clamp,seg,hash,TAU,E}=RS,F='"Segoe UI Variable Display","Segoe UI",sans-serif',NB=5;
const {state,BASE_VOL,K}=NZLiquid;
let ren,sc,cam,U;
// NATIVE_LIQUID_SHADER
function init(){const T=THREE;ren=new T.WebGLRenderer({preserveDrawingBuffer:true,powerPreference:'high-performance',antialias:false});ren.setPixelRatio(1);ren.setSize(360,640,false);ren.outputColorSpace=T.LinearSRGBColorSpace;sc=new T.Scene();cam=new T.Camera();cam.updateMatrixWorld(true);
 U={T:{value:0},K:{value:K},tint:{value:new T.Vector3(.46,.20,.86)},B:{value:Array.from({length:NB},()=>new T.Vector4())}};
 sc.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,fragmentShader:FRAG,vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',depthTest:false})));
}
function pose(t){const q=state(t);U.T.value=q.t;U.K.value=K;for(let j=0;j<NB;j++){const b=q.blobs[j];U.B.value[j].set(b.x,b.y,b.z,b.r);}return q;}
function qa(t){const q=pose(t),uniformErr=Math.max(...q.blobs.map((b,j)=>Math.hypot(b.x-U.B.value[j].x,b.y-U.B.value[j].y,b.z-U.B.value[j].z,b.r-U.B.value[j].w)));return {...q,uniformErr,camera:cam.matrixWorld.elements.slice(),source:[ren.domElement.width,ren.domElement.height],base:BASE_VOL};}
function draw(g,k){const q=pose(k.t);ren.render(sc,cam);g.imageSmoothingEnabled=true;g.drawImage(ren.domElement,0,0,720,1280);
 // No factual claim: the field is an abstract decorative motion study.
 g.fillStyle='rgba(247,237,255,.92)';g.font='600 26px '+F;g.textAlign='center';g.fillText('ESTUDO ABSTRATO',360,105);
}
globalThis.NZ_LIQUID={qa};
RS.define({three:true,step:60,scenes:Array(3).fill(draw),init,transition:'cut',transDur:0,caption:{font:F,size:50,y:1110,color:'#f4ecff',hi:'#9de8ff',stroke:'#10071f',sw:8,weight:700,maxw:650}});
