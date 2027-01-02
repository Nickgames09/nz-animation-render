#!/usr/bin/env python3
"""Compile a closed NZ Roblox scene request against the audited V4 source.
No network, subprocess, render, publication, or free-form code from the request.
"""
from pathlib import Path
import argparse
import hashlib
import json
import sys

PINS={
 "scene.mjs":"b22594046d4c39b8163bb1f27f47677e9bb3f0c3182a48f3cfad966e17b5d936",
 "timeline.mjs":"b5a848f1675ed2e6cbf1b6c6247ef299c0787f902b0af1cd80ca28240607e087",
 "prepare.mjs":"9c7f6d21e69254272247fd779c2a0fdb2302cb0abd49eda54439c104e0e5fd9b",
}
MOTOR_PIN="be497b86c8737e3fdca69ff3f7dbc726456f125b"
PERSONAGENS={"moletom-azul","bob-verde"}
LUGARES={"esquerda","direita"}
GESTOS={"respirar","observar","reacao","apontar"}

def sha(data):
 return hashlib.sha256(data).hexdigest()

def read_source(path):
 result={}
 for name,expected in PINS.items():
  data=(path/name).read_bytes()
  if sha(data)!=expected: raise ValueError("Fonte original divergente: "+name)
  result[name]=data
 return result

def exact_fields(obj,keys):
 if not isinstance(obj,dict) or set(obj)!=set(keys): raise ValueError("Campos fora do contrato")
def validate(obj):
 exact_fields(obj,{"versao","motor","cenario","duracao_s","fps","atores"})
 if type(obj["versao"]) is not int or obj["versao"]!=1 or obj["motor"]!="roblox-nativo" or obj["cenario"]!="galeria-bairro": raise ValueError("Versão, motor ou cenário desconhecido")
 if type(obj["fps"]) is not int or obj["fps"]!=60 or type(obj["duracao_s"]) is not int or not 4<=obj["duracao_s"]<=12: raise ValueError("60 FPS; duração inteira de 4–12s")
 actors=obj["atores"]
 if not isinstance(actors,list) or not 1<=len(actors)<=2: raise ValueError("Um ou dois atores")
 seen=set()
 for a in actors:
  exact_fields(a,{"personagem","lugar","gesto"})
  for k,allowed in (("personagem",PERSONAGENS),("lugar",LUGARES),("gesto",GESTOS)):
   if not isinstance(a[k],str) or a[k] not in allowed: raise ValueError("ID inválido: "+k)
  if a["lugar"] in seen: raise ValueError("Atores não podem ocupar o mesmo lugar")
  seen.add(a["lugar"])
 return obj

def one_line(src,prefix):
 lines=[line for line in src.splitlines() if line.startswith(prefix)]
 if len(lines)!=1: raise ValueError("Bloco original ausente: "+prefix)
 return lines[0]

