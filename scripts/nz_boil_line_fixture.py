"""Boil Line: bounded elastic cadence studies on exact native ink and original physical source."""
import argparse,hashlib,json,re,math,shutil,subprocess,tempfile,zipfile,sys,os
from pathlib import Path
MOTOR='reel-skills-boil-line';STAGE='boil-line-stage';READY='boil_line_ready';FRAMES=576;FPS=60
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079';PROOF='74cbe92d1bef44002c05b4ba97715f84d150fcce'
SOURCE_SHA='ec914bc19fc31d96de660b6961ebcf6b9fbbeeee39a503708f60d77167980fe1';SOURCE_BLOB='e8f341ae112253483e32f10d5234e3ef888845aa'
UPSTREAM_SHA='f1fe78c5907ff2f79b7caa23efd146bd5e4b60051ce7fcab4972914fe34045f9';HELPERS_SHA='f11d21d8859e4fcc550b0495c5d5b1e0e0b25c8c9269bbae16bc348b56172abe';TEST_ORIGINAL_SHA='7f5ba6f2e701386aefe46a73d433e1fae9ab638794ff5d2cff7d8b14f3f61339'
ROOT=Path(__file__).resolve().parents[1];REL=Path('engines/reel/boil-line-gateway');STYLE='styles/paper-and-print/boil-line/'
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
 STYLE+'SKILL.md':'09195ad0fcd7e7b1cc699caa669f894f61f617ccaac99d658a2abf6928343426',STYLE+'story.js':UPSTREAM_SHA}
PRESETS={
 'leve':{'title':'CADÊNCIA ELÁSTICA','labels':('O contato aproxima','O arco nasce largo','O piso devolve movimento','O tempo muda suavemente','A curva perde altura','A trajetória continua'),'g':245,'r':76,'drop':1.35,'dt':[2.15,1.70,1.34,1.06,.84],'speed':52,'decel':10,'label':'rolagem leve'},
 'denso':{'title':'PULSO E CONTATO','labels':('Um pulso desce','O impacto muda a forma','Os arcos se encurtam','O ritmo se concentra','O plano recebe contato','A rolagem ganha espaço'),'g':200,'r':82,'drop':1.55,'dt':[2.10,1.52,1.10,.80,.58],'speed':55,'decel':6.5,'label':'rolagem longa'}}
IDS=('cair','primeiro','segundo','terceiro','ultimo','rolar')
SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z');HEX=re.compile(r'[0-9a-f]{64}\Z')
META={'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'}
def require(ok,msg='Boil Line contract rejected'):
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
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and type(x['operacao'])is str and x['operacao'] in ('validar','check','render'))
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));fields(p,('motor','tipo','fps','tema','preset'))
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==FPS and p['tema']=='cadencia-elastica' and type(p['preset'])is str and p['preset'] in PRESETS)
 require(type(x['origem_sha256'])is str and x['origem_sha256']==digest(canonical(p)))
 return x
def signature(x):
 return (decode(canonical(x))['peca']['preset'],)
def plan(x):
 x=decode(canonical(x));p=x['peca'];cfg=PRESETS[p['preset']];shots=[];beats=[]
 for i,(id,text) in enumerate(zip(IDS,cfg['labels'])):
  words=text.split();require(2<=len(words)<=5);t=i*1.6
  marks=[dict(word=w,key=j==len(words)-1,start=t+.48*1.6*j/len(words),end=t+.48*1.6*(j+1)/len(words)) for j,w in enumerate(words)]
  beats.append(dict(id=id,line=text,seconds=1.6,words=marks,fundo='caderno-piso-fixo'))
  shots.append(dict(id=id,start_frame=i*96,frames=96,texto=text,destaque=len(words)-1))
 return dict(id='nz',title=cfg['title'],size=[720,1280],fps=60,beats=beats,boilLine={'preset':p['preset'],**cfg}),shots
def extract_helpers(src):
 require(type(src)is bytes and digest(src)==UPSTREAM_SHA);keep=[]
 for key in ('{ seg, lerp, clamp, hash, text, E }','ink','fill','shape','ground'):
  matched=[l for l in src.decode().splitlines() if l.startswith('  const '+key+' = ')];require(len(matched)==1 and matched[0].endswith(';'));keep.append(matched[0])
 b='\n'.join(keep).encode();require(digest(b)==HELPERS_SHA);return b
