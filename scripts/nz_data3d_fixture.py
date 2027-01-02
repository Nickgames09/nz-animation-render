"""Closed neutral 3D stack geometry adapter; original Playwright renderer and R3 helpers are pinned."""
import argparse,hashlib,json,math,re,shutil,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];REL=Path('engines/reel/data-3d-gateway')
MOTOR='reel-skills-data-3d';STAGE='data-3d-stage';READY='data_3d_ready';FRAMES=540;FPS=60
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079';PROOF='99cf37ca9bb3f4c655bb3f0eb67fd93c75c50853';RUN=53023786725
KIT='c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71'
HASHES={'LICENSE':'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79','candidate.js':'23843d705617ef467e0dd6c00cca674e23f6473630471dc613d1e579ec465e3d','r3-helpers.js':'bdcb6158321070ad4fa496ee83ab80b7facf3ab80096c637d19282fc8f622811','render.mjs':'91bb59a2f2225117323b50c36c150ac9535a6b710d3ae5f2038d5598e37efc75','scene-adapter.js':'1e55bc4be00995b5c533008d01a96aca55bcb59b7a9d50af222a094da88c4528'}
EXAMPLES={'prismas':[3,1,5],'discos':[2,5,3,4]};KEYS=(0,66,114,147,204,270,315,390,480,539)
SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z');HEX=re.compile(r'[0-9a-f]{64}\Z')
def require(ok,msg='Contrato Data3D rejeitado'):
 if not ok:raise ValueError(msg)
def canonical(x):return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def digest(b):return hashlib.sha256(b).hexdigest()
def fields(x,k):require(type(x)is dict and set(x)==set(k))
def unique(p):
 r={}
 for k,v in p:require(k not in r);r[k]=v
 return r
def config(p):
 fields(p,('motor','tipo','fps','tema','perfil','valores'));require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps']) is int and p['fps']==60 and p['tema']=='empilhamento-sintetico' and type(p['perfil']) is str and p['perfil'] in EXAMPLES)
 v=p['valores'];require(type(v)is list and len(v)==len(EXAMPLES[p['perfil']]) and all(type(n)is int and 1<=n<=5 for n in v) and 8<=sum(v)<=16)
 return dict(version=1,profile=p['perfil'],fps=60,duration=9,values=v)
def decode(raw,stem=None):
 require(type(raw)is bytes and 0<len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=lambda _:require(False));fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in ('validar','check','render'))
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));config(p)
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova' and all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(r['id']==stem)
 require(type(x['origem_sha256'])is str and x['origem_sha256']==digest(canonical(p)));return x
def signature(x):
 p=decode(canonical(x))['peca'];return (p['perfil'],tuple(p['valores']))
def originals(root):
 out={}
 for n,h in HASHES.items():
  p=Path(root)/REL/n;require(p.is_file() and not p.is_symlink());b=p.read_bytes();require(digest(b)==h);out[n]=b
 return out
def once(s,a,b):require(s.count(a)==1,'Original renderer anchor mismatch');return s.replace(a,b,1)
def compile_renderer(src):
 s=src.decode()
 s=once(s,"fs.mkdirSync(path.join(out,'frames'),{recursive:true});","const OP=process.env.NZ_OPERATION; if(!['check','render'].includes(OP))throw Error('operation');fs.mkdirSync(out);if(OP==='render')fs.mkdirSync(path.join(out,'frames'));")
 s=once(s," async function capture(", """ const physical=await page.evaluate(()=>{if(THREE.REVISION!=='169')throw Error('Three revision');const cases=[{version:1,profile:'prismas',fps:60,duration:9,values:[3,1,5]},{version:1,profile:'discos',fps:60,duration:9,values:[2,5,3,4]},NZ_REQUEST].map(q=>{const p=NZ_DATA.compile(q);return {config:q,...NZ_DATA.check(p,NZ_DATA.geometry(p))}});return {revision:THREE.REVISION,cases};});
 fs.writeFileSync(path.join(out,'physical.json'),JSON.stringify(physical,null,2));
 async function capture(""")
 s=once(s,"const c=document.getElementById('c'),s=window.nzState();let qa=null;","const c=document.getElementById('c'),s=window.nzState();const expected=NZ_DATA.at(NZ_DATA.compile(NZ_REQUEST),Math.max(0,Math.min(539,Math.round(t*60))));if(JSON.stringify(s)!==JSON.stringify(expected)||SHOWCASE.cues.length!==0)throw Error('actual rendered state or silent contract mismatch');let qa=null;")
 s=once(s,"row={f,same:a.hash===b.hash,stateEqual:JSON.stringify(a.state)===JSON.stringify(b.state),state:a.state,luma:a.qa}","row={f,same:a.hash===b.hash,stateEqual:JSON.stringify(a.state)===JSON.stringify(b.state),state:a.state,luma:a.qa,hash:a.hash}")
 s=once(s," if(errors.length)throw Error(errors.join('\\n'));"," for(const row of [...qa].reverse()){const q=await capture(row.f,.94,true);if(q.hash!==row.hash||JSON.stringify(q.state)!==JSON.stringify(row.state))throw Error('reverse exact seek '+row.f);row.reverseExact=true;}fs.writeFileSync(path.join(out,'qa.json'),JSON.stringify(qa,null,2));\n if(errors.length)throw Error(errors.join('\\n'));")
 s=once(s,"fs.writeFileSync(path.join(out,'still-'+String(f).padStart(3,'0')+'.jpg'),a.b);","if(OP==='render')fs.writeFileSync(path.join(out,'still-'+String(f).padStart(3,'0')+'.jpg'),a.b);")
 s=once(s,"fs.writeFileSync(path.join(out,'frames','f'+String(f).padStart(4,'0')+'.jpg'),a.b);","if(OP==='render')fs.writeFileSync(path.join(out,'frames','f'+String(f).padStart(4,'0')+'.jpg'),a.b,{flag:'wx'});")
 return s.encode()
