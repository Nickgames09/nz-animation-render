"""Closed declarative Cyber HUD route, based on existing native Reel Canvas V2 proof."""
import hashlib,json,re,subprocess
from pathlib import Path
MOTOR='reel-skills-cyber-hud';STAGE='cyber-hud-stage';READY='cyber_hud_ready';FRAMES=540;FPS=60
SOURCE='2a256233eaa2794503c65bed0bea1efe05f8bba7';PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079';META={'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'}
PRESETS={
 'onda':{'title':'FORMA.06','subtitle':'ESCULTURA VIRTUAL • ONDA DE DOBRAS','labels':['PARES EM ONDA','ABRIR EM CADEIA','RETORNO INVERSO'],'beat':['Onda','Cadeia','Retorno'],'group':'Math.floor(i/2)','delays':[0,.65,1.2],'duration':[4.8,4.9,5.0],'settle':[6.95,6.70,6.45],'settle_duration':[1.8,1.8,1.8],'spin':'1.85'},
 'trios':{'title':'TRAMA.06','subtitle':'ESCULTURA VIRTUAL • TRIOS INTERCALADOS','labels':['TRIO INICIAL','TRIO OPOSTO','FECHO ALTERNADO'],'beat':['Trio inicial','Trio oposto','Fecho'],'group':'i%2','delays':[0,.85],'duration':[5.7,5.4],'settle':[7.0,6.45],'settle_duration':[1.5,2.1],'spin':'-1.85'}
}
PINS={
'LICENSE':'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79',
'manifest.json':'1e10e2c6aebd083f4ebf13bd8ecedcd772b264e293c607167a5753dcb0e91d3b', 
'nz-reel-canvas-cloud-proof.yml':'66337e2f37aa280536d9dfdaa6e1e2b0c3b358adfbac8877eaa31e85ae69679e',
'package-lock.json':'1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f',
'package.json':'8026d2375799b135e87453f6b4e61564b389f9b9cca1cb5d33ec64cf2fb620c6',
'plan.js':'01528c03d4f56b95d56812f0c120d4538458e7e72250c4a0f8a6cf22a61e2026',
'plan.test.mjs':'fc735b29a2f0626dcd1556a233bae0f5fe5b05eb2d759eb337101ef3d85b3110',
'prepare.py':'6098f702a4ee32dcb0d0d841e1fa3d526cae57729b4712b8adeefaf7657fcb8d',
'qa.py':'e557acab2ea7c8d22005fab695094627a362288a4c0f68ca00b02e40594afa8c',
'render.mjs':'17c2a95d9ab23e1adc9b5a14a04c9b03322023d63c6ab31bc00d5e04d594cf64',
'scene.js':'0926ef695c66ea2f6aad569baa8dfe1fb0e08b6b55c6565ead6bd81557a15780',
'story-kit.js':'c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71'}
# Official manifest bytes contain the full source provenance and original QA ROI.
def canonical(x):return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def digest(b):return hashlib.sha256(b).hexdigest()
def strict(b):
 def pairs(p):
  d={}
  for k,v in p:
   if k in d:raise ValueError('duplicate')
   d[k]=v
  return d
 return json.loads(b,object_pairs_hook=pairs,parse_constant=lambda _:(_ for _ in ()).throw(ValueError('invalid number')))
def require(ok,msg='Cyber HUD rejected'):
 if not ok:raise ValueError(msg)
def exact(x,y):require(canonical(x)==canonical(y))
def keys(x,n):require(type(x)is dict and set(x)==set(n.split()))
def decode(b):
 require(type(b)is bytes and len(b)<=8192);x=strict(b)
 keys(x,'schema destino operacao pedido peca origem_sha256');exact(x['schema'],2);exact(x['destino'],'github-public-review')
 require(x['operacao'] in ('validar','check','render'))
 q=x['pedido'];keys(q,'schema id motor peca modo');exact(q['schema'],1);exact(q['motor'],MOTOR);exact(q['modo'],'prova')
 for n in ('id','peca'):require(type(q[n])is str and re.fullmatch('[a-z0-9][a-z0-9-]{2,63}',q[n]))
 p=x['peca'];keys(p,'motor tipo fps tema preset');exact(p['motor'],MOTOR);exact(p['tipo'],'prova');exact(p['fps'],60);exact(p['tema'],'esculturas-geometricas');require(type(p['preset'])is str and p['preset'] in PRESETS)
 exact(x['origem_sha256'],digest(canonical(p)));return x
