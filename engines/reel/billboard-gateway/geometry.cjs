const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const T=require(path.resolve(process.argv[2])),runtime=fs.readFileSync(process.argv[3],'utf8'),helpers=fs.readFileSync(process.argv[4],'utf8'),{state,bounds,LAYERS}=require(path.resolve(process.argv[5]));
const c={THREE:T,RS:{W:720,H:1280,TAU:Math.PI*2,mk:(width,height)=>({width,height,getContext:()=>({})})},window:{}};vm.createContext(c);vm.runInNewContext(runtime,c);c.R3=c.window.R3;
vm.runInNewContext('let T=THREE;const TAU=Math.PI*2;\n'+helpers+'\nglobalThis.makeBoard=board;',c);
const scene=fs.readFileSync(process.argv[6],'utf8');const paint=scene.split('\n').find(l=>l.startsWith('function paint(p)'));assert(paint);vm.runInNewContext(paint+';globalThis.paintBoard=paint;',c);
let painted_contacts=0;for(const p of LAYERS){const calls=[],g={clearRect(){},fillRect(...a){calls.push(a)}};c.paintBoard(p)(g,p.w*200,p.h*200);assert(calls.some(a=>Math.abs(a[0]-.46*p.w*200)<1e-7&&Math.abs(a[1]+a[3]-p.h*200)<1e-7));painted_contacts++;}
const objects=LAYERS.map(p=>c.makeBoard(Math.round(p.w*200),Math.round(p.h*200),()=>{},p.w,p.x,0,p.z)),v=new T.Vector3();
let projection_checks=0,actual_contacts=0,max_screen=0,max_error=0,min_texture_ratio=Infinity;
for(const key of ['trilho-curto','trilho-longo']){const cam=new T.PerspectiveCamera(35,720/1280,.1,100);
 for(let i=0;i<540;i++){const q=state(key,i/60);cam.position.fromArray(q.camera);cam.lookAt(...q.target);cam.updateMatrixWorld(true);
 for(let j=0;j<4;j++){const m=objects[j],p=q.layers[j],b=bounds(p,q.camera);assert.equal(m.material.alphaTest,.5);assert.equal(m.material.map.image.width,Math.round(p.w*200));assert.equal(m.material.map.image.height,Math.round(p.h*200));
 const h=m.geometry.parameters.height,w=m.geometry.parameters.width;assert(Math.abs(m.position.y-h/2)<1e-9&&Math.abs(h-p.h)<1e-9&&Math.abs(w-p.w)<1e-9&&m.position.z===p.z);actual_contacts++;m.updateMatrixWorld(true);
 let xx=[],yy=[];for(const x of [-w/2,w/2])for(const y of [-h/2,h/2]){v.set(x,y,0).applyMatrix4(m.matrixWorld).project(cam);xx.push(v.x);yy.push(v.y);max_screen=Math.max(max_screen,Math.abs(v.x),Math.abs(v.y));projection_checks++}
 min_texture_ratio=Math.min(min_texture_ratio,m.material.map.image.width/((Math.max(...xx)-Math.min(...xx))*360),m.material.map.image.height/((Math.max(...yy)-Math.min(...yy))*640));max_error=Math.max(max_error,Math.abs(Math.min(...xx)-b.minX),Math.abs(Math.max(...xx)-b.maxX),Math.abs(Math.min(...yy)-b.minY),Math.abs(Math.max(...yy)-b.maxY));}
 const dir=cam.getWorldDirection(v);assert(Math.hypot(dir.x,dir.y,dir.z+1)<1e-9);
 }}
assert(max_screen<.98&&max_error<1e-8&&projection_checks===17280&&actual_contacts===4320&&painted_contacts===4&&min_texture_ratio>=2);
console.log(JSON.stringify({projection_checks,actual_contacts,max_screen,max_error,alpha_layers:objects.length,painted_contacts,min_texture_ratio,texture_2x:true}));