def build(x,src):
 x=decode(canonical(x));cfg=config(x['peca'])
 brief={'title':'Amostra sintética','fps':60,'duration':9,'beats':[{'t':t,'d':3,'seconds':3,'line':'','words':[]} for t in (0,3,6)]}
 f={'request.json':canonical(x),'config.json':canonical(cfg),'brief.json':canonical(brief),'candidate.js':src['candidate.js'],'r3-helpers.js':src['r3-helpers.js'],'scene-adapter.js':src['scene-adapter.js'],'render.mjs':compile_renderer(src['render.mjs'])}
 r={**x['pedido'],'envelope_schema':2,'operacao':x['operacao'],'estado':READY if x['operacao']!='validar' else 'validated','sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],'source_proof_commit':PROOF,'source_pin':PIN,'original_renderer_sha256':HASHES['render.mjs'],'sha256_fonte_adaptada':digest(f['candidate.js']+f['r3-helpers.js']+f['scene-adapter.js']),'sha256_brief_canonica':digest(f['brief.json']),'config_sha256':digest(f['config.json']),'stage_hashes':{k:digest(v) for k,v in f.items()},'config':cfg,'layout':[720,1280],'fps':60,'frames':540,'planos':[dict(id='medicao',start_frame=0,frames=540,texto='',destaque=None)],'render_interval':{'start_frame':0,'frames':540,'shot_id':None} if x['operacao']=='render' else None,'originalidade':'ASSINATURA_GEOMETRIA_NUMERICA_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','qa_tecnico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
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
 require(q['config']==cfg and q['frames']==q['reverseEqual']==540 and q['finalCount']==sum(cfg['values']))
 for k in ('minGap','minScreenGap','maxGroundError','minDepth','maxCamStep','maxStep','minMotion','maxDropStep','minDropTravel','visibleSamples'):require(type(q[k]) in (int,float) and math.isfinite(q[k]))
 require(q['minGap']>=.10 and q['minScreenGap']>=1 and 0<=q['maxGroundError']<=1e-5 and q['minDepth']>0 and 0<q['maxCamStep']<.2 and q['maxStep']>0 and q['minMotion']>.1 and 0<q['maxDropStep']<=.12 and q['minDropTravel']>=.80 and q['visibleSamples']>0)
def native_evidence(r):
 require(r['motor']==MOTOR and r['kit_lock']=='PASS' and r['kit_checkout'] is True)
 a,b=r['check_nativo_estados'],r['check_nativo_browser'];require(a['samples']==540 and a['revision']=='169' and len(a['cases'])==3 and a['selected']==a['cases'][2])
 for i,(p,v) in enumerate(EXAMPLES.items()):physical_gate(a['cases'][i],dict(version=1,profile=p,fps=60,duration=9,values=v))
 physical_gate(a['selected'],r['config'])
 require(b['samples']==b['unique']==540 and b['native_seek_exact']==10 and b['actual_state_checks']==540 and b['revision']=='169' and type(b['source_frame_list_sha256'])is str and HEX.fullmatch(b['source_frame_list_sha256']))
 require(len(b['luma'])==10 and {q['f'] for q in b['luma']}==set(KEYS))
 for q in b['luma']:require(40<=q['mean']<=255 and q['max']-q['min']>=60 and .4<=q['bright']<=1)
 for k in ('config_sha256','origem_sha256_declarado','sha256_fonte_adaptada','sha256_brief_canonica','index_sha256','runtime_script_sha256','runtime_renderer_sha256'):
  require(type(r[k])is str and HEX.fullmatch(r[k]) and a[k]==b[k]==r[k])
 require(r['original_renderer_sha256']==HASHES['render.mjs'] and r['origem_sha256_declarado']==r['sha256_peca_canonica'])
def runner_prepare(kit,st,receipt):
 from nz_liquid_motion_fixture import gateway_metadata
 r=json.loads(receipt.read_bytes());x=verify_stage(st,r);gateway_metadata(x,r,receipt)
 require(subprocess.check_output(['git','-C',str(kit),'rev-parse','HEAD'],text=True).strip()==PIN)
 require({str(p.relative_to(kit)) for p in kit.rglob('*') if p.is_file() and '.git' not in p.relative_to(kit).parts}=={'LICENSE','kit/story-kit.js'})
 require(digest((kit/'LICENSE').read_bytes())==HASHES['LICENSE'] and digest((kit/'kit/story-kit.js').read_bytes())==KIT)
 prefix=b"import * as THREE from './vendor/three.module.js'; globalThis.THREE=THREE;\n"+b'globalThis.NZ_REQUEST='+ canonical(r['config']).rstrip()+b';\nglobalThis.STORY='+ (st/'brief.json').read_bytes().rstrip()+b';\n'
 module=prefix+b'\n'.join((p.read_bytes() for p in (kit/'kit/story-kit.js',st/'r3-helpers.js',st/'candidate.js',st/'scene-adapter.js')))
 idx=b'<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style></head><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>'
 (st/'render-scene.mjs').write_bytes(module);(st/'index.html').write_bytes(idx)
 r.update(index_sha256=digest(idx),runtime_script_sha256=digest(module),runtime_renderer_sha256=digest((st/'render.mjs').read_bytes()));receipt.write_bytes(canonical(r))
def runner_finish(st,receipt):
 r=json.loads(receipt.read_bytes());out=st/'out'
 for p,k in [('index.html','index_sha256'),('render-scene.mjs','runtime_script_sha256'),('render.mjs','runtime_renderer_sha256')]:require(digest((st/p).read_bytes())==r[k])
 physical=json.loads((out/'physical.json').read_bytes());frames=json.loads((out/'frames.json').read_bytes());qa=json.loads((out/'qa.json').read_bytes())
 require(frames['native']==frames['unique']==540 and frames['adjacentDuplicates']==0 and frames['fps']==60 and frames['duration']==9 and len(frames['hashes'])==len(set(frames['hashes']))==540 and all(HEX.fullmatch(h) for h in frames['hashes']))
 require(len(qa)==10 and {x['f'] for x in qa}==set(KEYS) and all(x['same'] is True and x['stateEqual'] is True and x['reverseExact'] is True and HEX.fullmatch(x['hash']) for x in qa))
 if r['operacao']=='render':
  files=sorted((out/'frames').iterdir());require([p.name for p in files]==[f'f{i:04d}.jpg' for i in range(540)] and all(p.is_file() and not p.is_symlink() for p in files));require([digest(p.read_bytes()) for p in files]==frames['hashes'])
 else:require(not (out/'frames').exists())
 binds={k:r[k] for k in ('config_sha256','origem_sha256_declarado','sha256_fonte_adaptada','sha256_brief_canonica','index_sha256','runtime_script_sha256','runtime_renderer_sha256')}
 r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,check_nativo_estados=dict(samples=540,revision=physical['revision'],cases=physical['cases'],selected=physical['cases'][2],**binds),check_nativo_browser=dict(samples=540,unique=540,native_seek_exact=10,actual_state_checks=540,revision=physical['revision'],source_frame_list_sha256=digest('\n'.join(frames['hashes']).encode()),luma=[dict(f=q['f'],**q['luma']) for q in qa],**binds))
 native_evidence(r);receipt.write_bytes(canonical(r))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('operation',choices=['prepare','finish']);p.add_argument('--kit',type=Path);p.add_argument('--stage',type=Path,required=True);p.add_argument('--receipt',type=Path,required=True);a=p.parse_args()
 (runner_prepare(a.kit,a.stage,a.receipt) if a.operation=='prepare' else runner_finish(a.stage,a.receipt))

