"""One neutral, technical native Toon episode validation in an isolated test branch.
No API, browser, audio, export, arbitrary payload, private story or publication.
"""
import contextlib,hashlib,io,os,re,subprocess,sys
from pathlib import Path
from nz_geo_gateway import canonical,decode,stage
BASE='ce0739eec01f3856e842b253bb2f93f81efc3266'
BRANCH='test/dot-toon-gateway-validation-only-20270101'
REPO='Nickgames09/nz-animation-render'
PATH='geo/gateway/inbox/test-validate.json'
FIXTURE_SHA='8bc8cf5166ef51c175fbf8e184bb37904806a6873ee2a45561321ba366146d05'
PIECE_SHA='681184b3034ce01f829de6176266a28a16f6b189f497f22f9cd363da41d2f099'
SETUP_FILES={'.github/workflows/nz-toon-validation-only.yml','scripts/nz_toon_validation_only.py'}
def req(ok):
 if not ok:raise ValueError('validation gate blocked')
def sha(b):return hashlib.sha256(b).hexdigest()
def git(root,*args):
 return subprocess.check_output(['git','--no-replace-objects','--no-pager','-C',str(root),*args],stderr=subprocess.DEVNULL,timeout=30)
def exact_context(root):
 req(os.environ.get('GITHUB_REPOSITORY')==REPO and os.environ.get('GITHUB_REF')=='refs/heads/'+BRANCH and os.environ.get('GITHUB_EVENT_NAME')=='push' and os.environ.get('GITHUB_RUN_ATTEMPT')=='1')
 head=os.environ.get('GITHUB_SHA','');before=os.environ.get('NZ_PUSH_BEFORE','');rid=os.environ.get('GITHUB_RUN_ID','')
 req(all(re.fullmatch('[a-f0-9]{40}',x) for x in (head,before)) and re.fullmatch('[1-9][0-9]*',rid))
 req(git(root,'rev-parse','HEAD').decode().strip()==head)
 req(git(root,'show','-s','--format=%P',head).decode().strip()==before)
 req(git(root,'show','-s','--format=%P',before).decode().strip()==BASE)
 diff=git(root,'diff','--name-status','--no-renames',BASE,before).decode().splitlines()
 req(len(diff)==len(SETUP_FILES) and set(diff)=={'A\t'+p for p in SETUP_FILES})
 req(git(root,'ls-tree','-rz','--name-only',before,'--','geo/gateway/inbox/')==b'')
 req(git(root,'diff','--name-status','--no-renames',before,head).decode().strip()=='A\t'+PATH)
 f=root/PATH;req(f.is_file() and not f.is_symlink() and f.stat().st_size==1296)
 raw=f.read_bytes();req(raw==git(root,'show','--no-textconv',head+':'+PATH) and sha(raw)==FIXTURE_SHA)
 return head,int(rid),raw
def verify_fixture(raw,root,head,rid):
 req(sha(raw)==FIXTURE_SHA)
 x=decode(raw);p=x['peca'];r=x['pedido']
 req(x['schema']==2 and x['operacao']=='validar' and r=={'schema':1,'id':'test-validate','motor':'toon-pov','peca':'neutral-metadata','modo':'episodio'} and sha(canonical(p))==PIECE_SHA)
 # Original native stage_mail validates contract, repo history and originality
 # without writing source or executing a renderer. Hide raw semantic logs.
 with contextlib.redirect_stdout(io.StringIO()):
  v=stage(x,root,None)
 req(v.get('estado')=='validated' and v.get('originalidade')=='SEM_COINCIDENCIA_DETECTADA' and v.get('frames')==1924 and v.get('fps')==30)
 return {'estado':'validated','operacao':'validar','motor':'toon-pov','modo':'episodio','id':r['id'],'peca':r['peca'],'frames':1924,'fps':30,'sha256_peca_canonica':PIECE_SHA,'request_sha256':FIXTURE_SHA,'git_commit':head,'source_commit':BASE,'run_id':rid,'run_attempt':1,'branch':BRANCH,'contract':'toon-pov-native-episode-validation-test-only-v1','originalidade':'SEM_COINCIDENCIA_DETECTADA','qa_artistico':'PENDENTE','publicacao':False,'test_only':True,'pilot_authorized':False,'episode_rendered':False}
def main():
 try:
  root=Path.cwd();head,rid,raw=exact_context(root);receipt=verify_fixture(raw,root,head,rid)
  out=root/'toon-validation-only-out';out.mkdir(exist_ok=False);(out/'receipt.json').write_bytes(canonical(receipt));print('validation-only: PASS, no browser/export')
 except (OSError,ValueError,TypeError,KeyError,AttributeError,subprocess.SubprocessError,RecursionError):print('validation-only: blocked by contract, source or history gate');raise SystemExit(1)
if __name__=='__main__':main()
