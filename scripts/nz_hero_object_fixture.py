"""Data-only mechanical calibration candidate using the pinned native Reel kit."""
from pathlib import Path
import json,subprocess,tempfile,argparse,sys,zipfile,re,os
from nz_bar_race_fixture import ROOT,PIN,LOCK as BAR_LOCK,SLUG,SHA,OPS,require,fields,unique,const,canonical,digest,verify_pinned_kit,materialize_kit
MOTOR='reel-skills-hero-object-doc';FRAMES=480;READY='hero_object_ready';REL=Path('engines/reel/hero-object-gateway');STYLE='styles/3d-and-cinematic/hero-object-doc/'
UPSTREAM_SHA='bea8b9fbc96cec4c60226bc6d34a42175edd94971e7177008b70fa9bb49c9192'
HELPERS_SHA='6fd9cc888ef492d918f1b2b4ad45b730f7078e847decbe5c5406bf612ee11219'
LOCK={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
LOCK.update({STYLE+'story.js':UPSTREAM_SHA,STYLE+'SKILL.md':'5078f9c94291ffd72a0d6f535fcb95b3754a3069a176d0acb5407bb45569d54a','kit/story-3d.js':'e70049d840bf8e20c7ea8ad068512bc236e48546922b48de5d45665eed255577','kit/vendor/three.min.js':'170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa'})
PRESETS=('avance-curto','recuo-longo')
SRC_HASHES={'LICENSE-MIT.txt': 'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79', 'check.cjs': 'ff03e5f51045f752346abcce5850b304ff6cbdd2354702ec374cbe65d84919a0', 'geometry.cjs': 'a65747691fbf1153c87e8d516295980b3dc5d0825777b72dfef66d562d6b5135', 'helpers.js': '6fd9cc888ef492d918f1b2b4ad45b730f7078e847decbe5c5406bf612ee11219', 'scene.js': 'ad93bf049567f02a45ddf7a082b74ed30f6e2bc315f115c5c180667cff2b9930', 'timeline.cjs': 'fad18f175c78eb007e1d0f26346d0a515569b29634c074df125b315cc40f3c96', 'warmup.js': 'f2fdebf091f9231b1b0e9ffedddc4960dac3e5258a2322cf88b2e3de1699816f'}
def decode(raw,stem=None):
 require(type(raw) is bytes and 1<=len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=const);fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema']) is int and x['schema']==2 and x['destino']=='github-public-review' and type(x['operacao']) is str and x['operacao'] in OPS)
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));fields(p,('motor','tipo','fps','parametros'))
 require(type(r['schema']) is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k]) is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps']) is int and p['fps']==60)
 q=p['parametros'];fields(q,('ciclo',));require(type(q['ciclo']) is str and q['ciclo'] in PRESETS)
 require(type(x['origem_sha256']) is str and SHA.fullmatch(x['origem_sha256']) and x['origem_sha256']==digest(canonical(p)))
 return x
def signature(x):return decode(canonical(x))['peca']['parametros']['ciclo']
def plan(x):
 p=decode(canonical(x))['peca']['parametros'];beats=[];shots=[];pos=0
 for id,n in zip(('preparo','contato','retorno'),(160,160,160)):
  beats.append(dict(id=id,line='',seconds=n/60,words=[]))
  shots.append(dict(id=id,start_frame=pos,frames=n,texto='',destaque=None));pos+=n
 return dict(id='nz-hero-neutral',title='Calibracao mecanica',size=[720,1280],duration=8,fps=60,beats=beats,hero=p),shots
def extract_helpers(src):
 require(type(src) is bytes and digest(src)==UPSTREAM_SHA)
 lines=[]
 for prefix in ('  const std = ','  const call = '):
  a=[l for l in src.decode().splitlines() if l.startswith(prefix)];require(len(a)==1);l=a[0]
  lines.append(l)
 out=('\n'.join(lines)+'\n').encode();require(digest(out)==HELPERS_SHA);return out
