"""Data-only generic toy brick assembly candidate using the pinned native Reel kit."""
from pathlib import Path
import json,subprocess,tempfile,argparse,sys,zipfile,re,os
from nz_bar_race_fixture import ROOT,PIN,LOCK as BAR_LOCK,SLUG,SHA,OPS,require,fields,unique,const,canonical,digest,verify_pinned_kit,materialize_kit
MOTOR='reel-skills-lego-brick';FRAMES=540;READY='lego_brick_ready';REL=Path('engines/reel/lego-brick-gateway');STYLE='styles/game-and-retro/lego-brick/'
UPSTREAM_SHA='8e64b3fac71fed97620e867988e3156b569d81a02162a0fbf793fab280d37ee4'
HELPERS_SHA='45e271176c675033af9f35bba6f42ee66c3746b934ca2e5c366b82878d1e75e8'
LOCK={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
LOCK.update({STYLE+'story.js':UPSTREAM_SHA,STYLE+'SKILL.md':'6c06ba2805fd3fd1ac914a1b46f775abfa2f943a5cdcca05af3f19f7e4c0fbd6','kit/story-3d.js':'e70049d840bf8e20c7ea8ad068512bc236e48546922b48de5d45665eed255577','kit/vendor/three.min.js':'170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa'})
PRESETS=('ponte-estreita','ponte-larga')
SRC_HASHES={'scene.js': '3babf2c19ac4b312d9c45d26e0738e77d4605207fa21df69bf29fe6bd445277f', 'helpers.js': '45e271176c675033af9f35bba6f42ee66c3746b934ca2e5c366b82878d1e75e8', 'timeline.cjs': '72c2d1fe132d4dde222d737c6368e10009319f52f3a87551c00fa8b7916dfbd7', 'check.cjs': 'e3991157c8b3cc619f0238e15e12236070b48d93d4b73ccce6d34fdd23f26fb2', 'geometry.cjs': 'e04beca0bf16629bb95950cb9f04ba6a9cbc0b4a8f5cf52b3d471c2303dfea8f'}
def decode(raw,stem=None):
 require(type(raw) is bytes and 1<=len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=const);fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema']) is int and x['schema']==2 and x['destino']=='github-public-review' and type(x['operacao']) is str and x['operacao'] in OPS)
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));fields(p,('motor','tipo','fps','parametros'))
 require(type(r['schema']) is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k]) is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps']) is int and p['fps']==60)
 q=p['parametros'];fields(q,('montagem',));require(type(q['montagem']) is str and q['montagem'] in PRESETS)
 require(type(x['origem_sha256']) is str and SHA.fullmatch(x['origem_sha256']) and x['origem_sha256']==digest(canonical(p)))
 return x
def signature(x):return decode(canonical(x))['peca']['parametros']['montagem']
def plan(x):
 p=decode(canonical(x))['peca']['parametros'];beats=[];shots=[];pos=0
 for id,n in zip(('apoios','travessa','inspecao'),(316,108,116)):
  beats.append(dict(id=id,line='',seconds=n/60,words=[]))
  shots.append(dict(id=id,start_frame=pos,frames=n,texto='',destaque=None));pos+=n
 return dict(id='nz-brick',title='Biblioteca NZ · encaixe em blocos',size=[720,1280],fps=60,beats=beats,brick=p),shots
def extract_helpers(src):
 require(type(src) is bytes and digest(src)==UPSTREAM_SHA)
 lines=[]
 for prefix in ('  const pl = ','  const stud = ','  const brick = ','  const add = '):
  a=[l for l in src.decode().splitlines() if l.startswith(prefix)];require(len(a)==1);l=a[0]
  if prefix=='  const pl = ':l=l.split(', glass = ')[0]+';'
  lines.append(l.split('//')[0].rstrip())
 out=('\n'.join(lines)+'\n').encode();require(digest(out)==HELPERS_SHA);return out