def compile_scene(obj,source):
 src=source["scene.mjs"].decode("utf-8")
 stage=one_line(src,"const stage=makeStage")
 a=one_line(src,"const A=makeKid").removeprefix("const A=").removesuffix(";")
 b=one_line(src,"const B=makeKid").removeprefix("const B=").removesuffix(";")
 # Retain exact original gallery geometry. The old interactive prop and narrative
 # captions are intentionally excluded; both actors are selected independently.
 gallery=src[src.index("// Original neighborhood gallery"):src.index("const stand=group")]
 data=json.dumps(obj,sort_keys=True,separators=(",",":"),ensure_ascii=True)
 return f"""// Prepared by NZ Cena, from audited native Roblox V4; no original story.
import {{stateAt}} from './timeline.mjs';
{stage}
const PERSONAGENS={{'moletom-azul':()=>{a},'bob-verde':()=>{b}}};
{gallery}
const pedido={data};
const cast=pedido.atores.map(a=>({{...a,K:PERSONAGENS[a.personagem]()}}));
for(const a of cast)scene.add(a.K.root);
const floorBox=new THREE.Box3();
const blend=(a,b,w)=>a.map((x,i)=>x+(b[i]-x)*w);
const ranges={{respirar:[0,0],observar:[.35,5.6],reacao:[10.85,11.45],apontar:[5.50,6.03]}};
const baseCamera=[-6.506362579862037,5.5,16.914467174146353,0,3.05,0];
let spacing=1.95,cameraXYZ=baseCamera,layout=null;
function overlapRatio(a,b){{
 const area=q=>(q[2]-q[0])*(q[3]-q[1]);
 return Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))/Math.min(area(a),area(b));
}}
function projectBox(b,dx=0){{
 const xs=[],ys=[];
 for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){{
  const p=new THREE.Vector3(x+dx,y,z).project(camera);xs.push(p.x);ys.push(p.y);
 }}
 return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
}}
function screenBox(K){{return projectBox(new THREE.Box3().setFromObject(K.root));}}
function poseCena(raw,center=false){{
 const t=Math.max(0,Math.min(pedido.duracao_s-1/pedido.fps,raw));
 const report=[];
 for(const [i,a] of cast.entries()){{
  const K=a.K,base=POSES.stand(t,i*1.4),phase=.5-.5*Math.cos(2*Math.PI*t/1.75+i*1.2);
  const samples=ranges[a.gesto],s0=stateAt(samples[0]),s1=stateAt(samples[1]);
  const weight=a.gesto==='respirar'?0:0.12+0.84*phase;
  // Native poses, not movement of the camera. Smooth anticipation, clear gesture,
  // follow-through and retract; stance is planted throughout this fixture.
  const gesture=a.gesto==='apontar'?POSES.point(t*.6,i):a.gesto==='observar'?POSES.shrug():a.gesto==='reacao'?POSES.cheer(t*.55,i):base;
  const expressive=mix(base,gesture,weight);
  const head=blend(expressive.head,blend(s0.bHead,s1.bHead,phase),.5*weight);
  const right=expressive.armR,left=expressive.armL;
  const x=center?0:(cast.length===1?0:a.lugar==='esquerda'?-spacing:spacing);
  K.elbowL.rotation.set(0,0,0);K.elbowR.rotation.set(0,0,0);
  pose(K,{{...expressive,x,y:0,z:0,yaw:a.lugar==='esquerda'?12:-18,sq:1,
    legL:[0,0,4],legR:[0,0,4],head,armL:left,armR:right,
    face:a.gesto==='reacao'?'happy':'smile'}});
  K.root.updateMatrixWorld(true);
  const floor=k=>floorBox.setFromObject(K['knee'+k]).min.y;
  K.root.position.y-=Math.min(floor('L'),floor('R'));K.root.updateMatrixWorld(true);
  report.push({{personagem:a.personagem,lugar:a.lugar,feet:[floor('L'),floor('R')]}});
 }}
 return {{t,atores:report}};
}}
function setCamera(c){{
 camera.position.set(...c.slice(0,3));camera.lookAt(...c.slice(3));camera.updateMatrixWorld();
}}
function fitLayout(){{
 // Preflight actual native world boxes at every frame. All camera candidates
 // are fixed for the complete scene; no per-frame reframing or reduced QA.
 const states=[];
 for(let f=0;f<pedido.duracao_s*pedido.fps;f++){{
  poseCena(f/pedido.fps,true);
  states.push(cast.map(a=>new THREE.Box3().setFromObject(a.K.root)));
 }}
 const candidates=[];
 const angles=[8,14,21,0],distance=Math.hypot(baseCamera[0],baseCamera[2]);
 for(const angle of angles)for(const scale of [.86,.94,1,1.08,1.16,1.24,1.32,1.40])for(const gap of [2.05,2.35,2.65,2.95,3.25]){{
  const rad=angle*Math.PI/180;
  const c=[-Math.sin(rad)*distance*scale,baseCamera[1],Math.cos(rad)*distance*scale,...baseCamera.slice(3)];setCamera(c);
  let maxOverlap=0,maxX=0,maxY=0,minHeight=Infinity;
  for(const state of states){{
   const boxes=state.map((b,i)=>projectBox(b,cast.length===1?0:cast[i].lugar==='esquerda'?-gap:gap));
   for(const b of boxes){{maxX=Math.max(maxX,Math.abs(b[0]),Math.abs(b[2]));maxY=Math.max(maxY,Math.abs(b[1]),Math.abs(b[3]));minHeight=Math.min(minHeight,b[3]-b[1]);}}
   if(boxes.length===2)maxOverlap=Math.max(maxOverlap,overlapRatio(...boxes));
  }}
  candidates.push({{angle,scale,spacing:gap,camera:c,maxOverlap,maxX,maxY,minHeight}});
 }}
 const valid=candidates.filter(q=>q.maxOverlap<=.025&&q.maxX<=.90&&q.maxY<=.88).sort((a,b)=>b.minHeight-a.minHeight||a.scale-b.scale||a.spacing-b.spacing);
 if(!valid.length)throw Error('Nenhum layout nativo passou: '+JSON.stringify(candidates));
 layout=valid[0];spacing=layout.spacing;cameraXYZ=layout.camera;setCamera(cameraXYZ);
 return {{...layout,frames:states.length,candidates:candidates.length}};
}}
const layoutProof=fitLayout();
function landmarkPixels(){{
 const coord=v=>{{v.project(camera);return [(v.x+1)*360,(1-v.y)*640];}};
 return cast.flatMap(a=>[coord(a.K.head.getWorldPosition(new THREE.Vector3())),
  coord(a.K.elbowL.localToWorld(new THREE.Vector3(0,-.38,0))),
  coord(a.K.elbowR.localToWorld(new THREE.Vector3(0,-.38,0)))]);
}}
function motionPreflight(){{
 const states=[];
 for(let f=0;f<pedido.duracao_s*pedido.fps;f++){{poseCena(f/pedido.fps);states.push(landmarkPixels());}}
 let minSum=Infinity,minPeak=Infinity;
 for(let f=0;f+29<states.length;f++){{
  const ranges=states[0].map((_,i)=>{{
   const xy=states.slice(f,f+30).map(q=>q[i]),x=xy.map(v=>v[0]),y=xy.map(v=>v[1]);
   return Math.hypot(Math.max(...x)-Math.min(...x),Math.max(...y)-Math.min(...y));
  }});
  minSum=Math.min(minSum,ranges.reduce((a,b)=>a+b,0));minPeak=Math.min(minPeak,Math.max(...ranges));
 }}
 // This is an extra geometry gate, not a substitute for decoded freeze QA.
 return {{minSum,minPeak,windowFrames:30}};
}}
const motionProof=motionPreflight();
if(cast.some(a=>a.gesto!=='respirar')&&(motionProof.minSum<55||motionProof.minPeak<18))throw Error('Gestures insufficient before render: '+JSON.stringify(motionProof));
function seekCena(raw){{
 const info=poseCena(raw);setCamera(cameraXYZ);
 stage.render();return {{...info,boxes:cast.map(a=>screenBox(a.K)),layout:layoutProof,motionProof}};
}}
window.seek=seekCena;window.addEventListener('hf-seek', e=>seekCena(e.detail.time));seekCena(window.__hfThreeTime||0);
""".encode()

