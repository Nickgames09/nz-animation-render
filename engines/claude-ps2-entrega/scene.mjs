// NZ PS2: Entrega noturna, original 10 s. The upstream STYLE KIT above is unchanged.
// No stock chase, police, fruit stall, third-party characters, media, or audio.
import {stateAt,GO,ARRIVE,STOP,OPEN_END,CAR_HEIGHT,CAR_FRONT,FRAME_COUNT,FPS} from './timeline.mjs';
const stage=new Stage($('c'),{w:432,look:{ghost:.18,glow:.31,sat:1.08,exposure:1.22}}),scene=stage.scene,LAMPS=[];
mood({sky:[.40,.44,.63],ground:[.19,.22,.31],key:[.28,.34,.54],fog:[.105,.15,.28],fogRange:[15,54],fill:[.43,.43,.48],keyDir:[-.35,.68,-.45]});
nightSky(scene,{top:[.035,.075,.19],mid:[.10,.14,.30],low:[.22,.26,.36],moon:[-.52,.52,-.65]});
// Warm practical bulbs and colored neon come first, so the native baked vertex lighting covers the street.
for(const z of [-20,-10,-2,7,15]){streetLamp(scene,LAMPS,-4.6,z,0,{h:5.8,power:.97});streetLamp(scene,LAMPS,4.8,z+4,Math.PI,{h:5.5,c:[.66,.93,1.22],power:.82});}
neon(scene,LAMPS,'OFICINA NZ',-5.9,3.52,-8.8,4.9,.85,0x4dd9d0,{face:'x',range:12,power:1.25});
neon(scene,LAMPS,'PEÇAS',6.1,3.7,-14.5,3.8,.78,0xffb65e,{face:'x',range:10,power:1.2});
neon(scene,LAMPS,'SETOR 04',0,4.42,-.48,4.4,1.05,0xffbe60,{face:'z',range:12,power:1.16});
neon(scene,LAMPS,'RECEPÇÃO',0,3.05,10.75,4.1,.86,0x62e6c6,{face:'z',range:12,power:1.35});
LAMPS.push({p:[0,3.0,6.1],r:11,c:[.65,1.12,1.10]},{p:[-3.2,2.6,0],r:7,c:[1.35,.75,.25]});
const asphalt=tex(256,256,(g)=>{rect(g,0,0,256,256,'#535a68');speckle(g,0,0,256,256,3200,.18,.10,2);grime(g,0,0,256,256,50,.28);for(let i=0;i<20;i++)blot(g,rnd()*256,rnd()*256,4+rnd()*17,0x263a45,.32);},{aniso:8});
const paveT=tex(256,256,(g)=>{rect(g,0,0,256,256,'#777885');for(let i=0;i<5;i++){rect(g,i*51,0,2,256,'#454b56');rect(g,0,i*51,256,2,'#454b56');}speckle(g,0,0,256,256,1900,.15,.11,1);},{aniso:8});
function floor(x0,z0,x1,z1,y,m){const b=new Build().quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],Math.ceil((x1-x0)/1.5),Math.ceil((z1-z0)/1.5));const mesh=b.mesh(m,scene,{lamps:LAMPS,amb:.9});stage.dry.push(mesh);return mesh;}
floor(-4.1,-42,4.1,17,0,wetMat(stage,asphalt,{metres:7,wet:.77}));
floor(-7.6,-42,-4.1,17,.14,wetMat(stage,paveT,{metres:3,wet:.35}));
floor(4.1,-42,7.6,17,.14,wetMat(stage,paveT,{metres:3,wet:.35}));
const curb=new Build().ink('#85838a');
for(const x of [-4.1,4.1])curb.box(.15,.14,59,x,.07,-12.5);
curb.mesh(BAKED_PLAIN,scene,{lamps:LAMPS});
const marks=new Build().ink('#d4b46a');
for(let z=-35;z<-5;z+=4.5)marks.box(.11,.012,1.35,0,.012,z);
marks.ink('#d5cfb7').box(4.8,.015,.12,0,.015,-1.5);
for(const z of [3,8.1])for(const x of [-1.8,1.8])marks.ink('#e5ae65').box(.11,.012,2.1,x,.013,z);
marks.mesh(BAKED_PLAIN,scene,{lamps:LAMPS});
const wallA=wallTex('brick','#5c6477','#94a0a5'),wallB=wallTex('panel','#485d70','#97a8b0');
const shopA=shopTex('NZ LAB','glass','#324d63','#d2b56e','#ffc86b'),shopB=shopTex('SERVIÇO','shutter','#4b6171','#a6d6bc','#64e1cd');
for(const side of [-1,1])for(let i=0;i<4;i++){const z=-35+i*10,h=8.8+(i%3)*2.3;building(scene,LAMPS,side*11.0,z,7.5,9.4,h,i%2?wallA:wallB,side>0?{w:[shopA,shopB]}:{e:[shopB,shopA]},{trim:'#6c7180'});}
// Garage street aperture: the door's actual opening matches the car's clearance.
const block=new Build().ink('#526176');
block.box(4.4,6.5,.45,-4.7,3.25,0).box(4.4,6.5,.45,4.7,3.25,0);
block.ink('#64707d').box(5.2,3.15,.50,0,5.05,0).ink('#253746').box(13.9,.42,.62,0,6.59,0);
block.ink('#7f8b89').box(.42,3.5,.61,-2.55,1.75,0).box(.42,3.5,.61,2.55,1.75,0);
for(const side of [-1,1]){
 block.ink('#43576b').box(.38,5.5,12.6,side*6.25,2.75,5.9).box(.22,.19,12.6,side*6.02,4.25,5.9);
 for(let z=2;z<12;z+=3)block.ink('#71848a').box(.3,4.35,.28,side*5.9,2.18,z);
 }
