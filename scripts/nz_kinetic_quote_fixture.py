"""Closed proof-only adapter. No subprocess except local state inspection, no network."""
import hashlib,json,re,subprocess
from pathlib import Path

MOTOR="reel-skills-kinetic-quote"
STAGE="kinetic-quote-stage"
READY="kinetic_quote_ready"
META={'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'}
PRESETS={
"linha":[["UMA","LINHA"],["DESENHA","FORMAS"],["QUANDO É","CURVADA"],["CADA","TRAÇO"],["REVELA UM","DETALHE"],["DO NOSSO","DESENHO"]],
"ponto":[["UM","PONTO"],["OCUPA","ESPAÇO"],["QUANDO SE","DESLOCA"],["CADA","PASSO"],["ALTERA O","QUADRO"],["QUE VEM","DEPOIS"]],
}
PIN={
'LICENSE-upstream.txt':'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79',
'index.html':'3b8d6224abfe9b7061fd066ea012030b8aab3b780e7818235a11c7c02b863f00',
'manual.js':'1a524ed5d955f6e48b8d9a8e7ab02a519edc886bd7007a9aedc262f5f32d3cb5',
'native-story.js':'e87bfb331405a9c09ca2fe4f7e3855772ea48f4c80e909a01e38fe07f439c731',
'package-lock.json':'1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f',
'package.json':'8026d2375799b135e87453f6b4e61564b389f9b9cca1cb5d33ec64cf2fb620c6',
'piece.json':'1f21db66f969d87f33ab2a32f483fab4e5d159d97ce2de6544e02af333788704',
'prepare.mjs':'984da09cb6c320a4deb4068f3c78a92359bf1f7284ebd5ea6876fd3c96845208',
'qa.py':'c276ecc87dc6a144d95ad924c454d53efc0c8cee2aa6c7ffce0bacf5b8b0eb59',
'recovered-render.cjs':'11e6176045d53e497550d6384c05b2e6985073fc8b2ef5f0dbb2dc0bd8daae81',
'render.mjs':'e29b9a5ddef159032110a21e061481ae4946545097be0ff87ccf09ea06ebf8b5',
'scene.js':'30adca59424a5a4f0301e20127755060365f10db57a08d531d6322ce9f34f204',
'story-kit.js':'c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71',
'test.cjs':'3386690507ec73e7714da24457766d2117f2939edc9982e84e2708e96c58d90e'}
def canonical(x):return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def digest(x):return hashlib.sha256(x).hexdigest()
def strict(x):
 def pairs(a):
  d={}
  for k,v in a:
   if k in d:raise ValueError('duplicate key')
   d[k]=v
  return d
 return json.loads(x,object_pairs_hook=pairs,parse_constant=lambda _: (_ for _ in ()).throw(ValueError('invalid number')))
def keys(x,allowed):
 if type(x)!=dict or set(x)!=set(allowed.split()):raise ValueError('closed fields')
def exact(x,v):
 if type(x)!=type(v) or canonical(x)!=canonical(v):raise ValueError('invalid value')
def decode(raw):
 if not isinstance(raw,bytes) or len(raw)>8192:raise ValueError('invalid raw request')
 x=strict(raw)
 keys(x,'schema destino operacao pedido peca origem_sha256')
 exact(x['schema'],2);exact(x['destino'],'github-public-review')
 if x['operacao'] not in ['validar','check','render']:raise ValueError('operation')
 q=x['pedido'];keys(q,'schema id motor peca modo')
 exact(q['schema'],1);exact(q['motor'],MOTOR);exact(q['modo'],'prova')
 for key in ['id','peca']:
  if not isinstance(q[key],str) or not re.fullmatch('[a-z0-9][a-z0-9-]{2,63}',q[key]):raise ValueError('unsafe ID')
 p=x['peca'];keys(p,'motor tipo fps tema preset')
 exact(p['motor'],MOTOR);exact(p['tipo'],'prova');exact(p['fps'],60);exact(p['tema'],'tipografia-autoral')
 if not isinstance(p['preset'],str) or p['preset'] not in PRESETS:raise ValueError('unknown preset')
 exact(x['origem_sha256'],digest(canonical(p)))
 return x
