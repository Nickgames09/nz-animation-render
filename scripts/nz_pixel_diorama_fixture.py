"""Closed neutral Pixel Diorama 2D raster adapter; historical Playwright renderer and native tile helpers."""
import argparse,hashlib,json,math,re,shutil,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];REL=Path('engines/reel/pixel-diorama-gateway')
MOTOR='reel-skills-pixel-diorama';STAGE='pixel-diorama-stage';READY='pixel_diorama_ready';FRAMES=540;FPS=60
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079';PROOF='1fe414decdc92e211321f54c83fc4cacfe8b935e';RUN=53026687177
KIT='c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71'
HASHES={'LICENSE': 'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79', 'examples.json': 'f8271d067f8bb2b0d999780d12dfd5bb42e6c5d4f09290e7130363eca858c721', 'pixel-font.js': 'c99b85e8fcd6e001b01c8a22a8d79c33778536956c619cbfb37986b293010eea', 'plan.js': '9edea443f12a357a9bebf7fbc3f31302dd3da5fdf617c5bce84a93001b49ee1d', 'raster-test.mjs': '863a5d7f0daa42086b3d1c89b800cc635f1fc6807ffd5837600271238150e702', 'render.mjs': '91bb59a2f2225117323b50c36c150ac9535a6b710d3ae5f2038d5598e37efc75', 'scene-adapter.js': 'd3bccb1464f45c1d2136ab16b06fdf2902fb367eeeab5fd78e180a5f3d55efe3', 'tile-adapter.js': '40eb6b10728e494a05ea94010191ff075f07570a00fd59fe356ad2ef5c050f4a'}
EXAMPLES={'quadrados':250,'retangulos':240};KEYS=(0,66,114,147,204,270,315,390,480,539)
SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z');HEX=re.compile(r'[0-9a-f]{64}\Z')
def require(ok,msg='Contrato Pixel Diorama rejeitado'):
 if not ok:raise ValueError(msg)
def canonical(x):return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def digest(b):return hashlib.sha256(b).hexdigest()
def fields(x,k):require(type(x)is dict and set(x)==set(k))
def unique(p):
 r={}
 for k,v in p:require(k not in r);r[k]=v
 return r
def config(p):
 fields(p,('motor','tipo','fps','tema','perfil'));require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps']) is int and p['fps']==60 and p['tema']=='montagem-modular-sintetica' and type(p['perfil']) is str and p['perfil'] in EXAMPLES)
 return dict(version=1,profile=p['perfil'],fps=60,duration=9)
def decode(raw,stem=None):
 require(type(raw)is bytes and 0<len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=lambda _:require(False));fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in ('validar','check','render'))
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));config(p)
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova' and all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(r['id']==stem)
 require(type(x['origem_sha256'])is str and x['origem_sha256']==digest(canonical(p)));return x
def signature(x):
 p=decode(canonical(x))['peca'];return p['perfil']
def originals(root):
 out={}
 for n,h in HASHES.items():
  p=Path(root)/REL/n;require(p.is_file() and not p.is_symlink());b=p.read_bytes();require(digest(b)==h);out[n]=b
 return out
