"""Closed local Logo Reveal preset candidate. No renderer, network, or publication."""
import hashlib, json, re, pathlib, subprocess, zipfile
from types import MappingProxyType
MOTOR='reel-skills-logo-reveal'
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079'
PROOF_COMMIT='ac2bf859466808d97df74b047f4f0e51f7a3c877'
SOURCE_SHA='0ce03dfe6428fca97ab850bff25d02e237ac2cb5a3f7eefad6ab8d4b20629f5f'
KIT_SHA='c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71'
PLAN_SHA='1b73924dfc6da12dc6dd30df4ad182acd59612d45243e78f8835952fd07dedf1'
LICENSE_SHA='a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79'
STAGE='logo-reveal-stage'
FPS=60; FRAMES=540; LAYOUT=(720,1280)
OPS=frozenset(('validar','check','render'))
ID=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z')
SHA=re.compile(r'[0-9a-f]{64}\Z')
FORMS=MappingProxyType({'petala':((32,32),(124,32),(142,80),(80,142),(32,124)),
                        'compacta':((32,32),(128,32),(142,86),(86,142),(32,128))})
# Native V3 base palette retained as one option; others are fixed, not free hex strings.
PALETTES=MappingProxyType({'oceano':('#2879ae','#664ac4',('#fdf9f4','#b9f3fb','#e9e2ff','#c4ffdf')),
                           'aurora':('#226a73','#75409d',('#fcfaf4','#b9faec','#f8deff','#dbebff')),
                           'ambar':('#754511','#7b3577',('#fff2de','#fff3ad','#f4ddff','#defbea'))})
def require(ok,msg='Logo Reveal contract rejected'):
 if not ok:raise ValueError(msg)
def fields(obj,keys):
 require(type(obj)is dict and set(obj)==set(keys))
def unique(pairs):
 d={}
 for k,v in pairs:
  require(k not in d);d[k]=v
 return d
def const(_):
 raise ValueError('Nonfinite JSON')
def canonical(x):
 return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode('utf-8')
def digest(x):
 return hashlib.sha256(x).hexdigest()
def validate_piece(p):
 fields(p,('motor','tipo','fps','tema','forma','paleta','numero'))
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==FPS and p['tema']=='emblema-ficticio')
 require(type(p['forma'])is str and p['forma'] in FORMS and type(p['paleta'])is str and p['paleta'] in PALETTES)
 require(type(p['numero'])is int and 1<=p['numero']<=99 and p['numero']!=4)
 return p
def decode(raw,stem=None):
 require(type(raw)is bytes and 0<len(raw)<=8192)
 try:x=json.loads(raw,object_pairs_hook=unique,parse_constant=const)
 except (UnicodeError,RecursionError,TypeError) as e:raise ValueError('Invalid JSON') from e
 fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and type(x['operacao'])is str and x['operacao'] in OPS)
 r=x['pedido'];fields(r,('schema','id','motor','peca','modo'))
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k])is str and ID.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 validate_piece(x['peca']);h=x['origem_sha256'];require(type(h)is str and SHA.fullmatch(h) and h==digest(canonical(x['peca'])))
 return x
def plan(x):
 x=decode(canonical(x));p=x['peca'];title='Forma %02d'%p['numero']
 beats=[{'t':i*3,'seconds':3,'line':line,'words':[]} for i,line in enumerate(('Separadas','Encaixe','Forma'))]
 shots=[{'id':id,'start_frame':i*180,'frames':180} for i,id in enumerate(('separadas','encaixe','forma'))]
 return {'title':title,'duration':9,'fps':FPS,'beats':beats},shots

def replace_once(src,old,new):
 require(src.count(old)==1,'Retained source anchor mismatch')
 return src.replace(old,new,1)
def compile_source(raw,p):
 require(type(raw)is bytes and digest(raw)==SOURCE_SHA,'Retained historical scene hash mismatch')
 validate_piece(p);src=raw.decode('utf-8')
 a,b,panels=PALETTES[p['paleta']]
 # Only constants derived from closed palettes / coordinates and bounded integer.
 edits=[
  ("a='#2879ae', b='#664ac4'",'a='+json.dumps(a)+', b='+json.dumps(b)),
  ('shape=[[32,32],[124,32],[142,80],[80,142],[32,124]]','shape='+json.dumps(FORMS[p['forma']],separators=(',',':'))),
  ("const cols=['#fdf9f4','#b9f3fb','#e9e2ff','#c4ffdf']", 'const cols='+json.dumps(panels,separators=(',',':'))),
  ("RS.text(g,'FORMA 04',cx,882", 'RS.text(g,'+json.dumps('FORMA %02d'%p['numero'])+',cx,882')]
 for old,new in edits:src=replace_once(src,old,new)
 return src.encode('utf-8')