def once(s,old,new):
 if s.count(old)!=1:raise ValueError('source anchor mismatch')
 return s.replace(old,new,1)
def readpins(root):
 d={}
 for name,expected in PIN.items():
  p=root/name
  if p.is_symlink():raise ValueError('symlink')
  b=p.read_bytes()
  if digest(b)!=expected:raise ValueError('pin mismatch: '+name)
  d[name]=b
 return d
def derive(x,pinned):
 x=decode(canonical(x));p=x['peca'];src=readpins(pinned)
 scene=src['scene.js'].decode();native=src['native-story.js'].decode()
 h=lambda s:[line.strip() for line in s.splitlines() if re.search(r'const (word|set) =',line)]
 a,b=h(native);ra,rb=h(scene)
 if a!=ra or b.replace('`400 ','`700 ').replace('rgba(246,236,214,.2)','rgba(246,236,214,.58)')!=rb:raise ValueError('native helper provenance')
 historical=src['recovered-render.cjs'].decode()
 match=re.search(r'vm\.runInContext\(("(?:[^"\\]|\\.)*"),sb\)',historical)
 if not match or json.loads(match.group(1))!=scene:raise ValueError('historical inline source')
 original="const parts=[['UM','PLANO',190,530],['GANHA','FORMA',420,540],['QUANDO É','TESTADO',540,540],['CADA','ERRO',320,500],['APONTA UM','AJUSTE',540,530],['QUE NOS FAZ','AVANÇAR',560,540]];"
 widths=[[190,530],[420,540],[540,540],[320,500],[540,530],[560,540]]
 parts=[a+b for a,b in zip(PRESETS[p['preset']],widths)]
 scene=once(scene,original,'const parts='+json.dumps(parts,ensure_ascii=False,separators=(',',':'))+';')
 scene=once(scene,'Math.floor(t/1.6)','Math.floor((t+1e-9)/1.6)')
 beats=[]
 for i,(a,b,*_) in enumerate(parts):
  words=(a+' '+b).split();beats.append({'id':f'beat-{i+1}','seconds':1.6,'line':a+' '+b,'words':[{'word':w,'key':j==len(words)-1,'start':i*1.6+j*.48*1.6/len(words),'end':i*1.6+(j+1)*.48*1.6/len(words)} for j,w in enumerate(words)]})
 story={'duration':9.6,'fps':60,'beats':beats}
 assembled=('globalThis.STORY='+json.dumps(story,ensure_ascii=False,separators=(',',':'))+';\nif(document.readyState!=="loading")throw Error("manual load expected");\n(()=>{const addEventListener=(name,fn)=>{if(name!=="load")throw Error("unexpected native setup");};\n'+src['story-kit.js'].decode()+'\n})();\nwindow.RS.define=d=>window.nzDef=d; window.NZ_QUOTE_TEST=true;\n'+scene+'\n'+src['manual.js'].decode()).encode()
 brief={'preset':p['preset'],'beats':beats,'parts':parts,'fps':60,'frames':576,'layout':[720,1280],'source':'reel-skills'}
 html=once(src['index.html'].decode(),'Um plano ganha forma','Tipografia autoral')
 files={'scene.js':scene.encode(),'brief.json':canonical(brief),'assembled.js':assembled,'index.html':html.encode(),'manual.js':src['manual.js'],'render.mjs':src['render.mjs'],'qa.py':src['qa.py'],'package.json':src['package.json'],'package-lock.json':src['package-lock.json'],'envelope.json':canonical(x),'check-native.mjs':Path(__file__).with_name('check_kinetic_quote_native.mjs').read_bytes()}
 r={**x['pedido'],'envelope_schema':2,'operacao':x['operacao'],'source_pin':'abb8f8b0849714fe220bf7a8c49b4e00b6e96079','source_proof_commit':'8e9de12068b0dccb077dbe0cb7a40b24a305bf8b','sha256_fonte_historica':PIN['scene.js'],'sha256_peca_canonica':digest(canonical(p)),'origem_sha256_declarado':x['origem_sha256'],'sha256_fonte_adaptada':digest(files['scene.js']),'sha256_brief_canonica':digest(files['brief.json']),'sha256_renderer_adaptado':digest(files['render.mjs']),'sha256_native_check':digest(files['check-native.mjs']),'sha256_assembled':digest(assembled),'layout':[720,1280],'fps':60,'frames':576,'duration_seconds':9.6,'planos':[{'id':b['id'],'start_frame':i*96,'frames':96} for i,b in enumerate(beats)],'originalidade':'IDENTIDADE_E_HASH_APENAS_QA_HUMANO_PENDENTE','audio':'mudo','master':False,'qa_tecnico':'PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','render_executado':False,'can_export':False,'check_nativo':False,'estado':'validated' if x['operacao']=='validar' else READY,'render_interval':{'start_frame':0,'frames':576,'shot_id':None} if x['operacao']=='render' else None}
 return r,files
