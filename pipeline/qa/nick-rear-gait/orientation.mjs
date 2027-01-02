// Optional orientation vocabulary. Trusted engine configuration only; never read allowRear from Geo JSON.
const FRONT=Object.freeze({'frente':0,'3-4-direita':.5,'3-4-esquerda':-.5,'perfil-direita':1,'perfil-esquerda':-1});
const REAR=Object.freeze({'costas':0,'costas-3-4-direita':1,'costas-3-4-esquerda':-1});
const own=(x,k)=>Object.hasOwn(x,k);
const fail=()=>{throw Error('NZ orientação não suportada / aguarda QA')};
export function orientationOptions(item,p,native,allowRear=false){
 if(!own(item,'orientacao'))return native;
 const key=item.orientacao,events=own(item,'atuacao')?item.atuacao:[],x=own(item,'x')?item.x:0;
 if(typeof key!=='string'||own(item,'turn')||p.alavanca||!Array.isArray(events))fail();
 if(own(FRONT,key)){
  if(events.some(e=>!Array.isArray(e)||e.length<3||e[1]==='virar'&&(!Number.isFinite(e[2])||Math.abs(e[2])>1)))fail();
  return {...native,turn:FRONT[key]};
 }
 if(allowRear!==true||!own(REAR,key)||item.id!=='nick'||p.atores?.length!==1||p.fala||item.objeto||own(item,'reduzir')||own(item,'gaze')||(item.opcoes!==undefined&&(!item.opcoes||typeof item.opcoes!=='object'||Array.isArray(item.opcoes)||Object.keys(item.opcoes).length))||(own(item,'pose')&&item.pose!=='down')||!Number.isFinite(x)||!Number.isInteger(p.frames)||p.frames<=0)fail();
 if(events.length>1||events.some(e=>!Array.isArray(e)||e.length!==4||e[1]!=='andar'||REAR[key]===0||!Number.isFinite(e[0])||!Number.isFinite(e[2])||!Number.isFinite(e[3])||e[0]<0||Math.abs(e[3]-2)>1e-9||Math.abs(Math.abs(e[2]-x)-30)>1e-9||!Number.isFinite(native.scale??1)||Math.abs((native.scale??1)-1)>1e-9||e[0]+e[3]>p.frames/30+1e-6||Math.sign(e[2]-x)!==REAR[key]))fail();
 const {turn,headTurn,gaze,...old}=native;
 return {...old,outfit:'farmerVest',colors:{...native.colors,vest:'#294f52',shoeColor:'#714936'},headScale:1.24,pose:'down',poseOpts:{},spring:false,nzRearView:key};
}
