"""Collage Annotated: source-only closed route, new strict browser QA (not historical)."""
import argparse,hashlib,json,re,math,shutil,subprocess,tempfile,zipfile,sys,os
from pathlib import Path
MOTOR='reel-skills-collage-annotated';STAGE='collage-annotated-stage';READY='collage_annotated_ready';FRAMES=576;FPS=60
ROOT=Path(__file__).resolve().parents[1];REL=Path('engines/reel/collage-annotated-gateway');STYLE='styles/paper-and-print/collage-annotated/'
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079';PROOF='3a701860e84f332c2beb6f4bdd9c9e92bf79e3b4'
SOURCE_SHA='800e04a588c0afe2ab075ed3db40cdd898c989796d46717df1d77ffc009186d8'
UPSTREAM_SHA='4bf9292907ce8751ffb38e044964e4987b8009743dd6e40751d771aa98a9380e'
HELPERS_SHA='1f140b51d1a6d939ea34bf4a363dc24a3e41830762388f7801edbf615a7135d6'
GEOMETRY_SHA='529490e582f7ece1961a2186d9b538ab4cbfaabbe9002a2dd2b9cf35ff537302'
LOCK={
 'LICENSE':'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79',
 'template/index.html':'30cf2d3b5296e4b50f625f50b415def3bedf83381b5dede7e386040a29614b70',
 'kit/story-kit.js':'c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71',
 'kit/word-captions.js':'c335fd6175b3236d1d0129b56a8f9c88aaf7df2b3de37cbdfb71140ae4e05bec',
 'kit/pixel-font.js':'c99b85e8fcd6e001b01c8a22a8d79c33778536956c619cbfb37986b293010eea',
 'scripts/render-video.mjs':'81627e26eff9e7ef520e697972cebd5eddaf25e323ac15edadbd15b9ea7cf428',
 'scripts/lib/chrome.mjs':'1a991aa33fe04c5dd834ea37033482755e1e1cb42b648a85009799e8c52eb5be',
 'scripts/lib/encode.mjs':'ec4b46cf30b5178ac518113e18259dce541cef704bcad6ed03fbb7bf56ce5c33',
 'scripts/lib/sfx.mjs':'58c73101537cb130483105c2218c42501cc5554cce03325e357f68237a8656bf',
 STYLE+'SKILL.md':'77e32024bdfeef2fd2f03f665557a3472b4cdada1f0b716ee5017d2994d47148',STYLE+'story.js':UPSTREAM_SHA}

PRESETS=('inclinado-acelera','suave-freia')
SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z');HEX=re.compile(r'[0-9a-f]{64}\Z')
META={'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'}
def require(ok,msg='Collage Annotated contract rejected'):
 if not ok:raise ValueError(msg)
def canonical(x):
 return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def digest(b):return hashlib.sha256(b).hexdigest()
def fields(x,k):require(type(x)is dict and set(x)==set(k))
def unique(pairs):
 d={}
 for k,v in pairs:require(k not in d,'Duplicate key');d[k]=v
 return d
def strict(b):
 try:return json.loads(b,object_pairs_hook=unique,parse_constant=lambda _:require(False))
 except (UnicodeError,RecursionError,TypeError) as e:raise ValueError('Invalid JSON') from e

def decode(raw,stem=None):
 require(type(raw)is bytes and 0<len(raw)<=8192)
 x=strict(raw);fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in ('validar','check','render'))
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));fields(p,('motor','tipo','fps','parametros'))
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 fields(p['parametros'],('perfil',))
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==FPS and type(p['parametros']['perfil'])is str and p['parametros']['perfil'] in PRESETS)
 require(type(x['origem_sha256'])is str and x['origem_sha256']==digest(canonical(p)))
 return x
def signature(x):
 return (decode(canonical(x))['peca']['parametros']['perfil'],)
def plan(x):
 x=decode(canonical(x));p=x['peca'];beats=[];shots=[]
 for i in range(6):
  id='fase-'+str(i+1);line='Fase '+str(i+1);t=i*1.6
  beats.append(dict(id=id,line=line,seconds=1.6,words=[dict(word='Fase',key=False,start=t,end=t+.3),dict(word=str(i+1),key=True,start=t+.3,end=t+.7)]))
  shots.append(dict(id=id,start_frame=i*96,frames=96,texto=line,destaque=1))
 return dict(id='nz',title='Calibração técnica',size=[720,1280],fps=60,beats=beats,collage=p['parametros']),shots
