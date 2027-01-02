"""Local/private NZ Cena pilot handoff. Not an office router. No rendering/submission."""
from pathlib import Path
import argparse,hashlib,json,subprocess,sys,tempfile
ROOT=Path(__file__).resolve().parent;PINS=json.loads((ROOT/'pins.json').read_text());MODELS={'moletom-azul','bob-verde'};ACTS={'apontar','reacao'};SLOTS={'esquerda','direita'}
class Error(ValueError):pass
def need(ok,m):
 if not ok:raise Error(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def blob(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def unique(p):
 d={}
 for k,v in p:
  need(k not in d,'chave JSON duplicada');d[k]=v
 return d
def parse(raw):
 need(len(raw)<=16384,'entrada muito grande')
 return json.loads(raw,object_pairs_hook=unique,parse_constant=lambda x:(_ for _ in ()).throw(Error('número inválido')))
def fields(d,k):need(isinstance(d,dict) and set(d)==set(k),'campos fora do contrato')
def admit(p):
 fields(p,['versao','motor','cenario','duracao_s','fps','atores','props'])
 need(type(p['versao']) is int and p['versao']==2 and p['motor']=='roblox-nativo' and p['cenario']=='galeria-bairro','versão/motor/cenário não suportado')
 need(type(p['duracao_s']) is int and p['duracao_s']==4 and type(p['fps']) is int and p['fps']==60,'somente piloto 4s/60fps')
 need(isinstance(p['atores'],list) and len(p['atores'])==2,'somente dupla')
 for a in p['atores']:
  fields(a,['personagem','lugar','gesto']);need(all(type(a[k])is str for k in a),'ID inválido')
 need({a['personagem'] for a in p['atores']}==MODELS and {a['lugar'] for a in p['atores']}==SLOTS and {a['gesto'] for a in p['atores']}==ACTS,'cada modelo, gesto e slot exatamente uma vez')
 need(p['props']==[{'modelo':'mesa-globo','lugar':'fundo-centro'}],'prop/slot fixo')
 return p
def pinned(folder,pins):
 folder=Path(folder).absolute();need(not any(x.is_symlink() for x in [folder,*folder.parents]),'symlink de fonte')
 for name,h in pins.items():
  p=folder/name;need(p.is_file() and not p.is_symlink() and blob(p.read_bytes())==h,'fonte divergente: '+name)
 return folder
def verify_proof(folder):return pinned(folder,PINS['proof_tool_blobs'])
def catalog():
 return {'schema':'nz-cena-pilot-offline/1','proof_commit':PINS['proof_commit'],'models':sorted(MODELS),'stage':'galeria-bairro','gestures':sorted(ACTS),'props':[{'modelo':'mesa-globo','lugar':'fundo-centro','contact':'static-no-grasp'}],'slots':sorted(SLOTS),'seconds':4,'fps':60,'frames':240,'actual_verified_example_sha256':'5988550fcbabb67ee8506d2e73babde0094f5006393663c7333cb94b000de5b9','actual_verified_run':53253806647,'other_combinations':'AUTHORING_CANDIDATE_NO_RENDER','office_route_active':False,'publication':False}
def prepare(raw,proof,origin,dest=None):
 p=admit(parse(raw));proof=verify_proof(proof);origin=pinned(origin,PINS['engine_blobs'])
 if dest is not None:
  dest=Path(dest).absolute();need(not dest.exists() and not any(x.is_symlink() for x in [dest,*dest.parents]),'saída nova sem symlink')
  par=dest.parent
  while not par.exists():par=par.parent
  g=subprocess.run(['git','-C',str(par),'rev-parse','--is-inside-work-tree'],capture_output=True,text=True)
  need(g.returncode!=0 or g.stdout.strip()!='true','saída deve ficar fora do Git')
 with tempfile.TemporaryDirectory() as td:
  src=Path(td)/'pedido.json';src.write_bytes(raw)
  cmd=[sys.executable,str(proof/'nz_cena_props.py'),'preparar' if dest is not None else 'validar',str(src),'--origem',str(origin)]
  if dest is not None:cmd+=['--saida',str(dest)]
  done=subprocess.run(cmd,capture_output=True,text=True,timeout=30)
  need(done.returncode==0,'compilador original bloqueou: '+done.stderr[:400])
 receipt={'schema':'nz-cena-pilot-offline-receipt/1','status':'PREPARADO_CANDIDATO' if dest is not None else 'VALIDADO_LOCAL','proof_commit':PINS['proof_commit'],'request_sha256':sha(raw),'historical_byte_match':raw==(proof/'example.json').read_bytes(),'historical_semantic_match':p==parse((proof/'example.json').read_bytes()),'frames':240,'fps':60,'render_executado':False,'office_route_active':False,'publicacao':False,'qa_artistico':'PENDENTE','next':'HISTORICAL_REVIEW_ONLY' if raw==(proof/'example.json').read_bytes() else 'NEW_COMBINATION_REQUIRES_OWN_NATIVE_QA'}
 if dest is not None:
  r=json.loads((dest/'recibo.json').read_text());need(r['sha256_pedido']==sha(raw) and r['renderizado'] is False and r['publicacao'] is False,'recibo compilador divergente')
  receipt['compiler_receipt_sha256']=sha((dest/'recibo.json').read_bytes())
  (dest/'handoff-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
 return receipt
def main():
 ap=argparse.ArgumentParser(description=__doc__);s=ap.add_subparsers(dest='op',required=True);s.add_parser('catalogo')
 for op in ['validar','preparar']:
  p=s.add_parser(op);p.add_argument('pedido',type=Path);p.add_argument('--proof',type=Path,required=True);p.add_argument('--origem',type=Path,required=True)
  if op=='preparar':p.add_argument('--saida',required=True,type=Path)
 a=ap.parse_args()
 try:
  x=catalog() if a.op=='catalogo' else prepare(a.pedido.read_bytes(),a.proof,a.origem,getattr(a,'saida',None))
  print(json.dumps(x,ensure_ascii=False,indent=2));return 0
 except (Error,ValueError,OSError,KeyError,TypeError,subprocess.SubprocessError) as e:print('BLOQUEADO:',e,file=sys.stderr);return 1
if __name__=='__main__':raise SystemExit(main())
