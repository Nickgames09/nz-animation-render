"""Closed original native Roblox sequence candidate; no rendering or live office."""
import argparse,json,hashlib,sys
from pathlib import Path
import base_cena as base
class Error(ValueError):pass
def require(x,m):
 if not x:raise Error(m)
M={'galeria-bairro':{'moletom-azul','bob-verde'},'cafe-bairro':{'cacheado-ciano','coques-rosa'}}
POSES={'apontar','reacao','encolher-ombros'};CAM={'geral-frente':0,'obliquo-esq':-10,'obliquo-dir':10}
def validate(p):
 base.exact_fields(p,{'versao','motor','cenario','duracao_s','fps','atores','props','planos'})
 require(type(p['versao']) is int and p['versao']==3 and p['motor']=='roblox-nativo' and type(p['cenario']) is str and p['cenario'] in M,'rota/cenário')
 require(type(p['duracao_s']) is int and p['duracao_s']==4 and type(p['fps']) is int and p['fps']==60,'somente 4s60')
 require(isinstance(p['atores'],list) and len(p['atores'])==2,'dupla')
 for a in p['atores']:
  base.exact_fields(a,{'personagem','lugar','gesto'});require(all(type(a[k])is str for k in a) and a['gesto']in POSES,'ator/pose')
 require({a['personagem']for a in p['atores']}==M[p['cenario']] and {a['lugar']for a in p['atores']}=={'esquerda','direita'} and len({a['gesto']for a in p['atores']})==2,'cast/slot/pose')
 allowed='mesa-globo' if p['cenario']=='galeria-bairro' else 'mesa-livros'
 require(p['props']==[{'modelo':allowed,'lugar':'fundo-centro'}],'prop/cenário')
 require(isinstance(p['planos'],list) and len(p['planos'])==3,'3 planos')
 seen=set()
 for i,q in enumerate(p['planos']):
  base.exact_fields(q,{'camera','inicio','fim'});require(type(q['camera'])is str and q['camera']in CAM and q['camera']not in seen and type(q['inicio'])is int and type(q['fim'])is int and q['inicio']==80*i and q['fim']==80*(i+1),'câmera/corte fechado')
  seen.add(q['camera'])
 return p
def prepare(p,origin,raw):
 validate(p);old={k:v for k,v in p.items() if k not in ('props','planos')};old['versao']=1
 old['atores']=[{**x,'gesto':'reacao' if x['gesto']=='encolher-ombros' else x['gesto']} for x in p['atores']]
 source=base.read_source(origin,old);files=base.prepare(old,source,raw);s=files['scene.mjs'].decode()
 def swap(a,b):
  nonlocal s
  require(s.count(a)==1,'divergência API '+a[:60]);s=s.replace(a,b)
 # The inherited base compiles existing original cafe/gallery stage and cast. No old actions/dialogue.
 start=s.index('const pedido=');end=s.index(';\nconst cast=',start)
 payload=json.dumps(p,ensure_ascii=True,separators=(',',':'))
 prop="const scenery=[...scene.children];\nconst propDesk=PROPS.desk(scene,0,-3.25,0,{paper:false,pencil:null});\nconst propTarget=PROPS.globe(scene,0,2.36,-3.25);\n"
 if p['cenario']=='cafe-bairro':prop="const scenery=[...scene.children];\nconst propDesk=PROPS.desk(scene,0,-2.70,0,{paper:false,pencil:null});\nconst propTarget=PROPS.books(scene,0,2.36,-2.70,0);\n"
 s=s[:start]+prop+'const pedido='+payload+s[end:]
 swap("import {stateAt} from './timeline.mjs';","import {stateAt} from './timeline.mjs';\nimport {actingAt} from './acting.mjs';")
 swap("const samples=ranges[a.gesto]","const samples=ranges[a.gesto==='encolher-ombros'?'reacao':a.gesto]")
 swap("pose(K,{...base,x,y:0,z:0,yaw:a.lugar==='esquerda'?12:-18,sq:1,","const directed=directedPose(a.gesto,t,pedido.duracao_s);\n  pose(K,{...base,x,y:0,z:0,yaw:a.lugar==='esquerda'?12:-18,sq:1,")
 if p['cenario']=='cafe-bairro':swap("pose(K,{...base,x,y:0,z:0,yaw:","pose(K,{...base,x,y:0,z:.65,yaw:")
 swap("face:a.gesto==='reacao'?'happy':'smile'});","face:a.gesto==='reacao'?'happy':'smile',...(directed??{})});")
 # Use exact previous native keyframe motion with a single native shrug upper-body accent.
 insert=s.index('function poseCena(')
 s=s[:insert]+'''function directedPose(g,t,d){
 if(g!=='encolher-ombros')return actingAt(g,t,d);
 const a=actingAt('reacao',t,d),native=POSES.shrug(),w=Math.max(0,1-Math.abs(t/d-.52)/.20),u=.58*w*w*(3-2*w);
 const upper=(k)=>a[k].map((v,i)=>v+(native[k][i]-v)*u);
 const l=upper('armL'),r=upper('armR');l[1]=Math.min(l[1],10);r[1]=Math.min(r[1],10);
 return {...a,armL:l,armR:r,head:upper('head'),lean:a.lean+(native.lean-a.lean)*u,roll:a.roll+(native.roll-a.roll)*u};
}
'''+s[insert:]
 a=s.index('function fitLayout()');b=s.index('window.seek=seekCena;',a)
 hooks=Path(__file__).with_name('camera-hooks.js').read_text()
 s=s[:a]+hooks+'\n'+s[b:]
 files['scene.mjs']=s.encode();files['acting.mjs']=Path(__file__).with_name('acting.mjs').read_bytes()
 r=json.loads(files['recibo.json']);r.update(versao=3,status='PREPARADO_CANDIDATO',qa_artistico='PENDENTE',renderizado=False,publicacao=False,planos=p['planos'],sha256_arquivos={k:base.sha(v) for k,v in files.items() if k!='recibo.json'})
 files['recibo.json']=json.dumps(r,indent=2,ensure_ascii=False).encode();return files
def main():
 a=argparse.ArgumentParser(description=__doc__);a.add_argument('pedido',type=Path);a.add_argument('--origem',type=Path,default=Path(__file__).with_name('source'));a.add_argument('--saida',type=Path,required=True);v=a.parse_args()
 try:
  raw=v.pedido.read_bytes();require(len(raw)<=16384,'JSON muito grande');p=validate(json.loads(raw,object_pairs_hook=base.no_duplicates,parse_constant=lambda x:(_ for _ in ()).throw(Error('JSON inválido'))));f=prepare(p,v.origem,raw)
  v.saida.mkdir(parents=True,exist_ok=False)
  for n,b in f.items():(v.saida/n).write_bytes(b)
  print('PREPARADO CANDIDATO SEM RENDER');return 0
 except (ValueError,TypeError,KeyError,OSError) as e:print('BLOQUEADO:',e,file=sys.stderr);return 1
if __name__=='__main__':raise SystemExit(main())
