import * as THREE from 'three';
import {makeTex} from './native-texture.mjs';import {state,plan,MATERIAL_SHADES,materialIndex} from './timeline.mjs';import {blockMatrix,cameraPose,audit,actualMatrices,visiblePick,rayFootprint} from './geometry.mjs';
const W=720,H=1280,DUR=9;
const profile=new URLSearchParams(location.search).get('profile');if(!['faixa','espelho'].includes(profile))throw Error('closed profile');
const renderer=new THREE.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,preserveDrawingBuffer:true});renderer.setSize(W,H,false);renderer.setPixelRatio(1);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color('#d7e4ec');scene.fog=new THREE.Fog('#d7e4ec',90,420);
const camera=new THREE.PerspectiveCamera(45,W/H,.3,1400);
const hemi=new THREE.HemisphereLight(0xf4f8ff,0x8d9a78,2.05);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff3df,1.45);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:1,far:120});sun.shadow.bias=-.0005;sun.shadow.normalBias=.03;sun.shadow.radius=2.5;sun.position.set(-22,46,30);sun.target.position.set(0,4,0);scene.add(sun,sun.target);
const palettes=[[75,129,157],[238,183,101],[92,160,153],[198,126,138]];
const tex=base=>makeTex((x,y)=>{const factor=x===0||y===0?.70:((x*17+y*29)%11===0?1.14:1);return base.map(v=>Math.min(255,Math.round(v*factor)));},{mip:false});
const floor=new THREE.Mesh(new THREE.BoxGeometry(14,.3,14),new THREE.MeshLambertMaterial({map:tex([178,194,199])}));floor.position.y=-.15;floor.receiveShadow=true;scene.add(floor);
const blocks=plan(profile),meshes=[],box=new THREE.BoxGeometry(1,1,1);for(let L=0;L<4;L++){const ids=blocks.filter(b=>b.L===L).map(b=>b.i),im=new THREE.InstancedMesh(box,new THREE.MeshLambertMaterial({map:tex(palettes[L])}),ids.length);im.userData.ids=ids;ids.forEach((id,i)=>{const b=blocks[id];im.setColorAt(i,new THREE.Color(MATERIAL_SHADES[materialIndex(b.x,b.z)]));});im.instanceColor.needsUpdate=true;im.castShadow=true;im.receiveShadow=true;im.frustumCulled=false;scene.add(im);meshes.push(im);}
let cur,hidden=null;
function renderAt(t){cur=state(t,profile);cameraPose(camera,cur);for(const im of meshes){im.userData.ids.forEach((id,i)=>im.setMatrixAt(i,blockMatrix(id===hidden?null:cur.blocks[id])));im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere();}renderer.render(scene,camera);renderer.getContext().finish();}
window.addEventListener('hf-seek',e=>renderAt(e.detail.time));window.renderAt=renderAt;
window.calibration={qa:()=>({...audit(cur,camera,actualMatrices(cur,meshes)),state:cur,source:[renderer.domElement.width,renderer.domElement.height],pick:visiblePick(cur,camera,meshes)}),footprint:p=>rayFootprint(cur,camera,meshes,p),setHidden:i=>{hidden=i;},canvas:()=>renderer.domElement};
renderAt(0);window.__ready=true;
