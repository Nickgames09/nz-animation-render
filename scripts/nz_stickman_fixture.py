"""Neutral numerical Stickman tests, native pinned rig and geometry, no old brief."""
import argparse,hashlib,json,re,subprocess,tempfile,os,shutil,sys,math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];REL=Path('engines/reel/stickman-gateway')
MOTOR='reel-skills-stickman';STAGE='stickman-stage';READY='stickman_ready';FRAMES=540;FPS=60
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079';PROOF='3a24adf23f0efacd8bb182cca2122973ca95fbb2';RUN=53028956828
STYLE='styles/flat-and-sticker/stickman/'
HASHES={'scene.js':'b5f6f009ae70115a7988f5de4f5e3dd132b09b07a53eb4fc3bb2fe8d5be430c6','timeline.cjs':'e53d26d7d010c0c51a595ed4b40990518f1e18b8bc643bc13726058a74443eb3','test_timeline.cjs':'968a87c4011dda9ad773dc401043526c9f675ca5bceb2a2672eb56b6e852b848','seek.js':'707269f75602449b6b5bdaa4cb0ce14674190998d44962bd1e2d6e73a27bffe3','warmup.js':'38586fbce8166bfc908df53c5ddb1f93806b6eba83a3584352b0dc327a607ef7','native-helpers.js':'e906ae9518c156a9bb85a3a08ba3aec509f2df6a3716c06993d73519e8c00cbc'}
UPSTREAM_SHA='0b68e3c6a0ad52a7cdf45aca3b33482130f9e6557683d829a34586fb5e42c126'
PRESETS={'passos-curtos':(-1.20,.18,-.99,1.30,8,4,48,4.20,.04),'passos-alternados':(-1.36,.12,-.88,1.23,6,6,42,4.28,.043)}
SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z');HEX=re.compile(r'[0-9a-f]{64}\Z')
def require(ok,msg='Contrato Stickman rejeitado'):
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
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==60 and p['tema']=='ensaio-cinematico' and type(p['preset'])is str and p['preset'] in PRESETS)
 require(type(x['origem_sha256'])is str and x['origem_sha256']==digest(canonical(p)))
 return x
def signature(x):return PRESETS[decode(canonical(x))['peca']['preset']]
def originals(root):
 d=Path(root)/REL;out={}
 for n,h in HASHES.items():
  p=d/n;require(p.is_file() and not p.is_symlink());b=p.read_bytes();require(digest(b)==h);out[n]=b
 return out
def once(s,a,b):require(s.count(a)==1,'Source anchor mismatch');return s.replace(a,b,1)
def compile_timeline(raw,p):
 require(digest(raw)==HASHES['timeline.cjs'] and p in PRESETS)
 a,b,c,d,w,r,n,at,dt=PRESETS[p]
 s=raw.decode()
 for old,new in [('potX:1.27',f'potX:{d}'),('START=-1.25,STOP=.16,END=-.94',f'START={a},STOP={b},END={c}'),('j,0,W1,6,initial,1',f'j,0,W1,{w},initial,1'),('FINAL-W2,4,p.x,-1',f'FINAL-W2,{r},p.x,-1'),('length:44',f'length:{n}'),('4.25+i*.041',f'{at}+i*{dt}')]:s=once(s,old,new)
 if p=='passos-curtos':
  # Carry the initial lift into the actual forward weight transfer, rather
  # than holding both upper body and tool still between lift and pour.
  # Preserve the 6.20s lean endpoint, stance, IK lengths and event cadence.
  s=once(s,'ease((t-4.50)/1.70)','ease((t-4.05)/2.15)')
  # The carrying lift and second-hand grip blend MUST share this timing.
  # 0.90s lift ends at 4.50s; uninterrupted lean is already in progress.
  require(s.count('ease((t-3.6)/.62)')==2,'Native lift/grip timing anchors')
  s=s.replace('ease((t-3.6)/.62)','ease((t-3.6)/.90)')
 return s.encode()
def extract_helpers(raw):
 require(digest(raw)==UPSTREAM_SHA)
 lines=raw.decode().splitlines();out=[]
 for key in ('  const board = ','  const stroke = ','  const flat = ','  const hill = '):
  a=[s for s in lines if s.startswith(key)];require(len(a)==1 and a[0].endswith(';'));out+=a
 b='\n'.join(out).encode();require(digest(b)==HASHES['native-helpers.js']);return b
def plan(x):
 p=x['peca']['preset'];beats=[];shots=[];f=0
 # Neutral technical labels, no story, no speech, no old plans.
 labels=('Cadência A','Contato A','Cadência B') if p=='passos-curtos' else ('Cadência B','Contato B','Cadência A')
 for id,n,line in zip(('fase-a','fase-b','fase-c'),(216,204,120),labels):
  d=n/60;beats.append(dict(id=id,line=line,seconds=d,words=[dict(word=w,key=j==0,start=f/60+.42*d*j/2,end=f/60+.42*d*(j+1)/2) for j,w in enumerate(line.split())]));shots.append(dict(id=id,start_frame=f,frames=n,texto=line,destaque=0));f+=n
 return dict(id='stickman-ensaio-tecnico',title='Ensaio cinemático',size=[720,1280],duration=9,fps=60,beats=beats),shots