def originals(root):
 d={}
 for n,h in SRC_HASHES.items():
  p=root/REL/n;require(p.is_file() and not p.is_symlink());b=p.read_bytes();require(digest(b)==h);d[n]=b
 return d
def compile_source(src):
 require(set(src)==set(SRC_HASHES) and all(digest(src[k])==v for k,v in SRC_HASHES.items()))
 t=src['timeline.cjs'];s=src['scene.js'];h=src['helpers.js']
 require(t.count(b'module.exports={setup,state,FPS,N,H,P};')==1 and s.count(b'// PINNED_GENERIC_BRICK_HELPERS')==1)
 code=b'RS.cues=()=>[];\nconst NZBrick=(()=>{\n'+t.replace(b'module.exports={setup,state,FPS,N,H,P};',b'return {setup,state,FPS,N,H,P};')+b'\n})();\n(()=>{\n'+s.replace(b'// PINNED_GENERIC_BRICK_HELPERS',h)+b'\n})();\n'
 require(code.count(b'RS.define(')==1 and all(q not in code.lower() for q in (b'rocket',b'fuel',b'launch',b'orbit',b'r3.make(')))
 return code
def build(x,src):
 x=decode(canonical(x));brief,shots=plan(x);p=x['peca'];op=x['operacao'];f={'request.json':canonical(x),'config.json':canonical(p['parametros']),'brief.json':canonical(brief),'story.js':compile_source(src),'timeline.cjs':src['timeline.cjs'],'helpers.js':src['helpers.js']}
 r={**x['pedido'],'envelope_schema':2,'operacao':op,'estado':'validated' if op=='validar' else READY,'sha256_peca_canonica':digest(canonical(p)),'origem_sha256_declarado':x['origem_sha256'],'sha256_fonte_historica':UPSTREAM_SHA,'helpers_sha256':HELPERS_SHA,'sha256_fonte_adaptada':digest(f['story.js']),'sha256_brief_canonica':digest(f['brief.json']),'timeline_sha256':digest(f['timeline.cjs']),'config_sha256':digest(f['config.json']),'sha256_envelope_canonico':digest(f['request.json']),'parametros_normalizados':p['parametros'],'source_pin':PIN,'stage_hashes':{k:digest(v) for k,v in f.items()},'layout':[720,1280],'fps':60,'frames':FRAMES,'planos':shots,'render_interval':{'start_frame':0,'frames':FRAMES,'shot_id':None} if op=='render' else None,'originalidade':'ASSINATURA_MONTAGEM_FISICA_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,f
def stage(x,root,out):
 r,f=build(x,originals(root))
 if x['operacao']!='validar':
  d=out.parent/'lego-brick-stage';d.mkdir(exist_ok=False)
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
   require(q['unique']==q['reverse']==540 and q['landings']==9 and q['body_overlap']==0 and q['support_checks']>1000 and q['max_step']<.45 and q['min_support']>=.99)
   cases.append({'montagem':v,**q})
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
 cases=check_boundaries(src);selected=next(c for c in cases if c['montagem']==x['peca']['parametros']['montagem'])
 with tempfile.TemporaryDirectory() as td:
  t=Path(td)
  for n in ('kit/vendor/three.min.js','kit/story-3d.js'):
   if kit:b=(kit/n).read_bytes()
   else:
    with zipfile.ZipFile(archive) as z:b=z.read('source/reel-skills/'+n)
   require(digest(b)==LOCK[n]);(t/Path(n).name).write_bytes(b)
  for n in ('helpers.js','timeline.cjs'):(t/n).write_bytes(src[n])
  result=subprocess.check_output(['node',str(ROOT/REL/'geometry.cjs'),str(t/'three.min.js'),str(t/'story-3d.js'),str(t/'helpers.js'),str(t/'timeline.cjs')],text=True,timeout=60);geometry=json.loads(result)
  require(geometry['brick_types']==4 and geometry['projections']>47000 and geometry['maxScreen']<.96 and geometry['entry_checks']==18 and geometry['min_entry_y']>1.01)
 if kit:
  materialize_kit(kit,f['story.js'],f['brief.json']);r['index_sha256']=digest((kit/'nz/index.html').read_bytes());r['runtime_brief_sha256']=digest((kit/'nz/brief.js').read_bytes())
 binds={'config_sha256':r['config_sha256'],'source_sha256':r['sha256_fonte_adaptada'],'origin_sha256':r['origem_sha256_declarado'],'timeline_sha256':r['timeline_sha256'],'helpers_sha256':r['helpers_sha256'],'index_sha256':r.get('index_sha256'),'runtime_brief_sha256':r.get('runtime_brief_sha256')}
 q={'samples':540,'boundary_cases':2,'cases':cases,'selected':selected,'geometry':geometry,**binds}
 r.update(estado='state_checked',kit_lock='PASS',kit_checkout=bool(kit),check_nativo_estados=q,render_executado=False);receipt.write_bytes(canonical(r));return q
def native_evidence(r):
 import math
 def hx(v):return type(v) is str and SHA.fullmatch(v)
 def eq(d,k,v):require(type(d.get(k)) is int and d[k]==v)
 def finite(d,k):require(type(d.get(k)) in (int,float) and math.isfinite(d[k]));return d[k]
 require(r.get('kit_lock')=='PASS' and r.get('kit_checkout') is True and r.get('source_pin')==PIN and r.get('sha256_fonte_historica')==UPSTREAM_SHA and r.get('helpers_sha256')==HELPERS_SHA)
 c=r.get('check_nativo_estados');b=r.get('check_nativo_browser');require(type(c) is dict and type(b) is dict)
 eq(c,'samples',540);eq(c,'boundary_cases',2);cases=c.get('cases');require(type(cases) is list and len(cases)==2 and {a['montagem'] for a in cases}==set(PRESETS))
 for a in cases:
  for k,v in (('unique',540),('reverse',540),('landings',9),('body_overlap',0)):eq(a,k,v)
  require(type(a.get('support_checks')) is int and a['support_checks']>1000 and .99<=finite(a,'min_support') and 0<finite(a,'max_step')<.45 and hx(a.get('state_sha256')) and hx(a.get('trajectory_sha256')))
 require(len(set(a['trajectory_sha256'] for a in cases))==2)
 selected=c.get('selected');require(type(selected) is dict and selected in cases and r.get('parametros_normalizados')=={'montagem':selected['montagem']})
 g=c.get('geometry');require(type(g) is dict);eq(g,'brick_types',4);eq(g,'entry_checks',18);require(finite(g,'min_entry_y')>1.01 and type(g.get('projections')) is int and g['projections']>47000 and 0<finite(g,'maxScreen')<.96)
 for k,v in (('samples',540),('unique',540),('seek_pass',10),('native_1to1_rgba_seek_exact',10),('scaled_roi_rgba_seek_exact',10),('projection_checks',540)):eq(b,k,v)
 require(type(b.get('geometry_changed')) is int and 530<=b['geometry_changed']<=539 and type(b.get('max_static_frames')) is int and 0<=b['max_static_frames']<=12)
 require(b.get('state_sha256')==selected['state_sha256'] and hx(b.get('source_frame_list_sha256')) and hx(b.get('projection_sha256')))
 for k,field in (('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado'),('timeline_sha256','timeline_sha256'),('helpers_sha256','helpers_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')):
  require(hx(r.get(field)) and c.get(k)==b.get(k)==r[field])
def main():
 p=argparse.ArgumentParser();g=p.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path);p.add_argument('--stage',type=Path,required=True);p.add_argument('--receipt',type=Path,required=True);a=p.parse_args()
 try:print(json.dumps(check_kit(a.kit,a.archive,a.stage,a.receipt)))
 except (ValueError,KeyError,TypeError,AttributeError,OSError,subprocess.SubprocessError,zipfile.BadZipFile,StopIteration):print('CHECK BLOQUEADO (sem payload)',file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()