def once(s,a,b):require(s.count(a)==1,'Original renderer anchor mismatch');return s.replace(a,b,1)
def compile_renderer(src):
 s=src.decode()
 s=once(s,"fs.mkdirSync(path.join(out,'frames'),{recursive:true});","const OP=process.env.NZ_OPERATION; if(!['check','render'].includes(OP))throw Error('operation');fs.mkdirSync(out);if(OP==='render')fs.mkdirSync(path.join(out,'frames'));")
 s=once(s," async function capture(", """ const physical=await page.evaluate(()=>{const cases=[{version:1,profile:'quadrados',fps:60,duration:9},{version:1,profile:'retangulos',fps:60,duration:9},NZ_REQUEST].map(q=>({config:q,...NZ_PIXEL.check(NZ_PIXEL.compile(q))}));return {runtime:'rs2d-pixel',cases};});
 fs.writeFileSync(path.join(out,'physical.json'),JSON.stringify(physical,null,2));
 async function capture(""")
 s=once(s,"const c=document.getElementById('c'),s=window.nzState();let qa=null;","const c=document.getElementById('c'),s=window.nzState();const expected=NZ_PIXEL.state(NZ_PIXEL.compile(NZ_REQUEST),Math.max(0,Math.min(539,Math.round(t*60))));if(JSON.stringify(s)!==JSON.stringify(expected)||SHOWCASE.cues.length!==0)throw Error('actual rendered state or silent contract mismatch');let qa=null;")
 s=once(s,"row={f,same:a.hash===b.hash,stateEqual:JSON.stringify(a.state)===JSON.stringify(b.state),state:a.state,luma:a.qa}","row={f,same:a.hash===b.hash,stateEqual:JSON.stringify(a.state)===JSON.stringify(b.state),state:a.state,luma:a.qa,hash:a.hash}")
 s=once(s," if(errors.length)throw Error(errors.join('\\n'));"," for(const row of [...qa].reverse()){const q=await capture(row.f,.94,true);if(q.hash!==row.hash||JSON.stringify(q.state)!==JSON.stringify(row.state))throw Error('reverse exact seek '+row.f);row.reverseExact=true;}fs.writeFileSync(path.join(out,'qa.json'),JSON.stringify(qa,null,2));\n if(errors.length)throw Error(errors.join('\\n'));")
 s=once(s,"fs.writeFileSync(path.join(out,'still-'+String(f).padStart(3,'0')+'.jpg'),a.b);","if(OP==='render')fs.writeFileSync(path.join(out,'still-'+String(f).padStart(3,'0')+'.jpg'),a.b);")
 s=once(s,"fs.writeFileSync(path.join(out,'frames','f'+String(f).padStart(4,'0')+'.jpg'),a.b);","if(OP==='render')fs.writeFileSync(path.join(out,'frames','f'+String(f).padStart(4,'0')+'.jpg'),a.b,{flag:'wx'});")
 return s.encode()