def stage(x,pinned,out):
 r,files=derive(x,pinned)
 if x['operacao']=='validar':return r
 st=Path(out).parent/STAGE
 if st.exists() or st.is_symlink():raise ValueError('stage already exists')
 st.mkdir()
 for name,b in files.items():(st/name).write_bytes(b)
 return r
def verify_stage(st,r,pinned):
 if not st.is_dir() or st.is_symlink():raise ValueError('invalid stage')
 req=st/'envelope.json'
 if req.is_symlink():raise ValueError('symlink request')
 x=decode(req.read_bytes());expected,files=derive(x,pinned)
 if x['operacao']=='validar':raise ValueError('validate-only stage')
 for k,v in expected.items():exact(r.get(k),v)
 extra=set(r)-set(expected)
 if extra not in (set(),META):raise ValueError('unexpected receipt metadata')
 for k,n in [('git_commit',40),('request_sha256',64)]:
  if k in r and (not isinstance(r[k],str) or not re.fullmatch('[0-9a-f]{'+str(n)+'}',r[k])):raise ValueError('invalid hash metadata')
 for k in ['history_entries','invalid_history_entries']:
  if k in r and (type(r[k])!=int or r[k]<0):raise ValueError('invalid history count')
 if 'edicao' in r and (type(r['edicao'])!=dict or set(r['edicao'])!={'peca.json','montagem.json','parecer.json'} or any(not isinstance(v,str) or not re.fullmatch('[0-9a-f]{64}',v) for v in r['edicao'].values())):raise ValueError('invalid edit metadata')
 for name,b in files.items():
  p=st/name
  if p.is_symlink() or not p.is_file() or p.read_bytes()!=b:raise ValueError('stage mismatch '+name)
 if set(p.name for p in st.iterdir())!=set(files):raise ValueError('unexpected stage content')
 return expected
def check_local(st,r,pinned):
 r=verify_stage(st,r,pinned)
 result=subprocess.run(['node',str(Path(__file__).with_name('check_kinetic_quote_state.cjs')),str(st.resolve())],capture_output=True,check=True,text=True,timeout=30)
 q=json.loads(result.stdout)
 if q['samples']!=576 or q['state_unique']!=576 or q['reverse_seeks']!=576 or not 0<q['maxStep']<3 or not 0<=q['maxRotationStep']<.004 or q['geometry'] is not True or q['pixel_qa'] is not False:raise ValueError('local state evidence')
 for key,field in [('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('renderer_sha256','sha256_renderer_adaptado'),('origin_sha256','sha256_peca_canonica')]:exact(q[key],r[field])
 return r|{'estado':'state_checked_local','check_nativo_estados':q,'kit_lock':'PASS','kit_checkout':False}