def extract_helpers(src):
 require(type(src)is bytes and digest(src)==UPSTREAM_SHA)
 lines=src.decode().splitlines();ks=('{ seg, lerp, hash, rng, text, disc, line }','engrave','box');out=[]
 for k in ks:
  matches=[l for l in lines if l.startswith('  const '+k+' = ')];require(len(matches)==1);out.append(matches[0])
 for prefix in ('  const chart = ','    g.fillStyle = C.bg;','    RS.grain(g, 0.18, 0,'):
  matches=[l for l in lines if l.startswith(prefix)];require(len(matches)==1);out.append(matches[0])
 v=('\n'.join(out)+'\n  });\n').encode()
 require(digest(v)==HELPERS_SHA);return v
def compile_source(root,p):
 for n,h in [('helpers.js',HELPERS_SHA),('geometry-native.js',GEOMETRY_SHA),('LICENSE-upstream.txt',LOCK['LICENSE'])]:
  f=root/REL/n;require(f.is_file() and not f.is_symlink() and digest(f.read_bytes())==h)
 s=subprocess.check_output(['node','-e','process.stdout.write(require(process.argv[1]).compile(JSON.parse(process.argv[2])))',str(root/REL/'collider.cjs'),json.dumps(p)],timeout=15)
 require(s.count(b'RS.define(')==1 and b'A DESCIDA' not in s and b'rocket' not in s.lower());return s
CONTEXT_JS=b"(function preferReadback(){\n const native=HTMLCanvasElement.prototype.getContext;\n HTMLCanvasElement.prototype.getContext=function(type,options){\n  const result=native.call(this,type,type==='2d'?{...(options||{}),willReadFrequently:true}:options);\n  if(type==='2d'&&!result)throw Error('Native 2D context unavailable');return result;\n };\n})();\n"