block.ink('#425768').box(13.0,4.7,.40,0,2.35,12.9).box(13.0,.35,13.0,0,5.1,6.4);
block.mesh(BAKED_PLAIN,scene,{lamps:LAMPS});
const door=group(scene,0,0,.09);const panel=new Build().ink('#5d6b80').box(4.85,3.45,.19,0,1.725,0);
for(let i=0;i<16;i++)panel.ink(i%2?'#9da4ab':'#3c4b60').box(4.74,.052,.052,0,.12+i*.215,-.13);
panel.ink('#cfac6c').box(4.8,.12,.14,0,.08,-.13).mesh(mat({map:CLOTH,env:.15}),door);
const redLamp=new Build().ink('#e84939').at(-2.56,2.5,-.39).ball(.18,.18,.12,8,5).mesh(mat({glow:.95}),scene);
const greenLamp=new Build().ink('#67eba7').at(-2.56,2.5,-.39).ball(.18,.18,.12,8,5).mesh(mat({glow:1.1}),scene);
// Bay fixture: floor stands, racks, painted painted parcel crates with realistic scale.
const fixture=new Build();for(const x of [-4.5,4.5]){
 for(let z of [6,9.2]){fixture.ink('#755c47').box(1.15,.75,1.25,x,.38,z).ink('#b9905f').box(1.15,.09,1.25,x,.8,z).ink('#d9bb80').box(.14,.79,.08,x-.4,.43,z-.65).box(.14,.79,.08,x+.4,.43,z-.65);}
 for(let z of [1.05,10.4]){fixture.ink('#bc8c4f').box(.18,.74,.18,x,.37,z).ink('#283b4d').box(.2,.18,.2,x,.44,z);}
}
fixture.mesh(BAKED_CLOTH,scene,{lamps:LAMPS});
const sedan=car({paint:SPEC.car,plate:SPEC.plate,trim:'#254f54',shine:.63,dirt:true,seats:'#4a5662',lights:.86,driverX:.30},scene);
const driver=person({skin:'#b98765',hair:'#302727',style:'cap',cap:'#223744',top:SPEC.cardigan,head:1.62,build:1.04,seated:true,lift:.38,moods:['focus','calm','smug']},sedan.seat.L);
driver.g.position.set(0,-.92,.28);driver.g.scale.setScalar(.95);
// Small, original industrial battery/toolbox strapped to roof. No sample assets.
const cargo=group(sedan.rack,0,.04,-.22),cargoT=tex(128,64,(g)=>{rect(g,0,0,128,64,'#b08746');speckle(g,0,0,128,64,350,.1,.19,1);rect(g,7,8,114,48,'#d9b465');rect(g,15,15,98,34,'#c19855');words(g,'NZ 04',64,32,22,'#253b44',{max:95});});
new Build().ink('#d0ae73').box(.91,.39,.78,0,.28,0).mesh(mat({map:cargoT,env:.10}),cargo);
const strap=new Build().ink('#36434a');for(const x of [-.31,.31])strap.box(.055,.43,.83,x,.28,0).box(.055,.028,.95,x,.51,0);
strap.ink('#738694').box(1.06,.06,.85,0,.06,0).mesh(mat({env:.25}),cargo);
const air=new Sprites(140,scene);
const btn=makePrompt($('prompt'),SPEC.prompt),stars=makeStars($('stars'),SPEC.stars);makeTitle($('title'),SPEC.title,900);$('sub').textContent=SPEC.sub;fitText($('sub'),875);
const label=document.createElement('div');label.className='serif';label.style.cssText='left:100px;top:280px;font-size:43px;color:#e9f0e1;text-shadow:0 3px 4px #132b3e;';$('hud').append(label);
const tmp=new V3(),look=new V3(),box=new THREE.Box3();
function pose(t){
 const s=stateAt(t),z=s.z;sedan.g.position.set(0,0,z);sedan.g.rotation.y=0;
 sedan.spin(s.distance/sedan.WR);sedan.steer(0);sedan.lean(-s.acc*.009,0,.004*Math.sin(t*15)*Math.min(1,s.speed));
 sedan.glassM.uniforms.uUvO.value.set(.021*s.distance,0);sedan.paintM.uniforms.uEnvO.value=.035*s.distance;
 door.position.y=s.gate;redLamp.visible=!s.open;greenLamp.visible=s.open;
 driver.setMood(s.arrived?'smug':s.open?'calm':'focus');
 driver.torso.rotation.set(.13+.04*Math.sin(t*2.1)-s.acc*.012,0,.014*Math.sin(t*1.7));
 driver.head.rotation.set(.06*Math.sin(t*1.4)-.12*s.arrived, .11*Math.sin(t*.9)*(.3+(s.speed<.04?.7:0)),0);
 driver.g.updateMatrixWorld(true);sedan.wheel.updateWorldMatrix(true,false);
 for(const [k,a,pole] of [['L',.48,[1,-1,-.3]],['R',Math.PI-.48,[-1,-1,-.3]]]){
  tmp.set(Math.cos(a)*.18,Math.sin(a)*.18,0).applyMatrix4(sedan.wheel.matrixWorld);driver.torso.worldToLocal(tmp);driver.reach(k,tmp.x,tmp.y,tmp.z,pole);
 }
 lampsNear(LAMPS,0,z);flashLight(0,0,.32,z+4.3,6.8,.75,.66,.44);flashLight(1,0,.5,z-2.8,4.1,.4+.55*Math.min(1,s.brake),.055,.04);
 flashLight(2,-2.56,2.5,-.4,4,s.open?.12:.88,s.open?.82:.10,s.open?.38:.09);
 air.begin();lampGlow(LAMPS,air);carGlow(sedan,air,{brake:Math.min(1,s.brake),facing:s.cut?.25:.75});
 air.put(1,-2.56,2.5,-.42,.55,s.open?.25:1,s.open?1:.28,.29,.76,{add:1});
 for(const [x,z0] of [[-4.5,-7.8],[5.2,6.5]])for(let k=0;k<4;k++){const u=mod(t*.28+k/4,1);air.put(0,x+.17*Math.sin(t+k)*u,.09+u*1.6,z0+.12*u,.12+.36*u,.55,.65,.75,.1*Math.sin(Math.PI*u),{rot:k+t*.30});}
 air.end();
 const C=stage.cam,c=s.camera;C.position.set(c.x,c.y,c.z);C.up.set(0,1,0);C.lookAt(0,c.lookY,c.lookZ);C.fov=c.fov;C.updateProjectionMatrix();C.updateMatrixWorld();
}
function hud(t){
 const s=stateAt(t),radar={me:{x:0,z:s.z,yaw:0},roads:[[0,-35,0,16,7.9],[-6,9,6,9,2.1]],metres:19,blips:[{x:0,z:5.4,c:s.arrived?'#5cffa4':'#ffd456',r:12}]};
 drawRadar($('radar'),radar);
 stars.forEach(({g,s:star},i)=>{star.style.opacity=i<s.progress?1:.09;const a=i===0?t-STOP:i===1?t-OPEN_END:t-ARRIVE;g.setAttribute('transform',`scale(${i<s.progress?1+.18*Math.exp(-Math.max(0,a)*7)*Math.sin(Math.max(0,a)*12):1})`);});
 label.textContent=s.arrived?'ENTREGA 1/1':s.open?'PORTÃO LIVRE':'ENTREGA 0/1';
 const pr=$('prompt');pr.style.visibility=t>2.25&&t<OPEN_END?'visible':'hidden';pr.style.opacity=smooth(2.25,2.65,t)*(1-smooth(4.75,OPEN_END,t)); if(btn)btn.style.transform=`scale(${1+.07*Math.sin(t*4.5)})`;
 const b=t-ARRIVE,show=b>=0,T=$('title'),S=$('sub');T.style.visibility=show?'visible':'hidden';S.style.visibility=show?'visible':'hidden';T.style.opacity=smooth(0,.23,b);T.style.transform=`scale(${.90+.10*smooth(0,.3,b)+.022*Math.exp(-Math.max(0,b)*5)*Math.sin(Math.max(0,b)*12)})`;S.style.opacity=smooth(.13,.43,b);
}
function renderAt(t){stage.render(t,pose,{ghost:.12,back:1/60});hud(t);}
await document.fonts.ready;
function metrics(t){
 const s=stateAt(t),C=stage.cam;sedan.g.updateMatrixWorld(true);box.setFromObject(sedan.body);const p=[];
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])p.push(new V3(x,y,z).project(C));
 return {t,z:s.z,gate:s.gate,front:s.z+CAR_FRONT,carHeight:box.max.y,progress:s.progress,frame:p.map(v=>[v.x,v.y]),cut:s.cut,arrived:s.arrived};
}
window.seek=t=>{renderAt(t);return metrics(t)};
window.addEventListener('hf-seek',e=>window.seek(e.detail.time));window.seek(0);