def originals(root):
 d={}
 for n,h in SRC_HASHES.items():
  p=root/REL/n;require(p.is_file() and not p.is_symlink());b=p.read_bytes();require(digest(b)==h);d[n]=b
 return d
def compile_source(src):
 require(set(src)==set(SRC_HASHES) and all(digest(src[k])==v for k,v in SRC_HASHES.items()))
 t=src['timeline.cjs'];s=src['scene.js'];h=src['helpers.js']
 require(t.count(b'module.exports={state,P};')==1 and s.count(b'// NATIVE_MATERIAL_CALL')==1)
 code=b'RS.cues=()=>[];\nconst NZHero=(()=>{\n'+t.replace(b'module.exports={state,P};',b'return {state,P};')+b'\n})();\n(()=>{\n'+s.replace(b'// NATIVE_MATERIAL_CALL',h)+b'\n})();\n'
 require(code.count(b'RS.define(')==1 and all(q not in code.lower() for q in (b'rocket',b'fuel',b'launch',b'orbit',b'r3.make(')))
 return code
def build(x,src):
 x=decode(canonical(x));brief,shots=plan(x);p=x['peca'];op=x['operacao'];f={'request.json':canonical(x),'config.json':canonical(p['parametros']),'brief.json':canonical(brief),'story.js':compile_source(src),'timeline.cjs':src['timeline.cjs'],'helpers.js':src['helpers.js']}
 r={**x['pedido'],'envelope_schema':2,'operacao':op,'estado':'validated' if op=='validar' else READY,'sha256_peca_canonica':digest(canonical(p)),'origem_sha256_declarado':x['origem_sha256'],'sha256_fonte_historica':UPSTREAM_SHA,'helpers_sha256':HELPERS_SHA,'sha256_fonte_adaptada':digest(f['story.js']),'sha256_brief_canonica':digest(f['brief.json']),'timeline_sha256':digest(f['timeline.cjs']),'warmup_sha256':digest(src['warmup.js']),'config_sha256':digest(f['config.json']),'sha256_envelope_canonico':digest(f['request.json']),'parametros_normalizados':p['parametros'],'source_pin':PIN,'stage_hashes':{k:digest(v) for k,v in f.items()},'layout':[720,1280],'fps':60,'frames':FRAMES,'planos':shots,'render_interval':{'start_frame':0,'frames':FRAMES,'shot_id':None} if op=='render' else None,'originalidade':'ASSINATURA_CICLO_FISICO_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,f
def stage(x,root,out):
 r,f=build(x,originals(root))
 if x['operacao']!='validar':
  d=out.parent/'hero-object-stage';d.mkdir(exist_ok=False)
  for n,b in f.items():(d/n).write_bytes(b)
 return r
def check_bundle(r,f,src):
 fields(f,('request.json','config.json','brief.json','story.js','timeline.cjs','helpers.js'));x=decode(f['request.json']);rr,ff=build(x,src)
 require(set(rr)<=set(r) and all(canonical(r[k])==canonical(v) for k,v in rr.items()) and f==ff)
 extras=set(r)-set(rr)
 if extras:
  require(extras=={'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'})
  require(type(r['git_commit']) is str and re.fullmatch(r'[0-9a-f]{40}',r['git_commit']))
  require(type(r['request_sha256']) is str and SHA.fullmatch(r['request_sha256']))
  require(all(type(r[k]) is int and r[k]>=0 for k in ('history_entries','invalid_history_entries')))
  require(type(r['edicao']) is dict and set(r['edicao'])=={'peca.json','montagem.json','parecer.json'} and all(type(v) is str and SHA.fullmatch(v) for v in r['edicao'].values()))
 return x
def check_boundaries(src):
 cases=[]
 with tempfile.TemporaryDirectory() as td:
  t=Path(td)/'timeline.cjs';t.write_bytes(src['timeline.cjs'])
  for v in PRESETS:
   out=subprocess.check_output(['node',str(ROOT/REL/'check.cjs'),str(t),v],text=True,timeout=60);q=json.loads(out)
   require(q['unique']==q['reverse']==480 and q['contacts']>=8 and q['firstMark']==(220 if v==PRESETS[0] else 250) and q['minGap']>=-1e-6 and q['minShaft']>0 and 0<q['maxStep']<.06)
   cases.append({'ciclo':v,**q})
 require(len(set(c['trajectory_sha256'] for c in cases))==2)
 return cases
def gateway_metadata(x,r,receipt):
 # Runner only: bind the current checked-out raw inbox file, history and exact edit kit.
 require(os.getenv('GITHUB_ACTIONS')=='true' and os.getenv('RUNNER_ENVIRONMENT')=='github-hosted' and os.getenv('RUNNER_OS')=='Linux' and os.getenv('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render')
 import nz_geo_gateway as gw
 from nz_geo_edicao import write_edit_kit
 require(r['git_commit']==os.getenv('GITHUB_SHA')==subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip())
 def raw(p):
  require(p.is_file() and not p.is_symlink() and p.resolve()==p.absolute())
  return p.read_bytes()
 inbox=ROOT/'geo/gateway/inbox';p=inbox/(x['pedido']['id']+'.json')
 require(digest(raw(p))==r['request_sha256'])
 rows=[]
 for q in sorted(inbox.glob('*.json')):
  if q==p:continue
  rows.append((q.stem,raw(q) if q.is_file() and not q.is_symlink() and q.stat().st_size<=272*1024 else None))
 previous,invalid=gw.parse_history(rows);require(len(previous)==r['history_entries'] and invalid==r['invalid_history_entries'])
 resolved=gw.resolve_request(raw(p),previous);require(canonical(resolved)==canonical(x) and gw.history_gate(resolved,previous)==r['sha256_peca_canonica'])
 with tempfile.TemporaryDirectory() as td:
  rec=dict(r);write_edit_kit(td,resolved,rec);require(rec['edicao']==r['edicao'])
  d=receipt.resolve().parent/'edicao';require(d.is_dir() and not d.is_symlink() and {q.name for q in d.iterdir()}==set(rec['edicao']))
  for n,h in rec['edicao'].items():require(digest(raw(d/n))==h and raw(d/n)==raw(Path(td)/'edicao'/n))

class CheckPhaseError(ValueError):
 pass
class phase:
 def __init__(self,label):self.label=label
 def __enter__(self):return self
 def __exit__(self,typ,value,tb):
  if typ is not None:
   if isinstance(value,CheckPhaseError):return False
   if isinstance(value,(ValueError,KeyError,TypeError,AttributeError,OSError,subprocess.SubprocessError,zipfile.BadZipFile,StopIteration)):
    raise CheckPhaseError(self.label) from None
  return False
def checked_pinned_kit(kit,archive):
 # Shared exact Git pin/allowlist/hash gate remains authoritative. On failure, classify
 # using only fixed technical labels; never print raw content or request/path values.
 try:return verify_pinned_kit(kit,archive,LOCK,PIN,STYLE+'story.js')
 except (ValueError,KeyError,TypeError,AttributeError,OSError,subprocess.SubprocessError,zipfile.BadZipFile,StopIteration):
  with phase('PINNED_KIT_READ'):
   if kit:
    if subprocess.check_output(['git','-C',str(kit),'rev-parse','HEAD'],text=True).strip()!=PIN:raise CheckPhaseError('PINNED_KIT_COMMIT')
    actual={str(f.relative_to(kit)) for f in kit.rglob('*') if f.is_file() and '.git' not in f.relative_to(kit).parts}
    if actual!=set(LOCK):raise CheckPhaseError('PINNED_KIT_ALLOWLIST')
   for n,h in LOCK.items():
    if kit:raw=(kit/n).read_bytes()
    else:
     with zipfile.ZipFile(archive) as z:raw=z.read('source/reel-skills/'+n)
    if digest(raw)!=h:
     label='PINNED_KIT_HERO_MANIFEST_HASH' if n==STYLE+'SKILL.md' else 'PINNED_KIT_HERO_STORY_HASH' if n==STYLE+'story.js' else 'PINNED_KIT_RUNTIME_HASH'
     raise CheckPhaseError(label)
  raise CheckPhaseError('PINNED_KIT_VERIFICATION')
def check_kit(kit,archive,stage,receipt):
 with phase('STAGE_RECEIPT_AND_SOURCE'):
  r=json.loads(receipt.read_bytes());require(stage.is_dir() and not stage.is_symlink());f={}
  for p in stage.iterdir():require(p.is_file() and not p.is_symlink());f[p.name]=p.read_bytes()
  src=originals(ROOT);x=check_bundle(r,f,src);require(x['operacao'] in ('check','render'))
 if kit:
  with phase('GATEWAY_METADATA_AND_EDIT_KIT'):gateway_metadata(x,r,receipt)
 native=checked_pinned_kit(kit,archive).encode()
 with phase('PINNED_HERO_HELPERS'):require(extract_helpers(native)==src['helpers.js'])
 with phase('NATIVE_STATE_BOUNDARIES'):
  cases=check_boundaries(src);selected=next(c for c in cases if c['ciclo']==x['peca']['parametros']['ciclo'])
 with phase('PINNED_THREE_GEOMETRY'):
  with tempfile.TemporaryDirectory() as td:
   t=Path(td)
   for n,target in (('kit/vendor/three.min.js','three.cjs'),('kit/story-3d.js','story-3d.js')):
    if kit:b=(kit/n).read_bytes()
    else:
     with zipfile.ZipFile(archive) as z:b=z.read('source/reel-skills/'+n)
    require(digest(b)==LOCK[n]);(t/target).write_bytes(b)
   geom=json.loads(subprocess.check_output(['node',str(ROOT/REL/'geometry.cjs'),str(t/'three.cjs'),str(t/'story-3d.js'),str(ROOT/REL)],text=True,timeout=60));geometry_gate(geom,cases)
 if kit:
  with phase('MATERIALIZE_AND_WARMUP'):
   materialize_kit(kit,f['story.js'],f['brief.json'])
   dest=kit/'nz';index=dest/'index.html';html=index.read_text();marker='<script src="../kit/story-kit.js"></script>'
   require(html.count(marker)==1);index.write_text(html.replace(marker,'<script src="warmup.js"></script>\n'+marker));(dest/'warmup.js').write_bytes(src['warmup.js'])
   r['index_sha256']=digest(index.read_bytes());r['runtime_brief_sha256']=digest((dest/'brief.js').read_bytes())
 with phase('STATE_RECEIPT_WRITE'):
  binds={'config_sha256':r['config_sha256'],'source_sha256':r['sha256_fonte_adaptada'],'origin_sha256':r['origem_sha256_declarado'],'timeline_sha256':r['timeline_sha256'],'helpers_sha256':r['helpers_sha256'],'warmup_sha256':r['warmup_sha256'],'index_sha256':r.get('index_sha256'),'runtime_brief_sha256':r.get('runtime_brief_sha256')}
  q={'samples':480,'boundary_cases':2,'cases':cases,'selected':selected,'geometry':geom,**binds}
  r.update(estado='state_checked',kit_lock='PASS',kit_checkout=bool(kit),check_nativo_estados=q,render_executado=False);receipt.write_bytes(canonical(r));return q
def geometry_gate(geom,cases):
 import math
 require(type(geom) is list and len(geom)==2 and {q['ciclo'] for q in geom}==set(PRESETS))
 for q in geom:
  require(type(q.get('poses')) is int and q['poses']==480 and type(q.get('contacts')) is int and q['contacts']==next(c['contacts'] for c in cases if c['ciclo']==q['ciclo']))
  for k in ('maxShaft','maxSupport','minGap','bboxLag30Min','bboxLag30Median'):require(type(q[k]) in (int,float) and math.isfinite(q[k]))
  require(0<=q['maxShaft']<1e-6 and 0<=q['maxSupport']<1e-6 and q['minGap']>=-1e-6)
  require(q['bboxLag30Min']>=15000 and q['bboxLag30Median']>=q['bboxLag30Min'])
  bounds=q['maxBounds'];require(type(bounds) is list and len(bounds)==4 and all(type(v) in (int,float) and math.isfinite(v) for v in bounds) and 18<=bounds[0]<bounds[2]<=702 and 210<=bounds[1]<bounds[3]<=1000)
def native_evidence(r):
 import math
 def hx(v):return type(v) is str and SHA.fullmatch(v)
 def eq(d,k,v):require(type(d.get(k)) is int and d[k]==v)
 def num(d,k):require(type(d.get(k)) in (int,float) and math.isfinite(d[k]));return d[k]
 require(r.get('kit_lock')=='PASS' and r.get('kit_checkout') is True and r.get('source_pin')==PIN and r.get('sha256_fonte_historica')==UPSTREAM_SHA and r.get('helpers_sha256')==HELPERS_SHA and r.get('warmup_sha256')==SRC_HASHES['warmup.js'])
 c=r.get('check_nativo_estados');b=r.get('check_nativo_browser');require(type(c) is dict and type(b) is dict)
 eq(c,'samples',480);eq(c,'boundary_cases',2);cases=c.get('cases');require(type(cases) is list and len(cases)==2 and {a['ciclo'] for a in cases}==set(PRESETS))
 for a in cases:
  eq(a,'unique',480);eq(a,'reverse',480);eq(a,'firstMark',220 if a['ciclo']==PRESETS[0] else 250)
  require(type(a.get('contacts')) is int and a['contacts']>=8 and num(a,'minGap')>=-1e-6 and num(a,'minShaft')>0 and 0<num(a,'maxStep')<.06 and hx(a.get('state_sha256')) and hx(a.get('trajectory_sha256')))
 require(len(set(a['trajectory_sha256'] for a in cases))==2);geometry_gate(c.get('geometry'),cases)
 selected=c.get('selected');require(type(selected) is dict and selected in cases and r.get('parametros_normalizados')=={'ciclo':selected['ciclo']})
 for k,v in (('samples',480),('unique',480),('seek_pass',16),('native_1to1_rgba_seek_exact',16),('scaled_roi_rgba_seek_exact',16),('warmup_frames',16),('projection_checks',480),('contacts',selected['contacts']),('firstMark',selected['firstMark'])):eq(b,k,v)
 require(num(b,'minGap')>=-1e-6 and num(b,'minShaft')>0 and 0<=num(b,'maxShaftGap')<1e-6 and 0<=num(b,'maxSupportGap')<1e-6)
 require(type(b.get('geometry_changed')) is int and 470<=b['geometry_changed']<=479 and type(b.get('max_static_frames')) is int and 0<=b['max_static_frames']<=12)
 require(b.get('state_sha256')==selected['state_sha256'] and hx(b.get('source_frame_list_sha256')) and hx(b.get('projection_sha256')))
 for k,field in (('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado'),('timeline_sha256','timeline_sha256'),('helpers_sha256','helpers_sha256'),('warmup_sha256','warmup_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')):
  require(hx(r.get(field)) and c.get(k)==b.get(k)==r[field])
def main():
 p=argparse.ArgumentParser();g=p.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path);p.add_argument('--stage',type=Path,required=True);p.add_argument('--receipt',type=Path,required=True);a=p.parse_args()
 try:print(json.dumps(check_kit(a.kit,a.archive,a.stage,a.receipt)))
 except CheckPhaseError as e:print('CHECK BLOQUEADO: '+str(e),file=sys.stderr);raise SystemExit(2)
 except (ValueError,KeyError,TypeError,AttributeError,OSError,subprocess.SubprocessError,zipfile.BadZipFile,StopIteration):print('CHECK BLOQUEADO: UNCLASSIFIED',file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()