PINNED_SHA=MappingProxyType({'plan.js':PLAN_SHA,'scene.js':SOURCE_SHA,'story-kit.js':KIT_SHA,'LICENSE':LICENSE_SHA,
 'render.mjs':'4c693b6a1193d79df19efc55060f2a733a5a447d6d517038cd4470ea2245e692'})
HTML=b'<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style></head><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>'

def read_pins(pinned):
 d=pathlib.Path(pinned);require(d.is_dir() and not d.is_symlink())
 result={}
 for name,want in PINNED_SHA.items():
  f=d/name;require(f.is_file() and not f.is_symlink());raw=f.read_bytes();require(digest(raw)==want);result[name]=raw
 return result

def compile_renderer(raw):
 require(type(raw)is bytes and digest(raw)==PINNED_SHA['render.mjs'],'Retained renderer hash mismatch')
 src=raw.decode('utf-8')
 src=replace_once(src,"const FPS=60,N=540,","const checkOnly=process.argv.includes('--check-only');\nconst FPS=60,N=540,")
 src=replace_once(src,"fs.mkdirSync(path.join(out,'frames'),{recursive:true});","fs.mkdirSync(checkOnly?out:path.join(out,'frames'),{recursive:true});")
 src=replace_once(src," const hashes=[],begin=Date.now();"," if(errors.length)throw Error(errors.join(' | '));\n if(checkOnly){\n  const bind={source_sha256:hash(fs.readFileSync(path.join(root,'scene.js'))),brief_sha256:hash(fs.readFileSync(path.join(root,'brief.json'))),renderer_sha256:hash(fs.readFileSync(fileURLToPath(import.meta.url)))};\n  fs.writeFileSync(path.join(out,'check-only.json'),JSON.stringify({mode:'check-only',samples:qa.length,seek_exact:qa.every(x=>x.same&&x.stateEqual),physics_min:physics.min,physical_samples:physics.lag.length,render_executado:false,...bind},null,2));\n }\n if(!checkOnly){\n const hashes=[],begin=Date.now();")
 src=replace_once(src,"if(dup||new Set(hashes).size!==N)throw Error('native cadence duplicate');","if(dup||new Set(hashes).size!==N)throw Error('native cadence duplicate');\n }")
 return src.encode('utf-8')

def derive(x,pinned):
 x=decode(canonical(x));base=read_pins(pinned)
 brief,shots=plan(x);brief_bytes=canonical(brief);scene=compile_source(base['scene.js'],x['peca'])
 pb=b'globalThis.STORY='+brief_bytes+b';'
 # Exact original V3 concatenation contract: plan, immutable kit, adapted scene.
 combined=b'\n'.join((pb,base['story-kit.js'],scene));renderer=compile_renderer(base['render.mjs'])
 files={'envelope.json':canonical(x),'brief.json':brief_bytes,'plan.js':pb,'scene.js':scene,
        'story-kit.js':base['story-kit.js'],'LICENSE':base['LICENSE'],'render.mjs':renderer,
        'index.html':HTML,'render-scene.mjs':combined}
 op=x['operacao']
 rec={**x['pedido'],'envelope_schema':2,'operacao':op,'estado':'validated' if op=='validar' else 'logo_ready',
      'sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],
      'source_pin':PIN,'source_proof_commit':PROOF_COMMIT,'sha256_fonte_historica':SOURCE_SHA,
      'sha256_fonte_adaptada':digest(scene),'sha256_brief_canonica':digest(brief_bytes),
      'sha256_scene_compilada':digest(combined),'sha256_renderer_adaptado':digest(renderer),'layout':list(LAYOUT),'fps':FPS,'frames':FRAMES,'planos':shots,
      'render_interval':{'start_frame':0,'frames':FRAMES,'shot_id':None} if op=='render' else None,
      'originalidade':'IDENTIDADE_E_HASH_APENAS_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE',
      'qa_tecnico':'PENDENTE','audio':'mudo','render_executado':False,'master':False,'can_export':False}
 return rec,files

