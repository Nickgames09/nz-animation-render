"""Closed neutral inspection vehicle route; original Reel R3 runtime and historical warmup."""
import argparse,hashlib,json,math,re,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];REL=Path('engines/reel/ps1-lowpoly-gateway')
MOTOR='reel-skills-ps1-lowpoly';STAGE='ps1-lowpoly-stage';READY='reel_ps1_lowpoly_ready';FRAMES=540
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079';PROOF='022b3ee84844f72ba550886a9822ad7e31c8fc6a';RUN=53026857509
THREE_SHA='170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa'
BLOBS={'styles/game-and-retro/ps1-lowpoly/story.js':'2ffca5ea93d5f3cfe307429ab3322b2ca8be1fa8','LICENSE':'bb58862b3ee49d80d51ec8b054cbd23a9f619087','template/index.html':'cbcd65caa883ccfa2a8215367b5db55f87a49d6b','kit/story-kit.js':'46bb1c28b030a2e64519baba570974a88b7042e7','kit/story-3d.js':'2c35d4b6061f38d81a1704509665f60f4633750f','kit/vendor/three.min.js':'0c2f4ba351000d47f413873d8bb9c1a2f18cb37a','kit/pixel-font.js':'10558fdeb0cfb47fcc0f10c37a98a02c169dea6a','scripts/render-video.mjs':'14b01c163a99912c4505077111ae2cd9b60a2195','scripts/lib/chrome.mjs':'e806c0ce46ae2369a84ec72d1ebbbcb3d60336d4','scripts/lib/encode.mjs':'d9cb586e9af74da5a0b3cd51d6fc2fb88bb9f141','scripts/lib/sfx.mjs':'e4ca736af02157f17ebdb0f2993eb15b9fa81c37'}
HASHES={'LICENSE': 'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79', 'calibration.js': '96b5e82ddfb4f2686e45cc681d1c93cb4df8ddd5946aeb23b2e3cc6ea890f849', 'preflight.mjs': '45cceee66f2256049da6280722ae76d05f64d17eab7da35f1ab678924a62c67a', 'psx-helpers.js': 'bd9aef743a7a4f4b0dadb7c32352f9a93af595118f52d9b249b1826add22e551', 'r3-helpers.js': 'bdcb6158321070ad4fa496ee83ab80b7facf3ab80096c637d19282fc8f622811', 'scene-adapter.js': '581dcb3d7357058d88a778f2d665d9552a43c46c229629ef2811b18447801b53', 'seek.js': 'd5e878a01026ba5474680b7d7553a0e4c68d09d24344d133750712a56fefb141', 'warmup.js': '6599956ba62a969403b868575b349a3c03f285657b31bd7e96f061d0c509710d'}
PRESETS=('bloco','cilindro');SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z');HEX=re.compile(r'[0-9a-f]{64}\Z')
def require(ok,msg='Contrato PS1 Lowpoly rejeitado'):
 if not ok:raise ValueError(msg)
def canonical(x):return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def digest(b):return hashlib.sha256(b).hexdigest()
def blob(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def fields(x,k):require(type(x)is dict and set(x)==set(k))
def unique(p):
 r={}
 for k,v in p:require(k not in r);r[k]=v
 return r
def cfg(preset):return dict(version=1,profile=preset,fps=60,duration=9)
def decode(raw,stem=None):
 require(type(raw)is bytes and 0<len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=lambda _:require(False));fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in ('validar','check','render'))
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));fields(p,('motor','tipo','fps','tema','preset'))
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova' and all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(r['id']==stem)
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==60 and p['tema']=='calibracao-roletes' and type(p['preset'])is str and p['preset'] in PRESETS)
 require(type(x['origem_sha256'])is str and x['origem_sha256']==digest(canonical(p)));return x
def signature(x):return decode(canonical(x))['peca']['preset']
def originals(root):
 d=Path(root)/REL;out={}
 for n,h in HASHES.items():
  p=d/n;require(p.is_file() and not p.is_symlink());b=p.read_bytes();require(digest(b)==h);out[n]=b
 require(blob(out['warmup.js'])=='37011d3e41ffa89d9f37820678931e6abfbc5ed9');return out
