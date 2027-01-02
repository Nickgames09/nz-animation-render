"""Closed CRT numerical calibration; same exact historical technical compositor, no creative source."""
import argparse,hashlib,json,math,re,subprocess,tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];REL=Path('engines/reel/crt-matrix-gateway')
MOTOR='reel-skills-crt-matrix';STAGE='crt-matrix-stage';READY='crt_matrix_ready';FRAMES=540;FPS=60
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079';PROOF='9b72293a18bc8b9dd767072614cf132cae6c72ed';RUN=53020789465;STYLE='styles/game-and-retro/crt-matrix/'
HISTORICAL_SCENE_SHA='ab64675a6e5ad57c99b25607b9d1b2e247df937bc902ab6675a6860639501723'
HASHES={'compositor-native.js':'624a23fa95dcd249e61b271aeb4adc367df6c723b009c2699c85e5fc6e619505','after-native.js':'22c563c75a17afaf23d7484efe38fffc10baa0d523f365e22359c887c09a3285','bezel-native.js':'a775f9a9d4460cc80cd667995a143ee72a13298af4a6f49278f524600cb5ccac','plan-engine.cjs':'d200682fc7dcc81cc03b231f68335a4faf05cda9feb8e2db894b557d5794ad16','mask-engine.js':'abb661dbb970283e27aa6720f7b80931b829cdf0b5ec98e161380bfc0435241e','check.cjs':'cfe0878b895a7ec043643c9526b8ff60caeadfe3cf2d7acf0ce42714f8b47fde'}
PRESETS={'barras-moveis':dict(mode='bars',x0=235,dx=245,y0=620,amp=108,freq=.74,r=100,rate=1.28),'aneis-moveis':dict(mode='rings',x0=254,dx=205,y0=600,amp=126,freq=.59,r=112,rate=1.65)}
SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z');HEX=re.compile(r'[0-9a-f]{64}\Z')
def require(ok,msg='Contrato CRT rejeitado'):
 if not ok:raise ValueError(msg)
def canonical(x):return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def digest(b):return hashlib.sha256(b).hexdigest()
def fields(x,k):require(type(x)is dict and set(x)==set(k))
def unique(p):
 r={}
 for k,v in p:require(k not in r);r[k]=v
 return r
def decode(raw,stem=None):
 require(type(raw)is bytes and 0<len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=lambda _:require(False));fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in ('validar','check','render'))
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));fields(p,('motor','tipo','fps','tema','preset'))
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(r['id']==stem)
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==60 and p['tema']=='calibracao-crt' and type(p['preset'])is str and p['preset'] in PRESETS)
 require(type(x['origem_sha256'])is str and x['origem_sha256']==digest(canonical(p)));return x
def signature(x):return PRESETS[decode(canonical(x))['peca']['preset']]
def originals(root):
 d=Path(root)/REL;out={}
 for n,h in HASHES.items():
  p=d/n;require(p.is_file() and not p.is_symlink());v=p.read_bytes();require(digest(v)==h);out[n]=v
 return out
