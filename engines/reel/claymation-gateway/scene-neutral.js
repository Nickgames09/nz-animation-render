(()=>{
// NATIVE_CLAY
 let renderer,scene,camera,carrier,clayBody,platen,base,qa;
 function build(){
 renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(720,1280,false);renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;
 scene=new T.Scene();scene.background=new T.Color('#8ecbe0');camera=new T.PerspectiveCamera(39,720/1280,.08,80);
 R3.sun(scene,{color:'#ffe2b8',power:3.5,pos:[-6,9,7],size:8,map:1024,soft:5});scene.add(new T.HemisphereLight('#cfe0ff','#b98a5c',1.5));const fill=new T.DirectionalLight('#9fc0ff',.7);fill.position.set(8,5,6);scene.add(fill);
 M.print=print();
 const add=(p,m)=>(p.add(m),m);
 const floor=add(scene,R3.mesh(new T.PlaneGeometry(40,30),clay('#d7c69d',{bumpScale:.8}),0,0,8));floor.rotation.x=-Math.PI/2;
 // Neutral stationary rail support; moving clay carrier sits exactly on its upper face.
 base=add(scene,R3.box(CFG.axis==='x'?5.6:2.6,.8,CFG.axis==='z'?5.6:2.6,clay('#406f76'),0,.4,0));
 carrier=new T.Group();scene.add(carrier);
 add(carrier,R3.box(2.45,.3,2.45,clay('#b6b996'),0,.95,0));
 clayBody=blob(carrier,'#d47a42',0,0,0,1,1,1,9);const geo=clayBody.geometry;geo.computeBoundingBox();
 // Normalize original handmade mesh once: actual vertical extrema are +/-1; no geometry reconstruction per frame.
 const box=geo.boundingBox;geo.translate(-(box.min.x+box.max.x)/2,-(box.min.y+box.max.y)/2,-(box.min.z+box.max.z)/2);geo.scale(2/(box.max.x-box.min.x),2/(box.max.y-box.min.y),2/(box.max.z-box.min.z));geo.computeBoundingBox();
 platen=add(carrier,R3.box(2.45,.20,2.45,clay('#638ba0'),0,0,0));
 }
 let st;
 function draw(g,k){
 const q=nativeState(k.t,CFG);carrier.position.set(q.x,0,q.z);clayBody.position.y=q.y;clayBody.scale.set(.79*q.rs,.81*q.s,.79*q.rs);platen.position.y=q.padY;
 // Retain the original artesanal 10Hz thumbprint texture; never count it as physical motion.
 const fi=Math.floor(q.t*10);M.print.offset.set(hash(fi%3),hash((fi%3)+9));
 camera.position.set(...q.cam);camera.lookAt(0,1.7,0);camera.updateProjectionMatrix();renderer.render(scene,camera);renderer.getContext().finish();g.drawImage(renderer.domElement,0,0,720,1280);
 const bbox=o=>new T.Box3().setFromObject(o,true),a=bbox(clayBody),b=bbox(platen),c=bbox(carrier.children[0]),d=bbox(base);
 const coords=[];for(const x of [a.min.x,a.max.x])for(const y of [a.min.y,a.max.y])for(const z of [a.min.z,a.max.z]){const p=new T.Vector3(x,y,z).project(camera);coords.push([(p.x+1)*360,(1-p.y)*640]);}
 qa={support:a.min.y-c.max.y,gap:b.min.y-a.max.y,rail:c.min.y-d.max.y,wide:a.max.x-a.min.x,deep:a.max.z-a.min.z,volume:clayBody.scale.x*clayBody.scale.y*clayBody.scale.z,footprint:Math.min(a.min.x-c.min.x,c.max.x-a.max.x,a.min.z-c.min.z,c.max.z-a.max.z),track:Math.min(c.min.x-d.min.x,d.max.x-c.max.x,c.min.z-d.min.z,d.max.z-c.max.z),roi:[Math.min(...coords.map(v=>v[0])),Math.min(...coords.map(v=>v[1])),Math.max(...coords.map(v=>v[0])),Math.max(...coords.map(v=>v[1]))]};
 st={q,qa};
 }
 const after=(g,k)=>{RS.grain(g,.12,k.t,{fps:10});RS.vignette(g,.3,'60,30,10');g.fillStyle='rgba(255,236,200,'+(.05*hash(Math.floor(k.t*10)))+')';g.fillRect(0,0,720,1280);};
 RS.cues=()=>[];RS.define({scenes:Array(3).fill(draw),step:60,transition:'cut',init:build,after,caption(){}});
 window.nzState=()=>st;
})();