def readpins(p):
 p=Path(p);out={}
 for n,h in PINS.items():
  f=p/n;require(f.is_file() and not f.is_symlink());b=f.read_bytes();require(digest(b)==h,'pin mismatch');out[n]=b
 return out
def once(s,a,b):require(s.count(a)==1,'anchor mismatch');return s.replace(a,b,1)
def js(x):return json.dumps(x,ensure_ascii=False,separators=(',',':'))
def derive(x,pin):
 x=decode(canonical(x));p=readpins(pin);cfg=PRESETS[x['peca']['preset']]
 plan=p['plan.js'].decode()
 plan=once(plan,"beats=[{t:0,d:3,label:'Abrir'},{t:3,d:3,label:'Desdobrar'},{t:6,d:3,label:'Acomodar'}]",'beats='+js([dict(t=i*3,d=3,label=b) for i,b in enumerate(cfg['beat'])]))
 plan=once(plan,'pair=i%3,open=smooth((t-[0,.45,.90][pair])/[4.8,5.1,5.5][pair]),settle=smooth((t-(6.45+.30*pair))/1.8)','pair='+cfg['group']+',open=smooth((t-'+js(cfg['delays'])+'[pair])/'+js(cfg['duration'])+'[pair]),settle=smooth((t-'+js(cfg['settle'])+'[pair])/'+js(cfg['settle_duration'])+'[pair])')
 plan=once(plan,'coreYaw:t*1.85,facets:facetGeometry(t*1.85)','coreYaw:t*('+cfg['spin']+'),facets:facetGeometry(t*('+cfg['spin']+'))')
 plan=once(plan,"title:'DOBRA.EXE'",'title:'+js(cfg['title']))
 scene=p['scene.js'].decode();scene=once(scene,"'DOBRA.EXE'",js(cfg['title']));scene=once(scene,"'ESCULTURA VIRTUAL • FLOR GEOMÉTRICA'",js(cfg['subtitle']));scene=once(scene,"['ABRIR PARES','DESDOBRAR','ACOMODAR']",js(cfg['labels']))
 files={'plan.js':plan.encode(),'scene.js':scene.encode(),'plan.test.mjs':p['plan.test.mjs'],'story-kit.js':p['story-kit.js'],'LICENSE':p['LICENSE'],'package.json':p['package.json'],'package-lock.json':p['package-lock.json'],'qa.py':p['qa.py'],'envelope.json':canonical(x)}
 m=strict(p['manifest.json']);spec=m['fixtures'][MOTOR]
 spec['hashes']={n:digest(files[n]) for n in spec['hashes']}
 files['manifest.json']=canonical(m);files['spec.json']=canonical({'id':MOTOR,**spec})
 files['render-scene.mjs']=b'\n'.join(files[f] for f in ('plan.js','story-kit.js','scene.js'))
 files['index.html']=b'<!doctype html><html><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>'
 renderer=p['render.mjs'].decode()
 renderer=once(renderer,"root=path.join(base,'work',id)","root=base")
 renderer=once(renderer,"fs.mkdirSync(path.join(out,'frames'),{recursive:true});","const checkOnly=process.argv.includes('--check-only');fs.mkdirSync(checkOnly?out:path.join(out,'frames'),{recursive:true});")
 anchor=' const hashes=[],begin=Date.now();'
 ext=Path(__file__).with_name('cyber-native-check-fragment.js').read_text()
 renderer=once(renderer,anchor,ext+'\n'+anchor)
 renderer=once(renderer,'}finally{await browser.close();}',' }\n}finally{await browser.close();}')
 files['render.mjs']=renderer.encode()
 brief={'preset':x['peca']['preset'],'labels':cfg['labels'],'title':cfg['title'],'beats':cfg['beat'],'action_groups':cfg['group'],'opening':cfg['delays'],'settle':cfg['settle'],'rotation':cfg['spin'],'frames':FRAMES}
 files['brief.json']=canonical(brief)
 o=x['operacao']
 r={**x['pedido'],'envelope_schema':2,'operacao':o,'estado':'validated' if o=='validar' else READY,'sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],'source_pin':PIN,'source_proof_commit':SOURCE,'source_blob':spec['source_blob'],'sha256_fonte_historica':PINS['scene.js'],'sha256_fonte_adaptada':digest(files['scene.js']),'sha256_plan_adaptado':digest(files['plan.js']),'sha256_brief_canonica':digest(files['brief.json']),'sha256_scene_compilada':digest(files['render-scene.mjs']),'sha256_renderer_adaptado':digest(files['render.mjs']),'sha256_spec':digest(files['spec.json']),'layout':[720,1280],'fps':60,'frames':540,'duration_seconds':9.0,'planos':[{'id':'fase-'+str(i+1),'start_frame':i*180,'frames':180} for i in range(3)],'render_interval':{'start_frame':0,'frames':540,'shot_id':None} if o=='render' else None,'originalidade':'IDENTIDADE_E_HASH_APENAS_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','qa_tecnico':'PENDENTE','audio':'mudo','render_executado':False,'master':False,'can_export':False,'check_nativo':False}
 return r,files
def stage(x,pin,out):
 r,files=derive(x,pin)
 if x['operacao']!='validar':
  d=Path(out).parent/STAGE;require(not d.exists() and not d.is_symlink());d.mkdir()
  for n,b in files.items():(d/n).write_bytes(b)
 return r
def verify_stage(d,r,pin):
 d=Path(d);require(d.is_dir() and not d.is_symlink());e=d/'envelope.json';require(e.is_file() and not e.is_symlink())
 x=decode(e.read_bytes());expected,files=derive(x,pin);require(x['operacao']!='validar')
 require(set(r)-set(expected) in (set(),META));require(all(canonical(r.get(k))==canonical(v) for k,v in expected.items()))
 if META<=set(r):
  for n,l in [('git_commit',40),('request_sha256',64)]:require(type(r[n])is str and re.fullmatch('[0-9a-f]{'+str(l)+'}',r[n]))
  for n in ('history_entries','invalid_history_entries'):require(type(r[n])is int and r[n]>=0)
  require(type(r['edicao'])is dict and set(r['edicao'])=={'peca.json','montagem.json','parecer.json'} and all(type(h)is str and re.fullmatch('[0-9a-f]{64}',h) for h in r['edicao'].values()))
 require(set(p.name for p in d.iterdir())==set(files))
 for n,b in files.items():f=d/n;require(f.is_file() and not f.is_symlink() and f.read_bytes()==b)
 return expected,files
def check_local(d,r,pin):
 expected,_=verify_stage(d,r,pin);d=Path(d).resolve()
 subprocess.run(['node','--test',str(d/'plan.test.mjs')],cwd=d,capture_output=True,check=True,timeout=30)
 run=subprocess.run(['node',str(Path(__file__).with_name('check_cyber_hud.cjs')),str(d)],capture_output=True,text=True,check=True,timeout=30)
 q=strict(run.stdout.encode());require(q['samples']==q['state_unique']==q['reverse_seeks']==540 and q['historical_physics']==7 and q['geometry'] is True and q['pixel_qa'] is False)
 for a,b in [('plan_sha256','sha256_plan_adaptado'),('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('renderer_sha256','sha256_renderer_adaptado'),('origin_sha256','sha256_peca_canonica')]:exact(q[a],expected[b])
 return expected|{'estado':'state_checked_local','kit_lock':'PASS','kit_checkout':False,'check_nativo_estados':q}