def stage(x,pinned,out):
 rec,files=derive(x,pinned)
 if x['operacao']!='validar':
  dst=pathlib.Path(out).parent/STAGE
  require(not dst.exists() and not dst.is_symlink(),'Stage already exists');dst.mkdir(exist_ok=False)
  for filename,data in files.items():
   (dst/filename).write_bytes(data)
 return rec

def verify_stage(stage_dir,receipt,pinned):
 d=pathlib.Path(stage_dir);require(d.is_dir() and not d.is_symlink())
 f=d/'envelope.json';require(f.is_file() and not f.is_symlink() and f.stat().st_size<=8192)
 x=decode(f.read_bytes());want,files=derive(x,pinned)
 require(x['operacao'] in ('check','render') and type(receipt)is dict and set(want)<=set(receipt),'Unbound receipt')
 require(canonical({k:receipt[k] for k in want})==canonical(want),'Unbound receipt')
 extras=set(receipt)-set(want)
 if extras:
  require(extras=={'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'},'Unexpected gateway metadata')
  require(type(receipt['git_commit'])is str and re.fullmatch(r'[0-9a-f]{40}',receipt['git_commit']) is not None)
  require(type(receipt['request_sha256'])is str and SHA.fullmatch(receipt['request_sha256']) is not None)
  for key in ('history_entries','invalid_history_entries'):
   require(type(receipt[key])is int and receipt[key]>=0)
  edits=receipt['edicao'];require(type(edits)is dict and set(edits)=={'peca.json','montagem.json','parecer.json'})
  require(all(type(h)is str and SHA.fullmatch(h) is not None for h in edits.values()))
 require({p.name for p in d.iterdir()}==set(files),'Extra/missing stage files')
 for name,expected in files.items():
  f=d/name;require(f.is_file() and not f.is_symlink() and f.stat().st_size==len(expected) and f.read_bytes()==expected,'Stage content changed')
 return want,files

def check_local(stage_dir,receipt,pinned):
 want,files=verify_stage(stage_dir,receipt,pinned)
 # Node VM executes only derived and fully revalidated pinned scripts; no browser or raster here.
 script=pathlib.Path(__file__).resolve().parent/'check_logo_geometry.cjs'
 d=pathlib.Path(stage_dir)
 try:
  p=subprocess.run(['node',str(script),str(d)],capture_output=True,text=True,check=True,timeout=30)
  checks=json.loads(p.stdout)
 except (subprocess.SubprocessError,OSError,json.JSONDecodeError) as e:raise ValueError('Local state check blocked') from e
 require(type(checks)is dict and checks.get('samples')==540 and checks.get('state_unique')==540 and checks.get('reverse_seeks')==540 and checks.get('lag_mean_min',0)>17)
 require(checks.get('pixel_qa') is False and checks.get('source_sha256')==want['sha256_fonte_adaptada'] and checks.get('brief_sha256')==want['sha256_brief_canonica'])
 return dict(want,estado='state_checked_local',check_nativo_estados=checks,kit_lock='PASS',kit_checkout=False,check_nativo=False)

REFERENCE_LOCK=MappingProxyType({
 'source/reel-skills/kit/story-kit.js':KIT_SHA,
 'source/reel-skills/LICENSE':LICENSE_SHA,
 'source/reel-skills/styles/ui-type-abstract/logo-reveal/story.js':'7f83472d764f7b0a313a7727fd950dbd7b9a8552000c88b9ae39028105fb1bb6',
 'source/reel-skills/styles/ui-type-abstract/logo-reveal/SKILL.md':'db2c539899a1d69f225ee11f979aabc782ea5ae6f07f62e99fe88e479ed34a1a'})
def verify_reference_archive(archive):
 # Read exact allowlisted entries by name; do not extract any path.
 p=pathlib.Path(archive);require(p.is_file() and not p.is_symlink())
 try:
  with zipfile.ZipFile(p) as z:
   names=z.namelist()
   for name,want in REFERENCE_LOCK.items():
    require(names.count(name)==1 and 0<z.getinfo(name).file_size<=65536,'Missing/ambiguous reference member')
    require(digest(z.read(name))==want,'Reference lock mismatch')
 except (zipfile.BadZipFile,OSError,KeyError,RuntimeError) as e:raise ValueError('Invalid reference archive') from e
 return 'PASS'
