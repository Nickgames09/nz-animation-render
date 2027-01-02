"""Isolated test route; no live office registration or remote writes."""
from pathlib import Path
import argparse,json,hashlib,re,subprocess,sys,os,shutil
import nz_cena as cli
import sequence
Error=cli.Error;need=cli.need
MOTOR='nz-cena-roblox-sequencia';PREFIX='tools/nz-cena-sequence-candidate/requests/';BRANCH='test/dot-nz-cena-sequence-20270102'
SLUG=re.compile(r'nz-cena-[a-z0-9][a-z0-9_-]{0,36}\Z')
def canonical(x):return (json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False)+'\n').encode()
def digest(b):return hashlib.sha256(b).hexdigest()
def engine_piece(x):
 p=x['peca'];return {'versao':3,'motor':'roblox-nativo','fps':p['fps'],**p['parametros']}
def decode(raw):
 x=cli.parse(raw);cli.fields(x,['schema','destino','operacao','pedido','peca','origem_sha256'])
 need(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao']=='render','somente prova render dedicada')
 r=x['pedido'];cli.fields(r,['schema','id','motor','peca','modo'])
 need(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova','rota/identidade inválida')
 need(all(type(r[k])is str and SLUG.fullmatch(r[k]) for k in ('id','peca')) and r['id']!=r['peca'],'ID/slug namespace distinto')
 p=x['peca'];cli.fields(p,['motor','tipo','fps','parametros'])
 need(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==60,'peça inválida')
 cli.fields(p['parametros'],['cenario','duracao_s','atores','props','planos'])
 sequence.validate(engine_piece(x))
 need(type(x['origem_sha256'])is str and x['origem_sha256']==digest(canonical(p)),'hash de origem divergente')
 return x
def changed_request(diff):
 rows=diff.strip().splitlines();need(len(rows)==1,'um único novo JSON')
 m=re.fullmatch(r'A\t('+re.escape(PREFIX)+r'nz-cena-[a-z0-9][a-z0-9_-]{0,36}\.json)',rows[0])
 need(m,'intake somente criação em requests isolado');return m.group(1)
def history(x,previous,office):
 r=x['pedido'];h=digest(canonical(x['peca']))
 for old in previous:
  q=old['pedido'];need(r['id']!=q['id'] and r['peca']!=q['peca'] and h!=digest(canonical(old['peca'])),'replay/slug/conteúdo já recebido')
 for old in office:
  q=old.get('pedido',{});need(not isinstance(q,dict) or (r['id']!=q.get('id') and r['peca']!=q.get('peca')),'identidade já existente na oficina')
def historical_guard(x,proof):
 need(engine_piece(x)!=cli.parse((proof/'example.json').read_bytes()),'regressão histórica não é novo pedido')
def load_regular(p):
 need(p.is_file() and not p.is_symlink() and p.stat().st_size<=16384,'JSON local inválido')
 return p.read_bytes()
def stage(raw,proof,engine,out):
 x=decode(raw);need(cli.blob(Path(cli.__file__).read_bytes())=='d4944157779b155150751df14d84f68800692eaa' and cli.blob(Path(cli.ROOT/'pins.json').read_bytes())=='cc33af1dcefc04703938f935daa8e4c876ddd975','CLI/pins divergente')
 proof=cli.verify_proof(proof);cli.pinned(engine,cli.PINS['engine_blobs']);data=canonical(engine_piece(x))
 out=Path(out);need(not out.exists() and not out.is_symlink(),'stage novo')
 out.mkdir(parents=True);origin=out/'origin';origin.mkdir()
 for name in cli.PINS['engine_blobs']:shutil.copyfile(engine/name,origin/name)
 cafe=Path(__file__).with_name('cafe-library.json')
 need(digest(cafe.read_bytes())=='2bb1baa9146176a5ca2002acc063dd6292564637a0c228366b615cdf0b01e8bf','café original divergente')
 shutil.copyfile(cafe,origin/'cafe-library.json')
 prepared=sequence.prepare(engine_piece(x),origin,data)
 need(json.loads(prepared['recibo.json'])['renderizado'] is False,'preparo inválido')
 (out/'envelope.json').write_bytes(raw);(out/'engine-request.json').write_bytes(data)
 receipt={'schema':'nz-cena-test-stage/1','id':x['pedido']['id'],'peca':x['pedido']['peca'],'motor':MOTOR,'modo':'prova','operacao':'render','request_sha256':digest(raw),'sha256_peca_canonica':digest(canonical(x['peca'])),'engine_request_sha256':digest(data),'origem_sha256':x['origem_sha256'],'proof_commit':cli.PINS['proof_commit'],'executor_reference_commit':'995db4e259945e60247e9a4c585a47b464f801e4','cafe_source_commit':'a6fc18d0f2062c348a81902e8578fbea2b573735','frames':240,'fps':60,'estado':'validated_test_only','render_executado':False,'office_route_active':False,'qa_artistico':'PENDENTE','publicacao':False}
 (out/'stage.json').write_bytes(canonical(receipt))
 rt=out/'runtime';rt.mkdir()
 for name in cli.PINS['proof_tool_blobs']:shutil.copyfile(proof/name,rt/name)
 for name in ['sequence.py','camera-hooks.js','shot-gate.mjs','render_cena.mjs']:shutil.copyfile(Path(__file__).with_name(name),rt/name)
 return receipt
def git(root,*args):return subprocess.check_output(['git','-C',str(root),*args],text=True).strip()
def workflow(root,before,out):
 # Independent isolated test branch only, no input field can activate or authorize.
 need(os.environ.get('GITHUB_EVENT_NAME')=='push' and os.environ.get('GITHUB_REF')=='refs/heads/'+BRANCH and os.environ.get('GITHUB_RUN_ATTEMPT')=='1' and os.environ.get('NZ_CENA_TEST_ONLY')=='1','execução isolada não autorizada')
 need(re.fullmatch('[0-9a-f]{40}',before or '') and git(root,'rev-parse','HEAD^')==before,'push deve ter um commit')
 rel=changed_request(git(root,'diff','--name-status',before,'HEAD'));p=root/rel;raw=load_regular(p);x=decode(raw);need(p.stem==x['pedido']['id'],'nome diverge ID')
 previous=[]
 for q in sorted((root/PREFIX).glob('*.json')):
  if q!=p:previous.append(decode(load_regular(q)))
 old=[]
 # Cross-check existing office IDs if that public inbox exists; do not execute office.
 for q in sorted((root/'geo/gateway/inbox').glob('*.json')):
  need(q.is_file() and not q.is_symlink() and q.stat().st_size<=278528,'histórico office inválido')
  obj=json.loads(q.read_bytes())
  if isinstance(obj,dict):
   if obj.get('schema')==3:old.append({'pedido':{'id':obj.get('id')}})
   else:old.append(obj)
 for q in sorted((root/'tools/nz-cena-office-candidate/requests').glob('*.json')):
  old.append(json.loads(load_regular(q)))
 history(x,previous,old)
 rec=stage(raw,root/'tools/nz-cena-props-proof',root/'engines/claude-roblox-gallery',out)
 print(json.dumps(rec))
def main():
 a=argparse.ArgumentParser(description=__doc__);a.add_argument('--root',type=Path,required=True);a.add_argument('--before',required=True);a.add_argument('--out',type=Path,required=True);v=a.parse_args()
 try:workflow(v.root.resolve(),v.before,v.out);return 0
 except (ValueError,OSError,KeyError,TypeError,subprocess.SubprocessError) as e:print('BLOQUEADO:',e,file=sys.stderr);return 1
if __name__=='__main__':raise SystemExit(main())
