function ps1(m){
 m.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  if(gl_Position.w>0.0){vec2 sn=vec2(180.0,320.0);gl_Position.xy=floor(gl_Position.xy/gl_Position.w*sn+0.5)/sn*gl_Position.w;}`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
  {const float BY[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  ivec2 q=ivec2(mod(gl_FragCoord.xy,4.0));float th=(BY[q.x+q.y*4]+0.5)/16.0-0.5;
  gl_FragColor.rgb=clamp(floor(gl_FragColor.rgb*31.0+th+0.5)/31.0,0.0,1.0);}`);
 };m.customProgramCacheKey=()=>'nz-ps1';return m;
}
const lam=(color,map=null)=>ps1(new THREE.MeshLambertMaterial({color,map,flatShading:true}));
const basic=(color,opts={})=>ps1(new THREE.MeshBasicMaterial({color,...opts}));

function mesh(g,m,p,x=0,y=0,z=0){const a=new THREE.Mesh(g,m);a.position.set(x,y,z);p.add(a);return a;}
const box=(p,m,x,y,z,w,h,d)=>mesh(new THREE.BoxGeometry(w,h,d),m,p,x,y,z);
const cylinder=(p,m,x,y,z,r,h,n=8)=>mesh(new THREE.CylinderGeometry(r,r,h,n),m,p,x,y,z);
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function link(o,a,b){o.position.copy(a).lerp(b,.5);o.scale.y=a.distanceTo(b);o.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());}