def prepare(obj,source,raw):
 scene=compile_scene(obj,source)
 prep=source["prepare.mjs"].decode().replace("import {DURATION} from './timeline.mjs';",f"const DURATION={obj['duracao_s']};",1)
 if f"const DURATION={obj['duracao_s']};" not in prep: raise ValueError("Duração não adaptada")
 files={"scene.mjs":scene,"timeline.mjs":source["timeline.mjs"],"prepare.mjs":prep.encode()}
 receipt={"versao":1,"status":"PREPARADO","renderizado":False,"publicacao":False,"qa_artistico":"PENDENTE","motor_pin":MOTOR_PIN,"sha256_pedido":sha(raw),"sha256_fontes":PINS,"sha256_arquivos":{k:sha(v) for k,v in files.items()},"quadros_planejados":obj["duracao_s"]*obj["fps"]}
 files["recibo.json"]=(json.dumps(receipt,sort_keys=True,indent=2)+"\n").encode()
 return files

def no_duplicates(pairs):
 out={}
 for k,v in pairs:
  if k in out: raise ValueError("Campo repetido")
  out[k]=v
 return out

def main():
 p=argparse.ArgumentParser(description=__doc__)
 p.add_argument("comando",choices=["validar","preparar"]);p.add_argument("pedido",type=Path)
 p.add_argument("--origem",type=Path,default=Path(__file__).resolve().parent)
 p.add_argument("--saida",type=Path)
 args=p.parse_args()
 try:
  raw=args.pedido.read_bytes()
  if len(raw)>16_384: raise ValueError("Pedido excede 16 KiB")
  obj=validate(json.loads(raw,object_pairs_hook=no_duplicates))
  source=read_source(args.origem)
  if args.comando=="preparar":
   if args.saida is None: raise ValueError("--saida é obrigatório")
   files=prepare(obj,source,raw)
   args.saida.mkdir(parents=True,exist_ok=False)
   for name,content in files.items(): (args.saida/name).write_bytes(content)
  elif args.saida is not None: raise ValueError("--saida só para preparar")
  print(json.dumps({"status":"PREPARADO" if args.comando=="preparar" else "VALIDO","renderizado":False,"publicacao":False,"quadros_planejados":obj["duracao_s"]*obj["fps"]},ensure_ascii=False))
 except (ValueError,OSError,TypeError,KeyError) as exc:
  print(f"REJEITADO: {exc}",file=sys.stderr);return 2
 return 0
if __name__=='__main__': sys.exit(main())
