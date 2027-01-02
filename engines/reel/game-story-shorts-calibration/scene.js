const {clamp,hash}=RS;let T;
// PINNED_GAME_HELPERS
let renderer,scene,camera,rig,st;
const mat=fn=>new T.MeshLambertMaterial({map:pix(fn)});
function build(){T=THREE;
 renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,alpha:true});renderer.setSize(360,640,false);renderer.setPixelRatio(1);renderer.setClearColor(0,0);scene=new T.Scene();camera=new T.PerspectiveCamera(47,720/1280,.08,80);
 const light=new T.DirectionalLight('#fff2df',2.25);light.position.set(-7,12,8);scene.add(light,new T.HemisphereLight('#e4f7ff','#9f9d96',1.55));
 const floor=mat((x,y)=>[x===0||y===0?'#65798a':'#b5c8ce',(hash(x*13+y*37)-.5)*.09]);
 const tiles=[];for(let x=-8;x<=8;x++)for(let z=-10;z<=10;z++)tiles.push([x,-.5,z,1,1,1,0]);
 scene.add(R3.instances(new T.BoxGeometry(1,1,1),floor,tiles));
 const foot=mat((x,y)=>['#405978',(hash(x*2+y*15)-.5)*.08]);
 const plate=mat((x,y)=>[(x+y)%7<2?'#698ca7':'#b8d2dd',0]);
 const payload=mat((x,y)=>[x<3||x>12||y<3||y>12?'#be6925':(x+y)%8<3?'#f9d077':'#de9340',0]);
 rig=G.construct(T,{foot,plate,payload});scene.add(rig.group);
}
function draw(g,k){const i=Math.min(539,Math.round(k.t*60));st=P.state(i,STORY.calibration.profile);G.pose(T,rig,camera,st);renderer.render(scene,camera);renderer.getContext().finish();
 g.fillStyle=RS.vgrad(g,[[0,'#c8e6ec'],[1,'#f1f0df']],0,900);g.fillRect(0,0,720,1280);g.imageSmoothingEnabled=false;g.drawImage(renderer.domElement,0,0,720,1280);g.imageSmoothingEnabled=true;
}
const Q=4,R=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x/Q)*Q,Math.round(y/Q)*Q,Math.round(w/Q)*Q,Math.round(h/Q)*Q);},tx=(g,s,x,y,c='#fff',px=4,o={})=>PX.draw(g,s,x,y,px,c,{shadow:'#202c2b',...o});
RS.cues=()=>[];
RS.define({three:true,res:[360,640],scenes:Array(3).fill(draw),transition:'cut',init:build,caption(g){R(g,44,50,632,110,'#2a414f');tx(g,'BANCADA DE TESTE',360,70,'#eef6df',5,{align:'center'});tx(g,'CALIBRACAO MECANICA',360,116,'#a9dce9',4,{align:'center'});}});
window.NZ_GAME_CAL={qa:()=>({...G.audit(T,rig,camera),state:st,source:[renderer.domElement.width,renderer.domElement.height]}),source:()=>renderer.domElement,setVisible:v=>rig.payload.visible=v};