def once(s,a,b):require(s.count(a)==1,'Native anchor mismatch');return s.replace(a,b,1)
def build(x,src):
 x=decode(canonical(x));p=x['peca'];cfg=PRESETS[p['preset']]
 plan=once(src['plan-engine.cjs'].decode(),'/* CONFIG */',canonical(cfg).decode().strip()).encode()
 body='const NZ_PATTERN=(()=>{\n'+once(plan.decode(),'module.exports={duration,fps,at};','return {duration,fps,at};')+'\n})();\n(()=>{\n'+'\n'.join(src[n].decode() for n in ('compositor-native.js','after-native.js','bezel-native.js','mask-engine.js'))+'\n})();\n'
 require('const term' in body and 'RS.cues=()=>[]' in body and body.count('RS.define(')==1 and 'RS.bloom(g,.26' in body and 'v < .28 ? 4 : 3 + Math.round(v * 6)' in body)
 labels=('Grade A','Deslocamento A','Controle A') if p['preset']=='barras-moveis' else ('Grade B','Deslocamento B','Controle B')
 brief=dict(id='calibracao-crt',title='Calibração CRT',size=[720,1280],duration=9,fps=60,beats=[dict(id='fase-'+str(i+1),seconds=3,line=l,words=[]) for i,l in enumerate(labels)])
 shots=[dict(id='fase-'+str(i+1),start_frame=i*180,frames=180,texto=l,destaque=0) for i,l in enumerate(labels)]
 f={'request.json':canonical(x),'config.json':canonical(cfg),'brief.json':canonical(brief),'story.js':body.encode(),'plan.cjs':plan}
 r={**x['pedido'],'envelope_schema':2,'operacao':x['operacao'],'estado':READY if x['operacao']!='validar' else 'validated','sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],'source_proof_commit':PROOF,'source_pin':PIN,'sha256_fonte_historica':HISTORICAL_SCENE_SHA,'sha256_fonte_adaptada':digest(f['story.js']),'sha256_brief_canonica':digest(f['brief.json']),'config_sha256':digest(f['config.json']),'plan_sha256':digest(plan),'compositor_sha256':HASHES['compositor-native.js'],'sha256_envelope_canonico':digest(f['request.json']),'stage_hashes':{k:digest(v) for k,v in f.items()},'preset':p['preset'],'layout':[720,1280],'fps':60,'frames':540,'planos':shots,'render_interval':{'start_frame':0,'frames':540,'shot_id':None} if x['operacao']=='render' else None,'originalidade':'ASSINATURA_MASCARA_NUMERICA_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','qa_tecnico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,f
def stage(x,root,out):
 r,f=build(x,originals(root))
 if x['operacao']!='validar':
  d=out.parent/STAGE;d.mkdir(exist_ok=False)
  for n,b in f.items():(d/n).write_bytes(b)
 return r
def verify_stage(d,r,root):
 require(d.is_dir() and not d.is_symlink());f={}
 for p in d.iterdir():require(p.is_file() and not p.is_symlink());f[p.name]=p.read_bytes()
 x=decode(f['request.json']);a,b=build(x,originals(root));require(f==b and all(k in r and canonical(r[k])==canonical(v) for k,v in a.items()))
 require(set(r)-set(a) in (set(),{'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'}));return x
def physical(plan,root):
 originals(root)
 with tempfile.TemporaryDirectory() as t:
  p=Path(t)/'plan.cjs';p.write_bytes(plan)
  q=json.loads(subprocess.check_output(['node',str(Path(root)/REL/'check.cjs'),str(p)],text=True,timeout=30));state_gate(q);return q
def state_gate(c):
 require(c['states']==c['reverse']==c['unique']==540 and c['physical']==539 and 0<c['minStep']<=c['maxStep']<3)
 x0,y0,x1,y1=c['bounds'];require(28<x0<x1<692 and 240<y0<y1<990 and HEX.fullmatch(c['state_sha256']))
def native_evidence(r):
 require(r['motor']==MOTOR and r['kit_lock']=='PASS' and r['kit_checkout'] is True)
 a,b=r['check_nativo_estados'],r['check_nativo_browser'];require(a['samples']==540 and a['boundary_cases']==2 and len(a['cases'])==2 and {c['preset'] for c in a['cases']}==set(PRESETS))
 for c in a['cases']:state_gate(c)
 require(len({c['state_sha256'] for c in a['cases']})==2)
 selected=next(c for c in a['cases'] if c['preset']==r['preset']);require(a['selected']==selected and b['state_sha256']==selected['state_sha256'])
 require(b['samples']==b['unique']==540 and b['native_seek_exact']==10 and b['mask_seek_exact']==10 and b['mask_unique']==540 and b['mask_lag_samples']==510 and .05<b['mask_lag_min']<=255)
 for k in ('source_frame_list_sha256','mask_frame_list_sha256'):require(type(b[k])is str and HEX.fullmatch(b[k]))
 require(len(b['luma'])==10 and {q['f'] for q in b['luma']}=={0,66,134,168,230,300,372,430,480,539})
 for q in b['luma']:require(20<=q['mean']<=255 and q['max']-q['min']>=85 and .15<=q['bright']<=1)
 for k,f in [('config_sha256','config_sha256'),('origin_sha256','origem_sha256_declarado'),('source_sha256','sha256_fonte_adaptada'),('plan_sha256','plan_sha256'),('brief_sha256','sha256_brief_canonica'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')]:
  require(type(r[f])is str and HEX.fullmatch(r[f]) and a[k]==b[k]==r[f])
 require(r['compositor_sha256']==HASHES['compositor-native.js'] and r['origem_sha256_declarado']==r['sha256_peca_canonica'])
def runner_check(kit,st,receipt):
 from nz_bar_race_fixture import LOCK as BAR_LOCK,verify_pinned_kit,materialize_kit
 from nz_liquid_motion_fixture import gateway_metadata
 lock={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
 lock.update({STYLE+'story.js':'b83e7cf3e19bc1a77f72dce6bbbc187ef0b1c3c3f6b373d4248c22d9fe391dd9',STYLE+'SKILL.md':'b3e6f8372fd6af23673ecd1391466cdba2d0d1b276f06c3cf13cb33b0291b29b'})
 r=json.loads(receipt.read_bytes());x=verify_stage(st,r,ROOT);require(x['operacao'] in ('check','render'));gateway_metadata(x,r,receipt)
 verify_pinned_kit(kit,None,lock,PIN,STYLE+'story.js');src=originals(ROOT)
 cases=[]
 for p in PRESETS:
  piece={**x['peca'],'preset':p};_,f=build({**x,'peca':piece,'origem_sha256':digest(canonical(piece))},src);cases.append(dict(preset=p,**physical(f['plan.cjs'],ROOT)))
 materialize_kit(kit,(st/'story.js').read_bytes(),(st/'brief.json').read_bytes());dest=kit/'nz';r.update(index_sha256=digest((dest/'index.html').read_bytes()),runtime_brief_sha256=digest((dest/'brief.js').read_bytes()))
 bind={'config_sha256':r['config_sha256'],'origin_sha256':r['origem_sha256_declarado'],'source_sha256':r['sha256_fonte_adaptada'],'plan_sha256':r['plan_sha256'],'brief_sha256':r['sha256_brief_canonica'],'index_sha256':r['index_sha256'],'runtime_brief_sha256':r['runtime_brief_sha256']}
 r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,check_nativo_estados=dict(samples=540,boundary_cases=2,cases=cases,selected=next(c for c in cases if c['preset']==r['preset']),**bind));receipt.write_bytes(canonical(r))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--kit',required=True,type=Path);p.add_argument('--stage',required=True,type=Path);p.add_argument('--receipt',required=True,type=Path);a=p.parse_args();runner_check(a.kit,a.stage,a.receipt)
