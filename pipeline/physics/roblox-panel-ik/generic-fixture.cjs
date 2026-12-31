// Neutral single-touch device interaction. No real production timeline, names, assets or story.
const {T,V,solve,evaluate,select}=require('./panel-ik.cjs');const {block}=require('./native-block.cjs');
function fixture(shoulder=[-.92,4.14,1.33],yaw=0){
 const root=new T.Group(),panel=new T.Group(),parent=new T.Group(),arm=new T.Group(),elbow=new T.Group();root.add(panel,parent);parent.add(arm);arm.add(elbow);parent.position.set(...shoulder);parent.rotation.y=yaw;elbow.position.y=-.68;
 const add=(p,geo,name,y=0)=>{const m=new T.Mesh(geo);m.name=name;m.position.y=y;p.add(m)};
 // actual makeKid generic sleeve and hand, and the same optional index protrusion geometry as the published gate.
 add(arm,block(.93,1.14,.98,{r:.13,y0:-.27,prof:[[0,.07],[.1,.07],[.14,0],[1,0]]}),'sleeve');
 add(elbow,block(.82,1.02,.84,{r:.14,y0:-.38}),'hand');
 add(elbow,block(.22,.24,.22,{r:.055}),'index',-.99);root.updateMatrixWorld(true);
 const smooth=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)};
 const states=Array.from({length:150},(_,f)=>{const t=f/30,reach=t<1.5?smooth(t/1.5):t<2.5?1:1-smooth((t-2.5)/2.49),contact=t>=1.8&&t<=2.2,dep=.045*Math.sin(Math.PI*smooth((t-1.8)/.4))*(contact?1:0);return {f,t,contact,target:V(-.20*(1-reach),3.38-.45*(1-reach),.38+.46*(1-reach)-dep)};});
 return {states,arm,elbow,panel,apply:(s,theta)=>solve({arm,elbow,panel,target:panel.localToWorld(s.target.clone()),theta})};
}
module.exports={fixture};