def once(s,a,b):require(s.count(a)==1,'Native renderer anchor mismatch');return s.replace(a,b,1)
def renderer(src):
 require(blob(src)==BLOBS['scripts/render-video.mjs'])
 s=src.decode()
 s=once(s,"import { mkdirSync, writeFileSync } from 'node:fs';","import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';\nimport {createHash} from 'node:crypto';")
 s=once(s,"  if (opt('--eval')) console.log(JSON.stringify(await tab.evaluate(opt('--eval'))));", """  if(has('--nz-check')||has('--nz-capture')){
    if(has('--nz-check')===has('--nz-capture')||fps!==60||duration!==9||fmt!=='jpeg'||!meta.canvas||meta.cues.length!==0)throw Error('closed capture mode');
    const op=has('--nz-capture')?'render':'check',dir=resolve('ps1-native-out'),h=b=>createHash('sha256').update(b).digest('hex');
    mkdirSync(dir);if(op==='render')mkdirSync(join(dir,'frames'));
    const revision=await tab.evaluate('THREE.REVISION');if(revision!=='160'||await tab.evaluate('JSON.stringify(RS.def.res)')!=='[360,640]')throw Error('Three revision/raster');
    const seek=await tab.evaluate(readFileSync('engines/reel/ps1-lowpoly-gateway/seek.js','utf8'));
    const hashes=[],poses=[];for(let i=0;i<540;i++){const b=await frame(i/fps);if(!Buffer.isBuffer(b)||b.length<=1000)throw Error('JPEG source');
      const state=await tab.evaluate(`(()=>{const q=NZ_PS.state(),expected=NZ_PS_LIB.state(NZ_PS_LIB.compile(NZ_REQUEST),${i});if(JSON.stringify(q)!==JSON.stringify(expected))throw Error('actual state mismatch');return JSON.stringify(q)})()`);hashes.push(h(b));poses.push(state);
      if(op==='render')writeFileSync(join(dir,'frames','f'+String(i).padStart(4,'0')+'.jpg'),b,{flag:'wx'});
    }if(new Set(hashes).size!==540||new Set(poses).size!==540)throw Error('source duplicates');
    writeFileSync(join(dir,'native.json'),JSON.stringify({op,revision,seek,hashes,unique:540,actual_state_checks:540,state_sha256:h(poses.join('\\n'))},null,2));
  } else if (opt('--eval')) console.log(JSON.stringify(await tab.evaluate(opt('--eval'))));""")
 return s.encode()