def build(x,s):
 x=decode(canonical(x));p=x['peca'];brief,shots=plan(x);tl=compile_timeline(s['timeline.cjs'],p['preset'])
 body=once(s['scene.js'].decode(),'// NATIVE_STICK_HELPERS',s['native-helpers.js'].decode())
 story=('RS.cues=()=>[];\nconst NZStick=(()=>{\n'+once(tl.decode(),'module.exports={state,POINTS,events,solve};','return {state,POINTS,events,solve};')+'\n})();\n(()=>{\n'+body+'\n})();\n').encode()
 require(story.count(b'RS.define(')==1 and b'rocket' not in story.lower() and b'R3.make(' not in story)
 f={'request.json':canonical(x),'config.json':canonical({'preset':p['preset']}),'brief.json':canonical(brief),'story.js':story,'timeline.cjs':tl,'warmup.js':s['warmup.js']}
 r={**x['pedido'],'envelope_schema':2,'operacao':x['operacao'],'estado':READY if x['operacao']!='validar' else 'validated','sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],'source_proof_commit':PROOF,'sha256_fonte_historica':HASHES['scene.js'],'timeline_sha256':digest(tl),'warmup_sha256':HASHES['warmup.js'],'helpers_sha256':HASHES['native-helpers.js'],'sha256_fonte_adaptada':digest(story),'sha256_brief_canonica':digest(f['brief.json']),'config_sha256':digest(f['config.json']),'sha256_envelope_canonico':digest(f['request.json']),'preset':p['preset'],'stage_hashes':{k:digest(v) for k,v in f.items()},'source_pin':PIN,'layout':[720,1280],'fps':60,'frames':540,'planos':shots,'render_interval':{'start_frame':0,'frames':540,'shot_id':None} if x['operacao']=='render' else None,'originalidade':'ASSINATURA_CINEMATICA_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','qa_tecnico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,f
def stage(x,root,out):
 r,f=build(x,originals(root))
 if x['operacao']!='validar':
  d=out.parent/STAGE;d.mkdir(exist_ok=False)
  for n,b in f.items():(d/n).write_bytes(b)
 return r
def verify_stage(d,r,root):
 require(d.is_dir() and not d.is_symlink())
 f={}
 for p in d.iterdir():require(p.is_file() and not p.is_symlink());f[p.name]=p.read_bytes()
 x=decode(f['request.json']);expected,ff=build(x,originals(root))
 require(f==ff and all(k in r and canonical(r[k])==canonical(v) for k,v in expected.items()))
 require(set(r)-set(expected) in (set(),{'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'}))
 return x
def physical(tl,root):
 s=originals(root)
 with tempfile.TemporaryDirectory() as t:
  p=Path(t);(p/'timeline.cjs').write_bytes(tl)
  # Run the unmodified exact historical physical gate for every preset.
  (p/'test_timeline.cjs').write_bytes(s['test_timeline.cjs'])
  subprocess.check_output(['node',str(p/'test_timeline.cjs')],timeout=30)
  q=json.loads(subprocess.check_output(['node',str(Path(root)/REL/'check.cjs'),str(p/'timeline.cjs')],text=True,timeout=30))
  require(q['states']==q['reverse']==q['unique']==540)
  return q
def native_evidence(r):
 require(r.get('motor')==MOTOR and r.get('kit_lock')=='PASS' and r.get('kit_checkout') is True)
 q,b=r['check_nativo_estados'],r['check_nativo_browser'];require(q['samples']==540 and q['boundary_cases']==2 and len(q['cases'])==2 and q['historical']['events']==44)
 require({c['preset'] for c in q['cases']}==set(PRESETS) and len({c['state_sha256'] for c in q['cases']})==2)
 for c in q['cases']:
  require(c['states']==c['reverse']==c['unique']==540 and c['events']==PRESETS[c['preset']][6] and c['swing_starts']==list(PRESETS[c['preset']][4:6]) and HEX.fullmatch(c['state_sha256']))
 selected=next(c for c in q['cases'] if c['preset']==r['preset']);require(q['selected']==selected and b['state_sha256']==selected['state_sha256'])
 p=b['physical']
 for k in ('max_foot_drift','min_idle_knee','min_support_knee','min_swing_knee','max_com_to_support','max_hip_step','max_hand_gap','max_water_hit_error','camera_matrix_error','max_second_hand_gap','window_shoulder_travel','window_tilt_delta'):
  require(type(p[k]) in (int,float) and math.isfinite(p[k]) and p[k]>=0)
 for k in ('poses','fps','unique_seeks','exact_rounds','warmup_frames','planted_pairs','drop_pose_count','impact_pose_count','dual_grip_frames','window_min_drops'):
  require(type(p[k]) is int and p[k]>=0)
 require(p['poses']==540 and p['fps']==60 and p['unique_seeks']==8 and p['exact_rounds']==2 and p['warmup_frames']==16 and p['deterministic'] is True)
 require(p['max_foot_drift']<=1e-8 and p['planted_pairs']>=735 and p['min_idle_knee']>=145 and p['min_support_knee']>=125 and p['min_swing_knee']>=95 and p['max_com_to_support']<.40 and p['max_hip_step']<.025 and p['max_hand_gap']<=1e-8 and p['drop_pose_count']>=180 and p['impact_pose_count']>=50 and p['max_water_hit_error']<.22 and p['camera_matrix_error']==0 and p['dual_grip_frames']>=95 and p['max_second_hand_gap']<=1e-8 and p['window_min_drops']>=7 and p['window_shoulder_travel']>.13 and p['window_tilt_delta']>.20)
 x0,y0,x1,y1=p['screen_bounds'];require(25<=x0<=x1<=695 and 240<=y0<=y1<=960)
 require(b['samples']==b['unique']==540 and b['native_seek_exact']==8 and b['lag_samples']==510 and type(b['lag_min']) in (int,float) and math.isfinite(b['lag_min']) and .05<b['lag_min']<=255 and HEX.fullmatch(b['source_frame_list_sha256']))
 for k,k2 in [('config_sha256','config_sha256'),('origin_sha256','origem_sha256_declarado'),('source_sha256','sha256_fonte_adaptada'),('timeline_sha256','timeline_sha256'),('brief_sha256','sha256_brief_canonica'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256'),('warmup_sha256','warmup_sha256')]:
  require(HEX.fullmatch(r[k2]) and q[k]==b[k]==r[k2])
 require(r['origem_sha256_declarado']==r['sha256_peca_canonica'] and r['helpers_sha256']==HASHES['native-helpers.js'])
def runner_check(kit,stage_path,receipt):
 from nz_bar_race_fixture import LOCK as BAR_LOCK,verify_pinned_kit,materialize_kit
 from nz_liquid_motion_fixture import gateway_metadata
 lock={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
 lock.update({'kit/story-3d.js':'e70049d840bf8e20c7ea8ad068512bc236e48546922b48de5d45665eed255577','kit/vendor/three.min.js':'170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa',STYLE+'story.js':UPSTREAM_SHA,STYLE+'SKILL.md':'c4f3f021b259acbbfa13631b5a01e68b28502d0e08b069dc9ec6250ffaa4f62e'})
 r=json.loads(receipt.read_bytes());x=verify_stage(stage_path,r,ROOT);require(x['operacao'] in ('check','render'));gateway_metadata(x,r,receipt)
 native=verify_pinned_kit(kit,None,lock,PIN,STYLE+'story.js').encode();require(extract_helpers(native)==originals(ROOT)['native-helpers.js'])
 s=originals(ROOT);cases=[dict(preset=p,**physical(compile_timeline(s['timeline.cjs'],p),ROOT)) for p in PRESETS];old=physical(s['timeline.cjs'],ROOT)
 materialize_kit(kit,(stage_path/'story.js').read_bytes(),(stage_path/'brief.json').read_bytes());idx=kit/'nz/index.html';a=b'<script src="../kit/story-kit.js"></script>';html=idx.read_bytes();require(html.count(a)==1 and b'warmup.js' not in html)
 idx.write_bytes(html.replace(a,b'<script src="warmup.js"></script>\n'+a));(kit/'nz/warmup.js').write_bytes(s['warmup.js'])
 r['index_sha256']=digest(idx.read_bytes());r['runtime_brief_sha256']=digest((kit/'nz/brief.js').read_bytes())
 bind={'config_sha256':r['config_sha256'],'origin_sha256':r['origem_sha256_declarado'],'source_sha256':r['sha256_fonte_adaptada'],'timeline_sha256':r['timeline_sha256'],'brief_sha256':r['sha256_brief_canonica'],'index_sha256':r['index_sha256'],'runtime_brief_sha256':r['runtime_brief_sha256'],'warmup_sha256':r['warmup_sha256']}
 r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,check_nativo_estados=dict(samples=540,boundary_cases=2,cases=cases,selected=next(c for c in cases if c['preset']==r['preset']),historical=old,**bind))
 receipt.write_bytes(canonical(r))
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--kit',required=True,type=Path);ap.add_argument('--stage',required=True,type=Path);ap.add_argument('--receipt',required=True,type=Path);a=ap.parse_args();runner_check(a.kit,a.stage,a.receipt)
