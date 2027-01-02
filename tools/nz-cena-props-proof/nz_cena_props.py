"""Opt-in native Roblox prop library extension; exact existing scene compiler/template."""
import argparse,json,hashlib,sys
from pathlib import Path
import base_cena as base
CATALOG={'mesa-globo':{'lugar':'fundo-centro','status':'candidate_static_no_contact','source':'native PROPS.desk/globe','engine_pin':'e225238a715e5533c0c8f1579eb159a2b849760a','template_blob':'b2cc58b0ddff32bf39087e473e6dd9e41be960e4'}}
def validate(p):
 base.exact_fields(p,{'versao','motor','cenario','duracao_s','fps','atores','props'})
 if p['versao']!=2 or type(p['versao']) is not int:raise ValueError('versao 2 requerida')
 old={k:v for k,v in p.items() if k!='props'};old['versao']=1;base.validate(old)
 if not isinstance(p['props'],list) or len(p['props'])>1:raise ValueError('0–1 prop composto')
 for prop in p['props']:
  base.exact_fields(prop,{'modelo','lugar'})
  if p['cenario']!='galeria-bairro' or prop['modelo']!='mesa-globo' or prop['lugar']!='fundo-centro':raise ValueError('prop/local/cenário não homologado')
 return p
PROP="""// Native props in the original kit, not new meshes. Rear-center, stationary.
const propDesk=PROPS.desk(scene,0,-3.25,0,{paper:false,pencil:null});
const propGlobe=PROPS.globe(scene,0,2.36,-3.25);
const propsGeometry=[propDesk,propGlobe];
"""
GATE="""// Geometry-only preflight: verify every native pose and fixed prop placement.
function propsGeometryGate(){
 const props=propsGeometry.map(x=>new THREE.Box3().setFromObject(x));
 const desk=props[0],globe=props[1];
 if(Math.abs(desk.min.y)>.02||Math.abs(desk.max.y-globe.min.y)>.02)throw Error('native prop support not on desk/floor');
 const box=desk.clone().union(globe);
 const screen=projectBox(box), targetScreen=projectBox(globe);
 const area=b=>Math.max(0,b[2]-b[0])*Math.max(0,b[3]-b[1]);
 const intersection=(a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];
 let maxCover=0,minSeparation=Infinity,maxFoot=0,frames=0;
 for(let f=0;f<pedido.duracao_s*pedido.fps;f++){
  const st=poseCena(f/pedido.fps);setCamera(cameraXYZ);
  let covered=0;
  for(const a of cast){
   const b=new THREE.Box3().setFromObject(a.K.root);
   // AABB is conservative. Negative clearance means intersection in all axes.
   const distance=Math.max(box.min.x-b.max.x,b.min.x-box.max.x,box.min.y-b.max.y,b.min.y-box.max.y,box.min.z-b.max.z,b.min.z-box.max.z);
   minSeparation=Math.min(minSeparation,distance);
   if(distance<.08)throw Error('native actor/prop collision frame '+f);
   covered+=area(intersection(targetScreen,projectBox(b)));
  }
  for(const a of st.atores)maxFoot=Math.max(maxFoot,...a.feet.map(Math.abs));
  maxCover=Math.max(maxCover,covered/area(targetScreen));frames++;
 }
 if(screen[0]<-.98||screen[2]>.98||screen[1]<-.95||screen[3]>.95||maxCover>.50||maxFoot>.025)throw Error('prop crop/visibility or support gate '+JSON.stringify({screen,maxCover,maxFoot}));
 return {frames,minSeparation,maxCover,maxFoot,deskSupport:desk.min.y,globeSupport:globe.min.y-desk.max.y,screen,targetScreen,method:'native world AABB; conservative projected area, not pixels'};
}
const propsProof=propsGeometryGate();
function propsAt(){
 const desk=new THREE.Box3().setFromObject(propDesk),globe=new THREE.Box3().setFromObject(propGlobe),all=desk.clone().union(globe),screen=projectBox(all),targetScreen=projectBox(globe);
 const area=(targetScreen[2]-targetScreen[0])*(targetScreen[3]-targetScreen[1]);let cover=0,minSeparation=Infinity;
 for(const x of cast){
  const b=new THREE.Box3().setFromObject(x.K.root),q=projectBox(b);
  minSeparation=Math.min(minSeparation,Math.max(all.min.x-b.max.x,b.min.x-all.max.x,all.min.y-b.max.y,b.min.y-all.max.y,all.min.z-b.max.z,b.min.z-all.max.z));
  cover+=Math.max(0,Math.min(q[2],targetScreen[2])-Math.max(q[0],targetScreen[0]))*Math.max(0,Math.min(q[3],targetScreen[3])-Math.max(q[1],targetScreen[1]));
 }
 return {minSeparation,cover:cover/area,deskSupport:desk.min.y,globeSupport:globe.min.y-desk.max.y,screen,targetScreen};
}

"""
def prepare(p,origin,raw):
 validate(p)
 old={k:v for k,v in p.items() if k!='props'};old['versao']=1
 source=base.read_source(origin,old)
 files=base.prepare(old,source,raw)
 if p['props']:
  s=files['scene.mjs'].decode()
  def insert(anchor,text):
   nonlocal s
   if s.count(anchor)!=1:raise ValueError('base compiler API divergiu')
   s=s.replace(anchor,text+anchor)
  insert('const pedido=',PROP)
  # Native pose keys only, opt-in via existing explicit gesture IDs.
  s=s.replace("import {stateAt} from './timeline.mjs';","import {stateAt} from './timeline.mjs';\nimport {actingAt} from './acting.mjs';")
  oldpose="pose(K,{...base,x,y:0,z:0,yaw:a.lugar==='esquerda'?12:-18,sq:1,"
  newpose="const directed=actingAt(a.gesto,t,pedido.duracao_s);\n  pose(K,{...base,x,y:0,z:0,yaw:a.lugar==='esquerda'?12:-18,sq:1,"
  if s.count(oldpose)!=1:raise ValueError('native pose anchor differs')
  s=s.replace(oldpose,newpose)
  oldface="face:a.gesto==='reacao'?'happy':'smile'});"
  newface="face:a.gesto==='reacao'?'happy':'smile',...(directed??{})});"
  if s.count(oldface)!=1:raise ValueError('native pose face anchor differs')
  s=s.replace(oldface,newface)
  # Native projected wrist/head and feet; no pixels claimed by this analytic gate.
  s=s.replace("function seekCena(raw){","function actingProbes(){return cast.map(a=>{const K=a.K,point=(o,v)=>o.localToWorld(new THREE.Vector3(...v)).project(camera).toArray(),world=(o,v)=>o.localToWorld(new THREE.Vector3(...v)).toArray();return {head:point(K.head,[0,0,.72]),left:point(K.elbowL,[0,-.66,0]),right:point(K.elbowR,[0,-.66,0]),feetL:world(K.kneeL,[0,-.95,.05]),feetR:world(K.kneeR,[0,-.95,.05])}})}\nfunction seekCena(raw){")
  files['acting.mjs']=Path(__file__).with_name('acting.mjs').read_bytes()

  # Fixed frontal camera preset: prop between the actors; no per-frame camera correction.
  oldcam='const baseCamera=[-6.506362579862037,5.5,16.914467174146353,0,3.05,0]';newcam='const baseCamera=[0,5.5,18.122,0,3.05,0]'
  if s.count(oldcam)!=1:raise ValueError('preset base divergente')
  s=s.replace(oldcam,newcam)
  # With a prop, even a single actor uses its selected lateral slot.
  s=s.replace("cast.length===1?0:a.lugar==='esquerda'?-spacing:spacing","a.lugar==='esquerda'?-spacing:spacing")
  s=s.replace("cast.length===1?0:cast[i].lugar==='esquerda'?-gap:gap","cast[i].lugar==='esquerda'?-gap:gap")
  s=s.replace('for(const scale of [1,1.08,1.16,1.24,1.32,1.40])for(const gap of [2.35,2.65,2.95,3.25])','for(const scale of [1,1.08,1.16,1.24,1.32,1.40,1.48,1.56,1.64])for(const gap of [2.35,2.65,2.95,3.25,3.55,3.85,4.15,4.45])')
  q='let maxOverlap=0,maxX=0,maxY=0,minHeight=Infinity;'
  s=s.replace(q,q+'''let maxPropCover=0;const propProj=projectBox(new THREE.Box3().setFromObject(propGlobe));const propArea=(propProj[2]-propProj[0])*(propProj[3]-propProj[1]);''')
  q='for(const b of boxes){maxX='
  s=s.replace(q,'''maxPropCover=Math.max(maxPropCover,boxes.reduce((sum,b)=>sum+Math.max(0,Math.min(b[2],propProj[2])-Math.max(b[0],propProj[0]))*Math.max(0,Math.min(b[3],propProj[3])-Math.max(b[1],propProj[1])),0)/propArea);
   for(const b of boxes){maxX=''')
  s=s.replace('camera:c,maxOverlap,maxX,maxY,minHeight}', 'camera:c,maxOverlap,maxX,maxY,minHeight,maxPropCover}')
  s=s.replace('q.maxOverlap<=.025&&q.maxX<=.90&&q.maxY<=.88','q.maxOverlap<=.025&&q.maxX<=.90&&q.maxY<=.88&&q.maxPropCover<=.50&&q.minHeight>=.45')
  anchor='const layoutProof=fitLayout();'
  if s.count(anchor)!=1:raise ValueError('layout base divergente')
  s=s.replace(anchor,anchor+'\n'+GATE)
  s=s.replace('layout:layoutProof','layout:layoutProof,props:propsProof,propsFrame:propsAt(),threeRevision:THREE.REVISION,acting:actingProbes()')
  files['scene.mjs']=s.encode()
 receipt=json.loads(files['recibo.json'])
 receipt.update(versao=2,status='PREPARADO_CANDIDATO',props=p['props'],qa_geometria='PENDENTE_EXECUCAO',qa_artistico='PENDENTE',renderizado=False,publicacao=False,sha256_arquivos={k:base.sha(v) for k,v in files.items() if k!='recibo.json'})
 files['recibo.json']=(json.dumps(receipt,indent=2,ensure_ascii=False)+'\n').encode()
 return files
def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('comando',choices=['validar','preparar']);ap.add_argument('pedido',type=Path);ap.add_argument('--origem',type=Path,default=Path(__file__).with_name('source'));ap.add_argument('--saida',type=Path);a=ap.parse_args()
 try:
  b=a.pedido.read_bytes()
  if len(b)>16384:raise ValueError('pedido excede 16kb')
  p=validate(json.loads(b,object_pairs_hook=base.no_duplicates,parse_constant=lambda x:(_ for _ in ()).throw(ValueError('número inválido'))))
  files=prepare(p,a.origem,b)
  if a.comando=='preparar':
   if a.saida is None:raise ValueError('--saida obrigatório')
   a.saida.mkdir(parents=True,exist_ok=False)
   for k,v in files.items():(a.saida/k).write_bytes(v)
  print(json.dumps({'status':'PREPARADO_CANDIDATO' if a.comando=='preparar' else 'VALIDO','publicacao':False,'renderizado':False,'qa_artistico':'PENDENTE'}));return 0
 except (ValueError,OSError,TypeError,KeyError) as e:print('BLOQUEADO:',e,file=sys.stderr);return 1
if __name__=='__main__':sys.exit(main())