def build(x,src):
 x=decode(canonical(x));q=cfg(x['peca']['preset'])
 brief={'title':'Amostra geométrica','size':[720,1280],'duration':9,'fps':60,'beats':[{'id':f'fase-{i+1}','line':'','seconds':3,'words':[]} for i in range(3)]}
 require(src['scene-adapter.js'].count(b'// PSX_HELPERS_INSERT')==1);st=src['calibration.js']+b'\n'+src['scene-adapter.js'].replace(b'// PSX_HELPERS_INSERT',src['psx-helpers.js'],1)
 f={'request.json':canonical(x),'config.json':canonical(q),'brief.json':canonical(brief),'story.js':st,'warmup.js':src['warmup.js'],'seek.js':src['seek.js']}
 r={**x['pedido'],'envelope_schema':2,'operacao':x['operacao'],'estado':READY if x['operacao']!='validar' else 'validated','sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],'source_proof_commit':PROOF,'source_pin':PIN,'source_renderer_blob':BLOBS['scripts/render-video.mjs'],'sha256_fonte_adaptada':digest(st),'sha256_brief_canonica':digest(f['brief.json']),'config_sha256':digest(f['config.json']),'stage_hashes':{k:digest(v) for k,v in f.items()},'warmup_sha256':HASHES['warmup.js'],'seek_sha256':HASHES['seek.js'],'preset':q['profile'],'config':q,'layout':[720,1280],'fps':60,'frames':540,'planos':[dict(id='medicao',start_frame=0,frames=540,texto='',destaque=None)],'render_interval':{'start_frame':0,'frames':540,'shot_id':None} if x['operacao']=='render' else None,'originalidade':'ASSINATURA_CALIBRACAO_ROLETES_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','qa_tecnico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,f
def stage(x,root,out):
 r,f=build(x,originals(root))
 if x['operacao']!='validar':
  d=out.parent/STAGE;d.mkdir(exist_ok=False)
  for n,b in f.items():(d/n).write_bytes(b)
 return r
def verify_stage(d,r):
 require(d.is_dir() and not d.is_symlink());f={}
 for p in d.iterdir():require(p.is_file() and not p.is_symlink());f[p.name]=p.read_bytes()
 x=decode(f['request.json']);a,b=build(x,originals(ROOT));require(f==b and all(k in r and canonical(r[k])==canonical(v) for k,v in a.items()))
 require(set(r)-set(a) in (set(),{'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'}));return x
def physical_gate(p):
 require(p['frames']==p['reverse']==540 and p['occluded']==0)
 for k in ('maxContact','maxCargo','maxRoll','maxTread','minClear','minCOM','minSpeed','travel','bridge','minWidth','minSweep','minCrop'):require(type(p[k]) in (int,float) and math.isfinite(p[k]))
 require(0<=p['maxContact']<=1e-8 and 0<=p['maxCargo']<=1e-8 and 0<=p['maxRoll']<=1e-8 and 0<=p['maxTread']<=.0007 and p['minClear']>=.75 and p['minCOM']>=.66 and p['minSpeed']>=1.6 and p['travel']>=20 and p['bridge']>=150 and p['minWidth']>=450 and p['minSweep']>=4 and p['minCrop']>=0)
def native_evidence(r):
 require(r['motor']==MOTOR and r['kit_lock']=='PASS' and r['kit_checkout'] is True and r['source_renderer_blob']==BLOBS['scripts/render-video.mjs'])
 a,b=r['check_nativo_estados'],r['check_nativo_browser'];require(a['samples']==540 and a['revision']=='160' and len(a['cases'])==2 and {p['profile'] for p in a['cases']}==set(PRESETS))
 for p in a['cases']:require(p['source_only'] is True and p['three_revision']=='160' and p['three_sha256']==THREE_SHA);physical_gate(p)
 require(b['revision']=='160' and b['poses']==540 and b['fps']==60 and b['unique_seeks']==8 and b['deterministic'] is True and b['exact_rounds']==2 and b['warmup_frames']==16 and b['unique']==540 and b['actual_state_checks']==540 and b['source_raster']==[360,640])
 physical_gate(b['physical']);require(b['physical']['profile']==r['preset'] and r['config']==cfg(r['preset']))
 for k in ('source_frame_list_sha256','state_sha256'):require(type(b[k])is str and HEX.fullmatch(b[k]))
 for k in ('config_sha256','origem_sha256_declarado','sha256_fonte_adaptada','sha256_brief_canonica','index_sha256','runtime_brief_sha256','runtime_renderer_sha256','warmup_sha256','seek_sha256'):
  require(type(r[k])is str and HEX.fullmatch(r[k]) and a[k]==b[k]==r[k])
 require(r['warmup_sha256']==HASHES['warmup.js'] and r['seek_sha256']==HASHES['seek.js'] and r['origem_sha256_declarado']==r['sha256_peca_canonica'])
def runner_prepare(kit,st,receipt):
 from nz_liquid_motion_fixture import gateway_metadata
 r=json.loads(receipt.read_bytes());x=verify_stage(st,r);gateway_metadata(x,r,receipt)
 require(subprocess.check_output(['git','-C',str(kit),'rev-parse','HEAD'],text=True).strip()==PIN)
 require({str(p.relative_to(kit)) for p in kit.rglob('*') if p.is_file() and '.git' not in p.relative_to(kit).parts}==set(BLOBS))
 for n,h in BLOBS.items():require(blob((kit/n).read_bytes())==h)
 require(digest((kit/'kit/vendor/three.min.js').read_bytes())==THREE_SHA)
 native=(kit/'styles/game-and-retro/ps1-lowpoly/story.js').read_text()
 parts=[]
 for a,b in (('  const tones = ','  const hazard = '),('  const mats = ','  const mat = ')):
  require(native.count(a)==native.count(b)==1);parts.append(native[native.index(a):native.index(b)])
 require(('\n'.join(parts)+'\n').encode()==originals(ROOT)['psx-helpers.js'],'exact native shader extraction')
 dest=kit/'nz';dest.mkdir();idx=once((kit/'template/index.html').read_text(),'<script src="../kit/story-kit.js"></script>','<script src="warmup.js"></script>\n<script src="../kit/story-kit.js"></script>').encode()
 brief=b'globalThis.STORY='+ (st/'brief.json').read_bytes().rstrip()+b';\nglobalThis.NZ_REQUEST='+ (st/'config.json').read_bytes().rstrip()+b';\n'
 for n,b in [('index.html',idx),('brief.js',brief),('story.js',(st/'story.js').read_bytes()),('warmup.js',(st/'warmup.js').read_bytes())]:(dest/n).write_bytes(b)
 rendered=renderer((kit/'scripts/render-video.mjs').read_bytes());(kit/'scripts/nz-ps1-native.mjs').write_bytes(rendered)
 r.update(index_sha256=digest(idx),runtime_brief_sha256=digest(brief),runtime_renderer_sha256=digest(rendered));receipt.write_bytes(canonical(r))
def runner_finish(kit,st,receipt):
 r=json.loads(receipt.read_bytes());dest=kit/'nz';o=Path('ps1-native-out')
 for p,k in [(dest/'index.html','index_sha256'),(dest/'brief.js','runtime_brief_sha256'),(dest/'story.js','sha256_fonte_adaptada'),(dest/'warmup.js','warmup_sha256'),(kit/'scripts/nz-ps1-native.mjs','runtime_renderer_sha256')]:require(digest(p.read_bytes())==r[k])
 require(digest((ROOT/REL/'seek.js').read_bytes())==r['seek_sha256'])
 n=json.loads((o/'native.json').read_bytes());cases=json.loads((o/'preflight.json').read_bytes());require(n['op']==r['operacao'] and len(n['hashes'])==len(set(n['hashes']))==540 and all(HEX.fullmatch(h) for h in n['hashes']))
 if r['operacao']=='render':
  f=sorted((o/'frames').iterdir());require([p.name for p in f]==[f'f{i:04d}.jpg' for i in range(540)] and all(p.is_file() and not p.is_symlink() for p in f));require([digest(p.read_bytes()) for p in f]==n['hashes'])
 else:require(not (o/'frames').exists())
 binds={k:r[k] for k in ('config_sha256','origem_sha256_declarado','sha256_fonte_adaptada','sha256_brief_canonica','index_sha256','runtime_brief_sha256','runtime_renderer_sha256','warmup_sha256','seek_sha256')}
 r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,check_nativo_estados=dict(samples=540,revision='160',cases=cases,**binds),check_nativo_browser=dict(**n['seek'],revision=n['revision'],unique=n['unique'],actual_state_checks=n['actual_state_checks'],state_sha256=n['state_sha256'],source_frame_list_sha256=digest('\n'.join(n['hashes']).encode()),**binds))
 native_evidence(r);receipt.write_bytes(canonical(r))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('operation',choices=['prepare','finish']);p.add_argument('--kit',type=Path,required=True);p.add_argument('--stage',type=Path,required=True);p.add_argument('--receipt',type=Path,required=True);a=p.parse_args()
 (runner_prepare if a.operation=='prepare' else runner_finish)(a.kit,a.stage,a.receipt)