def build(x,src):
 x=decode(canonical(x));cfg=config(x['peca'])
 brief={'title':'Amostra sintética','fps':60,'duration':9,'beats':[{'t':t,'d':3,'seconds':3,'line':'','words':[]} for t in (0,3,6)]}
 f={'request.json':canonical(x),'config.json':canonical(cfg),'brief.json':canonical(brief),'plan.js':src['plan.js'],'tile-adapter.js':src['tile-adapter.js'],'pixel-font.js':src['pixel-font.js'],'scene-adapter.js':src['scene-adapter.js'],'raster-test.mjs':src['raster-test.mjs'],'examples.json':src['examples.json'],'render.mjs':compile_renderer(src['render.mjs'])}
 r={**x['pedido'],'envelope_schema':2,'operacao':x['operacao'],'estado':READY if x['operacao']!='validar' else 'validated','sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],'source_proof_commit':PROOF,'source_pin':PIN,'original_renderer_sha256':HASHES['render.mjs'],'sha256_fonte_adaptada':digest(f['plan.js']+f['tile-adapter.js']+f['pixel-font.js']+f['scene-adapter.js']+f['raster-test.mjs']+f['examples.json']),'sha256_brief_canonica':digest(f['brief.json']),'config_sha256':digest(f['config.json']),'stage_hashes':{k:digest(v) for k,v in f.items()},'config':cfg,'layout':[720,1280],'fps':60,'frames':540,'planos':[dict(id='medicao',start_frame=0,frames=540,texto='',destaque=None)],'render_interval':{'start_frame':0,'frames':540,'shot_id':None} if x['operacao']=='render' else None,'originalidade':'ASSINATURA_MODULAR_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','qa_tecnico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,f
def stage(x,root,out):
 r,f=build(x,originals(root))
 if x['operacao']!='validar':
  d=out.parent/STAGE;d.mkdir(exist_ok=False)
  for n,b in f.items():(d/n).write_bytes(b)
 return r
def verify_stage(d,r):
 require(d.is_dir() and not d.is_symlink());f={}
 for p in d.iterdir():
  require(p.is_file() and not p.is_symlink());f[p.name]=p.read_bytes()
 x=decode(f['request.json']);a,b=build(x,originals(ROOT));require(f==b and all(k in r and canonical(r[k])==canonical(v) for k,v in a.items()))
 require(set(r)-set(a) in (set(),{'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'}));return x
def physical_gate(q,cfg):
 require(q['config']==cfg and q['frames']==q['reverseEqual']==540 and q['finalPlaced']==EXAMPLES[cfg['profile']])
 for k in ('movingFrames','introducedFrames','minSeparation','maxStep','contacts','minCrop'):require(type(q[k]) is int)
 require(q['movingFrames']==535 and q['introducedFrames']==4 and q['minSeparation']>=20 and q['maxStep']==1 and q['contacts']=={'quadrados':108375,'retangulos':104040}[cfg['profile']] and q['minCrop']>=23)
def raster_gate(q,profile):
 require(q['profile']==profile and q['logicalRasterUnique']==540 and q['adjacentDuplicates']==0 and q['sourceOnly'] is True)
 for k in ('minLag30','medianLag30','maxBelowProxyFrames','minLuma','minRange','minBright'):require(type(q[k]) in (int,float) and math.isfinite(q[k]))
 require(q['minLag30']>.806 and q['medianLag30']>=q['minLag30'] and type(q['maxBelowProxyFrames']) is int and 0<=q['maxBelowProxyFrames']<30 and 40<=q['minLuma']<=255 and q['minRange']>=60 and .4<=q['minBright']<=1)
def native_evidence(r):
 require(r['motor']==MOTOR and r['kit_lock']=='PASS' and r['kit_checkout'] is True)
 a,b=r['check_nativo_estados'],r['check_nativo_browser'];require(a['samples']==540 and a['runtime']=='rs2d-pixel' and len(a['cases'])==3 and a['selected']==a['cases'][2])
 for i,p in enumerate(EXAMPLES):physical_gate(a['cases'][i],dict(version=1,profile=p,fps=60,duration=9))
 physical_gate(a['selected'],r['config'])
 require(b['samples']==b['unique']==540 and b['native_seek_exact']==10 and b['actual_state_checks']==540 and b['runtime']=='rs2d-pixel' and type(b['source_frame_list_sha256'])is str and HEX.fullmatch(b['source_frame_list_sha256']))
 require(len(b['luma'])==10 and {q['f'] for q in b['luma']}==set(KEYS))
 for q in b['luma']:require(40<=q['mean']<=255 and q['max']-q['min']>=60 and .4<=q['bright']<=1)
 ras=a['source_raster'];require(type(ras)is list and len(ras)==2 and HEX.fullmatch(a['source_raster_sha256']) and a['source_raster_sha256']==b['source_raster_sha256'])
 for p,q in zip(EXAMPLES,ras):raster_gate(q,p)
 for k in ('config_sha256','origem_sha256_declarado','sha256_fonte_adaptada','sha256_brief_canonica','index_sha256','runtime_script_sha256','runtime_renderer_sha256'):
  require(type(r[k])is str and HEX.fullmatch(r[k]) and a[k]==b[k]==r[k])
 require(r['original_renderer_sha256']==HASHES['render.mjs'] and r['origem_sha256_declarado']==r['sha256_peca_canonica'])
def runner_prepare(kit,st,receipt):
 from nz_liquid_motion_fixture import gateway_metadata
 r=json.loads(receipt.read_bytes());x=verify_stage(st,r);gateway_metadata(x,r,receipt)
 require(subprocess.check_output(['git','-C',str(kit),'rev-parse','HEAD'],text=True).strip()==PIN)
 require({str(p.relative_to(kit)) for p in kit.rglob('*') if p.is_file() and '.git' not in p.relative_to(kit).parts}=={'LICENSE','kit/story-kit.js'})
 require(digest((kit/'LICENSE').read_bytes())==HASHES['LICENSE'] and digest((kit/'kit/story-kit.js').read_bytes())==KIT)
 prefix=b'globalThis.NZ_REQUEST='+ canonical(r['config']).rstrip()+b';\nglobalThis.STORY='+ (st/'brief.json').read_bytes().rstrip()+b';\n'
 module=prefix+b'\n'.join((p.read_bytes() for p in (st/'plan.js',kit/'kit/story-kit.js',st/'pixel-font.js',st/'tile-adapter.js',st/'scene-adapter.js')))
 idx=b'<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style></head><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>'
 (st/'render-scene.mjs').write_bytes(module);(st/'index.html').write_bytes(idx)
 r.update(index_sha256=digest(idx),runtime_script_sha256=digest(module),runtime_renderer_sha256=digest((st/'render.mjs').read_bytes()));receipt.write_bytes(canonical(r))
def runner_finish(st,receipt):
 r=json.loads(receipt.read_bytes());out=st/'out'
 for p,k in [('index.html','index_sha256'),('render-scene.mjs','runtime_script_sha256'),('render.mjs','runtime_renderer_sha256')]:require(digest((st/p).read_bytes())==r[k])
 raster_file=receipt.parent/'pixel-diorama-source-raster.jsonl';raster=[json.loads(l) for l in raster_file.read_text().splitlines()];require(len(raster)==2)
 for profile,q in zip(EXAMPLES,raster):raster_gate(q,profile)
 physical=json.loads((out/'physical.json').read_bytes());frames=json.loads((out/'frames.json').read_bytes());qa=json.loads((out/'qa.json').read_bytes())
 require(frames['native']==frames['unique']==540 and frames['adjacentDuplicates']==0 and frames['fps']==60 and frames['duration']==9 and len(frames['hashes'])==len(set(frames['hashes']))==540 and all(HEX.fullmatch(h) for h in frames['hashes']))
 require(len(qa)==10 and {x['f'] for x in qa}==set(KEYS) and all(x['same'] is True and x['stateEqual'] is True and x['reverseExact'] is True and HEX.fullmatch(x['hash']) for x in qa))
 if r['operacao']=='render':
  files=sorted((out/'frames').iterdir());require([p.name for p in files]==[f'f{i:04d}.jpg' for i in range(540)] and all(p.is_file() and not p.is_symlink() for p in files));require([digest(p.read_bytes()) for p in files]==frames['hashes'])
 else:require(not (out/'frames').exists())
 binds={k:r[k] for k in ('config_sha256','origem_sha256_declarado','sha256_fonte_adaptada','sha256_brief_canonica','index_sha256','runtime_script_sha256','runtime_renderer_sha256')}
 r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,check_nativo_estados=dict(samples=540,runtime=physical['runtime'],cases=physical['cases'],selected=physical['cases'][2],source_raster=raster,source_raster_sha256=digest(raster_file.read_bytes()),**binds),check_nativo_browser=dict(samples=540,unique=540,native_seek_exact=10,actual_state_checks=540,runtime=physical['runtime'],source_raster_sha256=digest(raster_file.read_bytes()),source_frame_list_sha256=digest('\n'.join(frames['hashes']).encode()),luma=[dict(f=q['f'],**q['luma']) for q in qa],**binds))
 native_evidence(r);receipt.write_bytes(canonical(r))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('operation',choices=['prepare','finish']);p.add_argument('--kit',type=Path);p.add_argument('--stage',type=Path,required=True);p.add_argument('--receipt',type=Path,required=True);a=p.parse_args()
 (runner_prepare(a.kit,a.stage,a.receipt) if a.operation=='prepare' else runner_finish(a.stage,a.receipt))