def once(s,a,b):require(s.count(a)==1,'Source anchor mismatch');return s.replace(a,b,1)
def compile_source(src,helpers):
 require(type(src)is bytes and digest(src)==SOURCE_SHA and type(helpers)is bytes and digest(helpers)==HELPERS_SHA)
 s=src.decode()
 s=once(s,'const G=230,R=78,Y=840,drop=1.5,dt=[2.2,1.65,1.2375,.928125,.69609375];','const CFG=RS.story.boilLine,G=CFG.g,R=CFG.r,Y=840,drop=CFG.drop,dt=CFG.dt;')
 s=once(s,'53*Math.min(q,end)+53*Math.max(0,q-end)-11*Math.max(0,q-end)**2','CFG.speed*Math.min(q,end)+CFG.speed*Math.max(0,q-end)-CFG.decel*Math.max(0,q-end)**2')
 s=once(s,'B=Math.floor(t*8);','B=globalThis.NZ_BOIL_OFF===true?0:Math.floor(t*8);')
 s=once(s,"'OS QUIQUES'","CFG.title")
 s=once(s,"'rolando...'","CFG.label")
 # Same pose and impact schedule as draw; boil never enters the physical state.
 s+="\nglobalThis.nzBoilLineState=t=>({t,...pose(t),impacts:impacts.slice(),end,G,R,texture:globalThis.NZ_BOIL_OFF===true?0:Math.floor(t*8)});\n"
 result="RS.cues = () => [];\n(() => {\n"+helpers.decode()+"\n"+s+"\n})();\n"
 require(result.count('RS.define(')==1 and 'rocket' not in result.lower() and 'telemetry' not in result.lower())
 return result.encode()
def originals(root):
 root=Path(root);out=[]
 for n,h in [('scene-original.js',SOURCE_SHA),('helpers.js',HELPERS_SHA),('native-story.js',UPSTREAM_SHA)]:
  p=root/REL/n;require(p.is_file() and not p.is_symlink());b=p.read_bytes();require(digest(b)==h);out.append(b)
 require(extract_helpers(out[2])==out[1]);return tuple(out[:2])