def build(x,root=ROOT):
 x=decode(canonical(x));p=x['peca'];brief,shots=plan(x)
 f={'request.json':canonical(x),'config.json':canonical(p['parametros']),'brief.json':canonical(brief),'story.js':compile_source(Path(root),p['parametros']),'context.js':CONTEXT_JS}
 r={**x['pedido'],'operacao':x['operacao'],'envelope_schema':2,'estado':READY if x['operacao']!='validar' else 'validated',
 'sha256_fonte_historica':SOURCE_SHA,'sha256_fonte_adaptada':digest(f['story.js']),'sha256_brief_canonica':digest(f['brief.json']),'config_sha256':digest(f['config.json']),
 'sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],'sha256_envelope_canonico':digest(f['request.json']),'stage_hashes':{k:digest(v) for k,v in f.items()},
 'source_pin':PIN,'source_proof_commit':PROOF,'helpers_sha256':HELPERS_SHA,'geometry_sha256':GEOMETRY_SHA,'context_sha256':digest(CONTEXT_JS),'parametros_normalizados':p['parametros'],
 'layout':[720,1280],'fps':60,'frames':FRAMES,'planos':shots,'render_interval':{'start_frame':0,'frames':FRAMES,'shot_id':None} if x['operacao']=='render' else None,
 'originalidade':'ASSINATURA_CONTATO_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','qa_tecnico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,f
def stage(x,root,out):
 r,f=build(x,root)
 if x['operacao']!='validar':
  d=Path(out).parent/STAGE;require(not d.exists() and not d.is_symlink(),'Stage already exists');d.mkdir()
  for n,b in f.items():(d/n).write_bytes(b)
 return r
def verify_stage(d,r,root):
 d=Path(d);require(d.is_dir() and not d.is_symlink());p=d/'request.json';require(p.is_file() and not p.is_symlink() and p.stat().st_size<=8192)
 x=decode(p.read_bytes());expected,f=build(x,root);require(x['operacao'] in ('check','render'))
 require(type(r)is dict and set(r)-set(expected) in (set(),META) and all(k in r and canonical(r[k])==canonical(v) for k,v in expected.items()))
 for k in ('git_commit','request_sha256'):
  if k in r:require(type(r[k])is str and re.fullmatch('[0-9a-f]{'+('40' if k=='git_commit' else '64')+'}',r[k]))
 for k in ('history_entries','invalid_history_entries'):
  if k in r:require(type(r[k])is int and r[k]>=0)
 if 'edicao'in r:require(type(r['edicao'])is dict and set(r['edicao'])=={'peca.json','montagem.json','parecer.json','guia.srt','legendas.json'} and all(type(h)is str and HEX.fullmatch(h) for h in r['edicao'].values()))
 require(set(p.name for p in d.iterdir())==set(f))
 for n,b in f.items():p=d/n;require(p.is_file() and not p.is_symlink() and p.stat().st_size==len(b) and p.read_bytes()==b,'Stage changed')
 return expected,f
def run_node(args):
 try:return strict(subprocess.check_output(['node',*map(str,args)],timeout=30))
 except (subprocess.SubprocessError,OSError,json.JSONDecodeError) as e:raise ValueError('Local native state check failed') from e

def verify_kit_archive(archive):
 p=Path(archive);require(p.is_file() and not p.is_symlink())
 with zipfile.ZipFile(p) as z:
  for n,h in LOCK.items():
   k='source/reel-skills/'+n;require(z.namelist().count(k)==1 and digest(z.read(k))==h,'Source archive pin mismatch')
 return 'PASS'
def verify_kit(kit):
 kit=Path(kit);require(kit.is_dir() and not kit.is_symlink())
 require(subprocess.check_output(['git','-C',str(kit),'rev-parse','HEAD'],text=True).strip()==PIN)
 actual={str(p.relative_to(kit)) for p in kit.rglob('*') if p.is_file() and '.git' not in p.relative_to(kit).parts}
 require(actual==set(LOCK))
 for n,h in LOCK.items():p=kit/n;require(not p.is_symlink() and digest(p.read_bytes())==h)
 return (kit/(STYLE+'story.js')).read_bytes()
def verify_gateway_binding(r,x,root):
 # Runner receipt binds exact committed request, complete history and original
 # edit bytes. Rebuild from the resolved raw request, not sorted stage JSON.
 import nz_geo_gateway as gw
 from nz_geo_edicao import write_edit_kit
 require(all(os.environ.get(k)==v for k,v in [('GITHUB_ACTIONS','true'),('RUNNER_ENVIRONMENT','github-hosted'),('RUNNER_OS','Linux'),('GITHUB_REPOSITORY','Nickgames09/nz-animation-render')]))
 require(Path(os.environ['GITHUB_WORKSPACE']).resolve()==root.resolve())
 require(META<=set(r) and r['git_commit']==os.environ.get('GITHUB_SHA')==subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip())
 inbox=root/'geo/gateway/inbox';require(inbox.is_dir() and not inbox.is_symlink())
 p=inbox/(x['pedido']['id']+'.json');require(p.is_file() and not p.is_symlink());rr=p.read_bytes();require(digest(rr)==r['request_sha256'])
 hist=[]
 for f in sorted(inbox.glob('*.json')):
  if f==p:continue
  try:b=f.read_bytes() if f.is_file() and not f.is_symlink() and f.stat().st_size<=272*1024 else None
  except OSError:b=None
  hist.append((f.stem,b))
 previous,invalid=gw.parse_history(hist);require(r['history_entries']==len(previous) and r['invalid_history_entries']==invalid)
 resolved=gw.resolve_request(rr,previous);require(canonical(resolved)==canonical(x) and gw.history_gate(resolved,previous)==r['sha256_peca_canonica'])
 edit=root/'gateway-out/edicao';require(edit.is_dir() and not edit.is_symlink() and set(f.name for f in edit.iterdir())==set(r['edicao']))
 with tempfile.TemporaryDirectory() as td:
  rec=dict(r);write_edit_kit(td,resolved,rec);require(rec['edicao']==r['edicao'])
  for n,h in rec['edicao'].items():
   f=edit/n;require(f.is_file() and not f.is_symlink() and digest(f.read_bytes())==h and f.read_bytes()==(Path(td)/'edicao'/n).read_bytes())

def local_check(d,r,root):
 rr,f=verify_stage(d,r,root);q=[]
 with tempfile.TemporaryDirectory() as td:
  for perfil in PRESETS:
   x=decode(f['request.json']);p={**x['peca'],'parametros':{'perfil':perfil}};x={**x,'peca':p,'origem_sha256':digest(canonical(p))};rec,ff=build(x,root)
   for n in ('story.js','brief.json'):(Path(td)/n).write_bytes(ff[n])
   c=run_node([root/REL/'check.cjs',Path(td)/'story.js',Path(td)/'brief.json'])
   require(c['source_sha256']==rec['sha256_fonte_adaptada'] and c['brief_sha256']==rec['sha256_brief_canonica']);q.append(c)
 require(len({c['state_sha256'] for c in q})==2)
 return q
def check_kit(kit,archive,stage,receipt):
 r=strict(receipt.read_bytes());rr,f=verify_stage(stage,r,ROOT);require(bool(kit)!=bool(archive))
 if kit:
  verify_gateway_binding(r,decode(f['request.json']),ROOT);up=verify_kit(kit)
 else:
  verify_kit_archive(archive)
  with zipfile.ZipFile(archive) as z:up=z.read('source/reel-skills/'+STYLE+'story.js')
 require(extract_helpers(up)==(ROOT/REL/'helpers.js').read_bytes())
 cases=local_check(stage,r,ROOT)
 if kit:
  dst=Path(kit)/'nz';dst.mkdir(exist_ok=False);html=(Path(kit)/'template/index.html').read_bytes();a=b'<script src="brief.js"></script>';require(html.count(a)==1 and b'context.js' not in html)
  html=html.replace(a,b'<script src="context.js"></script>\n'+a);(dst/'index.html').write_bytes(html);shutil.copyfile(Path(kit)/'LICENSE',dst/'LICENSE')
  (dst/'brief.js').write_text('globalThis.STORY = '+json.dumps(strict(f['brief.json']),ensure_ascii=False)+';\n');r['runtime_brief_sha256']=digest((dst/'brief.js').read_bytes());(dst/'story.js').write_bytes(f['story.js']);(dst/'context.js').write_bytes(CONTEXT_JS);r['index_sha256']=digest(html)
 q={'samples':576,'boundary_cases':2,'cases':cases,'config_sha256':r['config_sha256'],'source_sha256':r['sha256_fonte_adaptada'],'brief_sha256':r['sha256_brief_canonica'],'origin_sha256':r['origem_sha256_declarado'],'context_sha256':r['context_sha256'],'index_sha256':r.get('index_sha256'),'runtime_brief_sha256':r.get('runtime_brief_sha256')}
 r.update(estado='state_checked' if kit else 'state_checked_local',kit_lock='PASS',kit_checkout=bool(kit),check_nativo_estados=q,render_executado=False)
 receipt.write_bytes(canonical(r));return q
def native_evidence(r):
 require(r.get('motor')==MOTOR and r.get('kit_lock')=='PASS' and r.get('kit_checkout') is True and r.get('source_proof_commit')==PROOF and r.get('source_pin')==PIN)
 require(r.get('sha256_fonte_historica')==SOURCE_SHA and r.get('helpers_sha256')==HELPERS_SHA and r.get('geometry_sha256')==GEOMETRY_SHA)
 q,b=r.get('check_nativo_estados'),r.get('check_nativo_browser')
 require(type(q)is dict and type(b)is dict and q.get('boundary_cases')==2 and type(q.get('cases'))is list and len(q['cases'])==2)
 require({c['perfil'] for c in q['cases']}==set(PRESETS) and len({c['state_sha256'] for c in q['cases']})==2)
 def num(v):require(type(v) in (int,float) and math.isfinite(v));return v
 def ex(x,k,v):require(type(x.get(k))is type(v) and x[k]==v)
 for c in q['cases']:
  for k,v in [('samples',576),('state_unique',576),('reverse_seeks',576),('contacts',1152),('pixel_qa',False),('camera','fixed')]:ex(c,k,v)
  require(0<num(c['minStep'])<=num(c['maxStep'])<1.5 and num(c['minSeparation'])>=20 and num(c['minDetectorMargin'])>=9 and HEX.fullmatch(c['state_sha256']) and len(c['seek_states'])==10)
 selected=next(c for c in q['cases'] if c['perfil']==r['parametros_normalizados']['perfil']);require(selected['source_sha256']==r['sha256_fonte_adaptada'] and selected['brief_sha256']==r['sha256_brief_canonica'])
 for k,v in [('samples',576),('unique',576),('seek_pass',10),('native_1to1_rgba_seek_exact',10),('scaled_roi_rgba_seek_exact',10),('canvas_readback_context',True),('physical_lag_samples',546),('physical_samples',575),('contacts',1152),('annotation_checks',576)]:ex(b,k,v)
 require(type(b['geometry_changed'])is int and 550<=b['geometry_changed']<=575 and .05<num(b['physical_lag_min'])<=255 and 0<num(b['minStep'])<=num(b['maxStep'])<1.5 and num(b['minSeparation'])>=20 and num(b['minMargin'])>=9 and .01<num(b['minBright'])<=1 and .5<num(b['minDark'])<=1)
 for k,v in [('minStep','minStep'),('maxStep','maxStep'),('minSeparation','minSeparation'),('minMargin','minDetectorMargin')]:require(abs(b[k]-selected[v])<1e-8)
 require(HEX.fullmatch(b['source_frame_list_sha256']) and b['chrome_backend'] in ('swiftshader','default-angle') and type(b['chrome_product'])is str and b['chrome_product'])
 for key,field in [('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('origin_sha256','origem_sha256_declarado'),('context_sha256','context_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')]:
  require(type(r.get(field))is str and HEX.fullmatch(r[field]) and q.get(key)==b.get(key)==r[field])
 require(r['origem_sha256_declarado']==r['sha256_peca_canonica'])
def main():
 p=argparse.ArgumentParser();g=p.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path);p.add_argument('--stage',type=Path,required=True);p.add_argument('--receipt',type=Path,required=True);a=p.parse_args()
 try:print(json.dumps(check_kit(a.kit,a.archive,a.stage,a.receipt)))
 except (ValueError,KeyError,TypeError,OSError,subprocess.SubprocessError,zipfile.BadZipFile):print('COLLAGE ANNOTATED CHECK BLOQUEADO',file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()

