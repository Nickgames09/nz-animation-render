import * as THREE from 'three';import {createNative} from './native-route.mjs';import {FRAMES,PROFILES,waypoints,state} from './timeline.mjs';import {makeWorld,apply,audit} from './geometry.mjs';
const W=720,H=1280,profile=new URLSearchParams(location.search).get('profile');if(!PROFILES.includes(profile))throw Error('closed profile');
const renderer=new THREE.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,preserveDrawingBuffer:true});renderer.setSize(W,H,false);renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),BG=0xeef0f1;scene.background=new THREE.Color(BG);scene.fog=new THREE.Fog(BG,90,160);
const camera=new THREE.PerspectiveCamera(30,W/H,.5,300);scene.add(new THREE.HemisphereLight(0xffffff,0xcfd3d6,1.9));const sun=new THREE.DirectionalLight(0xffffff,1.55);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-40,right:40,top:40,bottom:-40,near:1,far:140});sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;sun.shadow.radius=3;scene.add(sun,sun.target);
// New neutral measuring plate: no city, road labels, landmarks, travel metrics or geographic asset.
const plate=new THREE.Mesh(new THREE.BoxGeometry(52,.3,52),new THREE.MeshStandardMaterial({color:0xe0e8e6,roughness:.96}));plate.position.y=-.15;plate.receiveShadow=true;scene.add(plate);
const grid=new THREE.GridHelper(44,22,0xb6c6c4,0xc5d2d0);grid.position.y=.011;scene.add(grid);
const n=createNative(THREE,scene,camera,waypoints(profile),1.2),world=makeWorld(scene,n);scene.updateMatrixWorld(true);
let cur;
function renderAt(t){let i=Math.max(0,Math.min(FRAMES-1,Math.round(t*30)));cur=state(n,i);apply(cur,n,world,camera);scene.updateMatrixWorld(true);sun.position.set(cur.target[0]-18,34,cur.target[2]+12);sun.target.position.set(cur.target[0],0,cur.target[2]-4);renderer.render(scene,camera);renderer.getContext().finish();}
window.addEventListener('hf-seek',e=>renderAt(e.detail.time));window.renderAt=renderAt;
window.calibration={qa:()=>({...audit(cur,n,world,camera),state:cur,source:[renderer.domElement.width,renderer.domElement.height]}),hide:v=>{world.marker.visible=!v;},canvas:()=>renderer.domElement};
renderAt(0);window.__ready=true;
