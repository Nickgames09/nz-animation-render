"""Data-only native synthwave VHS optical target candidate from the pinned Reel kit."""
from pathlib import Path
import json,subprocess,tempfile,argparse,sys,zipfile,re,os
from nz_bar_race_fixture import ROOT,PIN,LOCK as BAR_LOCK,SLUG,SHA,OPS,require,fields,unique,const,canonical,digest,verify_pinned_kit,materialize_kit
MOTOR='reel-skills-synthwave-vhs';FRAMES=540;READY='synthwave_vhs_ready';REL=Path('engines/reel/synthwave-vhs-gateway');STYLE='styles/game-and-retro/synthwave-vhs/'
UPSTREAM_SHA='af3004af2e69591128ac77713ad019209640f386daf725a423f97ee12f6f4a1f'
HISTORICAL_COMMIT='1515c5b21678dc7c278768f848959266042a088f'
HISTORICAL_RUN=53018538374
HISTORICAL_ARTIFACT=18352106602
UPSTREAM_BLOB='e089b198d7af0cb72aa72665c3706d2d58744eb8'
HELPERS_SHA='cb8d5110a29f53b878cdd5d03663e7072bfebe970d5dcd60a3467cfa0a53c070'
LOCK={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
LOCK.update({STYLE+'story.js':UPSTREAM_SHA,STYLE+'SKILL.md':'aba97546254328adfb621db51ad14c0d6b510915ba978b715f9291abf1e07324'})
PRESETS=('direita','esquerda')
SRC_HASHES={'helpers.js': 'cb8d5110a29f53b878cdd5d03663e7072bfebe970d5dcd60a3467cfa0a53c070', 'scene.js': '0033ede68c0481dd7743351ea01ff0a5350d2c3d03f22cda6b5a37f094bdfa9e', 'check.cjs': '707263fe01e73e0a4cae90faa5a297c938176fe8145c59d6ac94ade4e65d2445', 'LICENSE-MIT.txt': 'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79', 'timeline.cjs': 'fbb7c4857b48d883867e45dc1369a5ae7a342a3372f20104b54d1d784f091f90'}
def decode(raw,stem=None):
 require(type(raw) is bytes and 1<=len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=const);fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema']) is int and x['schema']==2 and x['destino']=='github-public-review' and type(x['operacao']) is str and x['operacao'] in OPS)
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));fields(p,('motor','tipo','fps','parametros'))
 require(type(r['schema']) is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k]) is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps']) is int and p['fps']==60)
 q=p['parametros'];fields(q,('perfil',));require(type(q['perfil']) is str and q['perfil'] in PRESETS)
 require(type(x['origem_sha256']) is str and SHA.fullmatch(x['origem_sha256']) and x['origem_sha256']==digest(canonical(p)))
 return x
def signature(x):return decode(canonical(x))['peca']['parametros']['perfil']
def plan(x):
 p=decode(canonical(x))['peca']['parametros'];beats=[];shots=[];pos=0
 for id,n in zip(('inicio','amostras','fim'),(180,180,180)):
  beats.append(dict(id=id,line='',seconds=n/60,words=[]))
  shots.append(dict(id=id,start_frame=pos,frames=n,texto='',destaque=None));pos+=n
 return dict(id='nz-vhs',title='Biblioteca NZ · calibração óptica',size=[720,1280],fps=60,beats=beats,vhs=p),shots
def extract_helpers(src):
 require(type(src) is bytes and digest(src)==UPSTREAM_SHA);lines=src.decode().splitlines()
 raw='\n'.join(next(l for l in lines if l.startswith(p)) for p in ('  const glow =','  const grid ='))+'\n'
 i=next(i for i,l in enumerate(lines) if l.strip()=='finish: (g, k) => {')
 raw+='const finish=(g,k)=>{\n'+lines[i+1]+'\n'+lines[i+2].replace('* 34 *','* 20 *')+'\n'+lines[i+3].split(' for (const [s, x, y]')[0].replace('0.22, 4','0.18, 4')+' g.restore();\n};'
 out=raw.encode();require(digest(out)==HELPERS_SHA);return out