CONTEXT_JS=b"(function preferReadback(){\n const native=HTMLCanvasElement.prototype.getContext;\n HTMLCanvasElement.prototype.getContext=function(type,options){\n  const result=native.call(this,type,type==='2d'?{...(options||{}),willReadFrequently:true}:options);\n  if(type==='2d'&&!result)throw Error('Native 2D context unavailable');return result;\n };\n})();\n"
def build(x,src,helpers):
 x=decode(canonical(x));brief,shots=plan(x);p=x['peca']
 f={'request.json':canonical(x),'config.json':canonical({'preset':p['preset']}),'brief.json':canonical(brief),'story.js':compile_source(src,helpers),'context.js':CONTEXT_JS}
 r={**x['pedido'],'operacao':x['operacao'],'envelope_schema':2,'estado':READY if x['operacao']!='validar' else 'validated',
    'sha256_fonte_historica':SOURCE_SHA,'sha256_fonte_adaptada':digest(f['story.js']),'sha256_brief_canonica':digest(f['brief.json']),'config_sha256':digest(f['config.json']),
    'sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],'sha256_envelope_canonico':digest(f['request.json']),'stage_hashes':{k:digest(v) for k,v in f.items()},
    'source_pin':PIN,'source_proof_commit':PROOF,'source_blob':SOURCE_BLOB,'helpers_sha256':HELPERS_SHA,'context_sha256':digest(CONTEXT_JS),'preset':p['preset'],
    'layout':[720,1280],'fps':60,'frames':FRAMES,'planos':shots,'render_interval':{'start_frame':0,'frames':FRAMES,'shot_id':None} if x['operacao']=='render' else None,
    'originalidade':'ASSINATURA_CADENCIA_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','qa_tecnico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,f
def stage(x,root,out):
 r,f=build(x,*originals(root))
 if x['operacao']!='validar':
  d=Path(out).parent/STAGE;require(not d.exists() and not d.is_symlink(),'Stage already exists');d.mkdir()
  for n,b in f.items():(d/n).write_bytes(b)
 return r
def verify_stage(d,r,root):
 d=Path(d);require(d.is_dir() and not d.is_symlink());p=d/'request.json';require(p.is_file() and not p.is_symlink() and p.stat().st_size<=8192)
 x=decode(p.read_bytes());expected,f=build(x,*originals(root));require(x['operacao'] in ('check','render'))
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
def local_check(d,r,root):
 rr,_=verify_stage(d,r,root);d=Path(d);q=run_node([Path(root)/REL/'check.cjs',d/'story.js',d/'brief.json'])
 require(q['samples']==q['state_unique']==q['reverse_seeks']==576 and q['pixel_qa'] is False)
 require(q['source_sha256']==rr['sha256_fonte_adaptada'] and q['brief_sha256']==rr['sha256_brief_canonica'] and q['preset']==rr['preset'])
 return q
def historical_check(root):
 root=Path(root);src,helpers=originals(root);p=root/REL/'test-original.cjs';require(digest(p.read_bytes())==TEST_ORIGINAL_SHA)
 with tempfile.TemporaryDirectory() as td:
  d=Path(td);story=d/'story.js';story.write_bytes(b'RS.cues = () => [];\n(() => {\n'+helpers+b'\n'+src+b'\n})();\n')
  old=run_node([p,story]);require(old['boilSamples']==576 and old['contacts']==6 and old['rollSamples']==83 and old['groundPenetration']==0 and old['minCenterStep']>0)
  return old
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
def check_kit(kit,archive,stage,receipt):
 r=strict(receipt.read_bytes());rr,f=verify_stage(stage,r,ROOT)
 require(bool(kit)!=bool(archive))
 if kit:
  verify_gateway_binding(r,decode(f['request.json']),ROOT)
  up=verify_kit(kit)
 else:
  verify_kit_archive(archive)
  with zipfile.ZipFile(archive) as z:up=z.read('source/reel-skills/'+STYLE+'story.js')
 require(extract_helpers(up)==originals(ROOT)[1])
 q=local_check(stage,r,ROOT);cases=[]
 with tempfile.TemporaryDirectory() as td:
  d=Path(td)
  for preset in PRESETS:
   x=decode(f['request.json']);p={**x['peca'],'preset':preset};x={**x,'peca':p,'origem_sha256':digest(canonical(p))}
   n,files=build(x,*originals(ROOT))
   for name in ('story.js','brief.json'):(d/name).write_bytes(files[name])
   c=run_node([ROOT/REL/'check.cjs',d/'story.js',d/'brief.json']);cases.append(c)
 require(len({c['state_sha256'] for c in cases})==2 and len({c['end'] for c in cases})==2)
 if kit:
  dst=Path(kit)/'nz';dst.mkdir(exist_ok=False);html=(Path(kit)/'template/index.html').read_bytes();a=b'<script src="brief.js"></script>';require(html.count(a)==1 and b'context.js' not in html)
  html=html.replace(a,b'<script src="context.js"></script>\n'+a);(dst/'index.html').write_bytes(html);shutil.copyfile(Path(kit)/'LICENSE',dst/'LICENSE')
  (dst/'brief.js').write_text('globalThis.STORY = '+json.dumps(strict(f['brief.json']),ensure_ascii=False)+';\n');r['runtime_brief_sha256']=digest((dst/'brief.js').read_bytes());(dst/'story.js').write_bytes(f['story.js']);(dst/'context.js').write_bytes(CONTEXT_JS);r['index_sha256']=digest(html)
 checks={**q,'historical_physics':historical_check(ROOT),'cases':cases,'boundary_cases':2,'config_sha256':r['config_sha256'],'origin_sha256':r['origem_sha256_declarado'],'context_sha256':r['context_sha256'],'index_sha256':r.get('index_sha256'),'runtime_brief_sha256':r.get('runtime_brief_sha256')}
 r.update(estado='state_checked' if kit else 'state_checked_local',kit_lock='PASS',kit_checkout=bool(kit),check_nativo_estados=checks,render_executado=False)
 receipt.write_bytes(canonical(r));return checks
def native_evidence(r):
 require(r.get('motor')==MOTOR and r.get('kit_lock')=='PASS' and r.get('kit_checkout') is True)
 q=r.get('check_nativo_estados');b=r.get('check_nativo_browser')
 require(type(q)is dict and type(b)is dict and q.get('boundary_cases')==2 and type(q.get('cases'))is list and len(q['cases'])==2)
 require({c['preset'] for c in q['cases']}==set(PRESETS))
 def num(v):require(type(v) in (int,float) and math.isfinite(v));return v
 def ex(x,k,v):require(type(x.get(k))is type(v) and x[k]==v)
 old=q.get('historical_physics');require(type(old)is dict and old.get('boilSamples')==576 and old.get('contacts')==6 and old.get('rollSamples')==83 and old.get('groundPenetration')==0 and num(old['minCenterStep'])>0)
 for c in q['cases']:
  cfg=PRESETS[c['preset']]
  for key,val in [('samples',576),('state_unique',576),('reverse_seeks',576),('contacts',6),('textureIndependent',576),('pixel_qa',False),('groundPenetration',0),('G',cfg['g']),('R',cfg['r'])]:ex(c,key,val)
  require(type(c['rollSamples'])is int and c['rollSamples']>60 and 0<num(c['minCenterStep'])<=num(c['maxStep'])<8 and 0<=num(c['maxGroundError'])<1e-8)
  require(abs(num(c['end'])-(cfg['drop']+sum(cfg['dt'])))<1e-9 and len(c['apex'])==5)
  require(all(abs(num(v)-cfg['g']*dt*dt/8)<1e-7 for v,dt in zip(c['apex'],cfg['dt'])))
  require(type(c['state_sha256'])is str and HEX.fullmatch(c['state_sha256']))
 require(len({c['state_sha256'] for c in q['cases']})==2 and len({c['end'] for c in q['cases']})==2)
 selected=next(c for c in q['cases'] if c['preset']==r['preset']);require(all(q.get(k)==v for k,v in selected.items()))
 for k,v in [('samples',576),('unique',576),('seek_pass',10),('native_1to1_rgba_seek_exact',10),('scaled_roi_rgba_seek_exact',10),('canvas_readback_context',True),('physical_lag_samples',546),('no_boil_unique',576),('no_boil_seek_pass',10),('no_boil_native_rgba_exact',10),('no_boil_roi_rgba_exact',10),('texture_independent_states',576),('no_boil_lag_samples',546),('contacts',6),('rollSamples',selected['rollSamples'])]:ex(b,k,v)
 require(all(type(b.get(k))is int and 550<=b[k]<=575 for k in ('geometry_changed','no_boil_geometry_changed')))
 require(.05<num(b['physical_lag_min'])<=255 and .05<num(b['no_boil_lag_min'])<=255 and 0<=num(b['maxGroundError'])<1e-8 and 0<num(b['minCenterStep'])<=num(b['maxStep'])<8)
 for k in ('source_frame_list_sha256','no_boil_frame_list_sha256'):require(type(b[k])is str and HEX.fullmatch(b[k]))
 require(b.get('chrome_backend') in ('swiftshader','default-angle') and type(b.get('chrome_product'))is str and b['chrome_product'])
 require(r.get('helpers_sha256')==HELPERS_SHA and r.get('sha256_fonte_historica')==SOURCE_SHA and r.get('source_blob')==SOURCE_BLOB)
 for key,field in [('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('origin_sha256','origem_sha256_declarado'),('context_sha256','context_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')]:
  require(type(r.get(field))is str and HEX.fullmatch(r[field]) and q.get(key)==b.get(key)==r[field])
 require(r['origem_sha256_declarado']==r['sha256_peca_canonica'])
def main():
 p=argparse.ArgumentParser();g=p.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path);p.add_argument('--stage',type=Path,required=True);p.add_argument('--receipt',type=Path,required=True);a=p.parse_args()
 try:print(json.dumps(check_kit(a.kit,a.archive,a.stage,a.receipt)))
 except (ValueError,KeyError,TypeError,OSError,subprocess.SubprocessError,zipfile.BadZipFile):print('BOIL LINE CHECK BLOQUEADO',file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()