def originals(root):
 d={}
 for n,h in SRC_HASHES.items():
  p=root/REL/n;require(p.is_file() and not p.is_symlink());b=p.read_bytes();require(digest(b)==h);d[n]=b
 return d
def compile_source(src):
 require(set(src)==set(SRC_HASHES) and all(digest(src[k])==v for k,v in SRC_HASHES.items()))
 t=src['timeline.cjs'];sc=src['scene.js'];h=src['helpers.js']
 require(t.count(b'module.exports={state,corners,N,FPS,profiles};')==1 and sc.count(b'// PINNED_VHS_HELPERS')==1)
 code=b'RS.cues=()=>[];\nconst NZVHS=(()=>{\n'+t.replace(b'module.exports={state,corners,N,FPS,profiles};',b'return {state,corners,N,FPS,profiles};')+b'\n})();\n(()=>{\n'+sc.replace(b'// PINNED_VHS_HELPERS',h)+b'\n})();\n'
 require(code.count(b'RS.define(')==1 and all(v not in code.lower() for v in (b'rocket',b'vila neon',b'palm(',b'car(',b'music:',b'hero(')))
 return code
def build(x,src):
 x=decode(canonical(x));brief,shots=plan(x);p=x['peca'];op=x['operacao'];f={'request.json':canonical(x),'config.json':canonical(p['parametros']),'brief.json':canonical(brief),'story.js':compile_source(src),'timeline.cjs':src['timeline.cjs'],'helpers.js':src['helpers.js']}
 r={**x['pedido'],'envelope_schema':2,'operacao':op,'estado':'validated' if op=='validar' else READY,'sha256_peca_canonica':digest(canonical(p)),'origem_sha256_declarado':x['origem_sha256'],'sha256_fonte_historica':UPSTREAM_SHA,'helpers_sha256':HELPERS_SHA,'sha256_fonte_adaptada':digest(f['story.js']),'sha256_brief_canonica':digest(f['brief.json']),'timeline_sha256':digest(f['timeline.cjs']),'historical_commit':HISTORICAL_COMMIT,'historical_run':HISTORICAL_RUN,'historical_artifact':HISTORICAL_ARTIFACT,'upstream_git_blob':UPSTREAM_BLOB,'config_sha256':digest(f['config.json']),'sha256_envelope_canonico':digest(f['request.json']),'parametros_normalizados':p['parametros'],'source_pin':PIN,'stage_hashes':{k:digest(v) for k,v in f.items()},'layout':[720,1280],'fps':60,'frames':FRAMES,'planos':shots,'render_interval':{'start_frame':0,'frames':FRAMES,'shot_id':None} if op=='render' else None,'originalidade':'ASSINATURA_VHS_CALIBRACAO_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,f
def stage(x,root,out):
 r,f=build(x,originals(root))
 if x['operacao']!='validar':
  d=out.parent/'synthwave-vhs-stage';d.mkdir(exist_ok=False)
  for n,b in f.items():(d/n).write_bytes(b)
 return r
def check_bundle(r,f,src):
 fields(f,('request.json','config.json','brief.json','story.js','timeline.cjs','helpers.js'));x=decode(f['request.json']);rr,ff=build(x,src)
 require(set(rr)<=set(r) and all(canonical(r[k])==canonical(v) for k,v in rr.items()) and f==ff)
 extras=set(r)-set(rr)
 if extras:
  require(extras=={'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'})
  require(type(r['git_commit']) is str and re.fullmatch(r'[0-9a-f]{40}',r['git_commit']))
  require(type(r['request_sha256']) is str and SHA.fullmatch(r['request_sha256']))
  require(all(type(r[k]) is int and r[k]>=0 for k in ('history_entries','invalid_history_entries')))
  require(type(r['edicao']) is dict and set(r['edicao'])=={'peca.json','montagem.json','parecer.json'} and all(type(v) is str and SHA.fullmatch(v) for v in r['edicao'].values()))
 return x
def check_boundaries(src):
 cases=[]
 with tempfile.TemporaryDirectory() as td:
  t=Path(td)/'timeline.cjs';t.write_bytes(src['timeline.cjs'])
  for v in PRESETS:
   out=subprocess.check_output(['node',str(ROOT/REL/'check.cjs'),str(t),v],text=True,timeout=60);q=json.loads(out)
   require(q['unique']==q['reverse']==540 and q['contacts']==1080 and q['maxGap']<1e-8 and q['minClear']>=20 and 0<q['maxStep']<1)
   cases.append({'perfil':v,**q})
 require(len(set(c['trajectory_sha256'] for c in cases))==2)
 return cases
def gateway_metadata(x,r,receipt):
 # Runner only: bind the current checked-out raw inbox file, history and exact edit kit.
 require(os.getenv('GITHUB_ACTIONS')=='true' and os.getenv('RUNNER_ENVIRONMENT')=='github-hosted' and os.getenv('RUNNER_OS')=='Linux' and os.getenv('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render')
 import nz_geo_gateway as gw
 from nz_geo_edicao import write_edit_kit
 require(r['git_commit']==os.getenv('GITHUB_SHA')==subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip())
 def raw(p):
  require(p.is_file() and not p.is_symlink() and p.resolve()==p.absolute())
  return p.read_bytes()
 inbox=ROOT/'geo/gateway/inbox';p=inbox/(x['pedido']['id']+'.json')
 require(digest(raw(p))==r['request_sha256'])
 rows=[]
 for q in sorted(inbox.glob('*.json')):
  if q==p:continue
  rows.append((q.stem,raw(q) if q.is_file() and not q.is_symlink() and q.stat().st_size<=272*1024 else None))
 previous,invalid=gw.parse_history(rows);require(len(previous)==r['history_entries'] and invalid==r['invalid_history_entries'])
 resolved=gw.resolve_request(raw(p),previous);require(canonical(resolved)==canonical(x) and gw.history_gate(resolved,previous)==r['sha256_peca_canonica'])
 with tempfile.TemporaryDirectory() as td:
  rec=dict(r);write_edit_kit(td,resolved,rec);require(rec['edicao']==r['edicao'])
  d=receipt.resolve().parent/'edicao';require(d.is_dir() and not d.is_symlink() and {q.name for q in d.iterdir()}==set(rec['edicao']))
  for n,h in rec['edicao'].items():require(digest(raw(d/n))==h and raw(d/n)==raw(Path(td)/'edicao'/n))

def check_kit(kit,archive,stage,receipt):
 r=json.loads(receipt.read_bytes());require(stage.is_dir() and not stage.is_symlink());f={}
 for p in stage.iterdir():require(p.is_file() and not p.is_symlink());f[p.name]=p.read_bytes()
 src=originals(ROOT);x=check_bundle(r,f,src);require(x['operacao'] in ('check','render'))
 if kit:gateway_metadata(x,r,receipt)
 native=verify_pinned_kit(kit,archive,LOCK,PIN,STYLE+'story.js').encode();require(extract_helpers(native)==src['helpers.js'])
 cases=check_boundaries(src);selected=next(c for c in cases if c['perfil']==x['peca']['parametros']['perfil'])
 if kit:
  materialize_kit(kit,f['story.js'],f['brief.json']);idx=kit/'nz/index.html';r['index_sha256']=digest(idx.read_bytes());r['runtime_brief_sha256']=digest((kit/'nz/brief.js').read_bytes())
 binds={'config_sha256':r['config_sha256'],'source_sha256':r['sha256_fonte_adaptada'],'origin_sha256':r['origem_sha256_declarado'],'timeline_sha256':r['timeline_sha256'],'helpers_sha256':r['helpers_sha256'],'index_sha256':r.get('index_sha256'),'runtime_brief_sha256':r.get('runtime_brief_sha256')}
 q={'samples':540,'boundary_cases':2,'cases':cases,'selected':selected,**binds}
 r.update(estado='state_checked',kit_lock='PASS',kit_checkout=bool(kit),check_nativo_estados=q,render_executado=False);receipt.write_bytes(canonical(r));return q
def native_evidence(r):
 import math
 def hx(v):return type(v) is str and SHA.fullmatch(v)
 def eq(d,k,v):require(type(d.get(k)) is int and d[k]==v)
 def finite(d,k):require(type(d.get(k)) in (int,float) and math.isfinite(d[k]));return d[k]
 require(r.get('kit_lock')=='PASS' and r.get('kit_checkout') is True and r.get('source_pin')==PIN and r.get('sha256_fonte_historica')==UPSTREAM_SHA and r.get('helpers_sha256')==HELPERS_SHA and r.get('historical_commit')==HISTORICAL_COMMIT and r.get('historical_run')==HISTORICAL_RUN)
 c=r['check_nativo_estados'];b=r['check_nativo_browser'];eq(c,'samples',540);eq(c,'boundary_cases',2)
 cases=c['cases'];require(type(cases) is list and len(cases)==2 and {a['perfil'] for a in cases}==set(PRESETS))
 for a in cases:
  for k,v in (('unique',540),('reverse',540),('contacts',1080)):eq(a,k,v)
  require(0<=finite(a,'maxGap')<1e-8 and finite(a,'minClear')>=20 and 0<finite(a,'maxStep')<1 and hx(a['state_sha256']) and hx(a['trajectory_sha256']))
 require(len(set(a['trajectory_sha256'] for a in cases))==2)
 selected=c['selected'];require(selected in cases and r['parametros_normalizados']=={'perfil':selected['perfil']})
 for k,v in (('samples',540),('unique',540),('seek_pass',10),('native_1to1_rgba_seek_exact',10),('scaled_roi_rgba_seek_exact',10),('exact_rounds',2),('actual_contacts',1080),('controls',10),('restored_exact',10),('physical_unique',540)):eq(b,k,v)
 require(0<=finite(b,'max_contact_gap')<1e-8 and finite(b,'min_width')>=180 and type(b['min_control_pixels']) is int and b['min_control_pixels']>=12 and type(b['min_control_delta']) is int and b['min_control_delta']>=8 and 530<=b['geometry_changed']<=539 and 530<=b['physical_changed']<=539 and 0<=b['max_static_frames']<=12 and b['physical_lag30_min']>=.25)
 rows=b['historical_luma_samples'];require(type(rows) is list and [a.get('i') for a in rows]==[0,66,134,168,230,300,372,430,480,539]);require(all(finite(a,'mean')>=20 and finite(a,'span')>=85 and finite(a,'bright')>=.15 for a in rows))
 require(b['state_sha256']==selected['state_sha256'] and all(hx(b[k]) for k in ('source_frame_list_sha256','control_sha256','centers_sha256','physical_frame_list_sha256')))
 for k,field in (('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado'),('timeline_sha256','timeline_sha256'),('helpers_sha256','helpers_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')):
  require(hx(r.get(field)) and c.get(k)==b.get(k)==r[field])
def main():
 p=argparse.ArgumentParser();g=p.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path);p.add_argument('--stage',type=Path,required=True);p.add_argument('--receipt',type=Path,required=True);a=p.parse_args()
 try:print(json.dumps(check_kit(a.kit,a.archive,a.stage,a.receipt)))
 except (ValueError,KeyError,TypeError,AttributeError,OSError,subprocess.SubprocessError,zipfile.BadZipFile,StopIteration):print('CHECK BLOQUEADO (sem payload)',file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()
