"""Local, closed Liquid Motion candidate; adapts the pinned native Reel geometry."""
import hashlib,json,re,subprocess,tempfile,argparse,sys,zipfile,os
from pathlib import Path
from nz_bar_race_fixture import ROOT,PIN,LOCK as BAR_LOCK,verify_pinned_kit,materialize_kit
MOTOR='reel-skills-liquid-motion';FRAMES=540
SOURCE_SHA='bad41aed6393234865f5c058510244047fc5f2849d4097afd03bd6c89722ee8a'
UPSTREAM_SHA='82dee58b79063fe36a809d94977799b9e50036a8660f4e561e402cca79c7776b'
TIMELINE_SHA='9185bd2a8b38a5d522b7c8ab31ccce1a4f68b0ba0b68d9e978337d2f2da2ec39'
WARMUP_SHA='7d77c34593f3a52c6519a4bed9d4b7b72b423055339f5d837d79291c41525f9d'
SEEK_SHA='e16f217a6c80118d496f8929b609a94e5642f37c62220291226ec3fb563cf8f9'
REL='engines/reel/liquid-motion-gateway/'
STYLE='styles/ui-type-abstract/liquid-motion/'
LOCK={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
LOCK.update({STYLE+'story.js':UPSTREAM_SHA,STYLE+'SKILL.md':'dff21d7f395f2809240e4c499e5e655621f3bdb5a7ad03cd32039dfe0f9f9553'})
LOCK.update({'kit/story-3d.js':'e70049d840bf8e20c7ea8ad068512bc236e48546922b48de5d45665eed255577','kit/vendor/three.min.js':'170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa'})
PRESETS={"fita-arqueada":{"initial":[[-2.3,1.45,-0.14],[-1.6,-1.55,0.2],[0,2.65,-0.2],[1.45,-1.35,0.16],[2.28,1.75,-0.1]],"final":[[-2.26,-0.65,0.2],[-1.42,2.1,-0.18],[0,2.58,0.12],[1.4,-1.42,-0.12],[2.22,0.85,0.14]],"phase":-0.75,"speed":1.2,"chain":".55+.64*Math.sin(i*1.17+ph)"},"fita-diagonal":{"initial":[[-2.37,0.95,-0.12],[-1.65,-1.15,0.2],[0.1,2.67,-0.2],[1.62,-1.35,0.16],[2.3,2.02,-0.1]],"final":[[-2.18,-1.1,0.2],[-1.38,1.75,-0.18],[0.1,2.85,0.12],[1.5,-1.35,-0.12],[2.2,1.18,0.14]],"phase":-1.25,"speed":1.45,"chain":".48+.13*(i-2)+.50*Math.sin(i*1.17+ph)"}}
SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z')
def require(ok,msg='Contrato Liquid Motion rejeitado'):
 if not ok:raise ValueError(msg)
def canonical(x):return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def digest(x):return hashlib.sha256(x).hexdigest()
def fields(x,ks):require(type(x)is dict and set(x)==set(ks))
def unique(pairs):
 x={}
 for k,v in pairs:require(k not in x);x[k]=v
 return x
def decode(raw,stem=None):
 require(type(raw)is bytes and 1<=len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=lambda _:require(False))
 fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in ('validar','check','render'))
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));fields(p,('motor','tipo','fps','parametros'))
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==60)
 q=p['parametros'];fields(q,('sequencia',))
 require(type(q['sequencia'])is str and q['sequencia'] in PRESETS)
 require(type(x['origem_sha256'])is str and x['origem_sha256']==digest(canonical(p)))
 return x


def signature(x):return x['peca']['parametros']['sequencia']
def plan(x):
 x=decode(canonical(x));p=x['peca']['parametros'];labels={'fita-arqueada':('Gotas se aproximam','Fita em arco','Fita volta a separar'),'fita-diagonal':('Gotas percorrem o campo','Fita em diagonal','Gotas ganham distância')}[p['sequencia']]
 ids=('aproxima','forma','separa');lengths=(180,159,201);beats=[];shots=[];t=0;f=0
 for key,line,n in zip(ids,labels,lengths):
  words=line.split();d=n/60
  beats.append(dict(id=key,line=line,seconds=d,words=[dict(word=w,key=j==len(words)-1,start=t+.42*d*j/len(words),end=t+.42*d*(j+1)/len(words)) for j,w in enumerate(words)]))
  shots.append(dict(id=key,start_frame=f,frames=n,texto=line,destaque=len(words)-1));t+=d;f+=n
 return dict(id='nz-liquid',title='Campo líquido abstrato',size=[720,1280],duration=9,fps=60,beats=beats,liquid=p),shots
def extract_shader(native):
 require(type(native)is bytes and digest(native)==UPSTREAM_SHA);native=native.decode()
 a="  float smin(";b="  mat2 rot(";c="  vec3 env(";end="  const X = "
 require(all(native.count(v)==1 for v in (a,b,c,end)),"Native generic shader boundaries")
 smin=native[native.index(a):native.index(b)]
 shade=native[native.index(c):native.index(end)].rstrip()
 require(shade.endswith("`;" ) and "vec3 env(" in shade and "gl_FragColor" in shade,"Shader finish")
 shell="const FRAG = `precision highp float; varying vec2 vUv; uniform float T,K; uniform vec4 B[${NB}]; uniform vec3 tint;\n"
 field="  float map(vec3 p){ float d=1e5; for(int i=0;i<${NB};i++) d=smin(d,length(p-B[i].xyz)-B[i].w,K);return d;}\n"
 result=shell+smin+field+shade
 require("rocket" not in result.lower() and "float upper(" not in result and "float lower(" not in result and "float cone(" not in result and "R3.make(" not in result,"Native generic field only")
 return result.encode()

def compile_timeline(raw,p):
 require(type(raw)is bytes and digest(raw)==TIMELINE_SHA);cfg=PRESETS[p['sequencia']];src=raw.decode()
 def replace(a,b):
  nonlocal src
  require(src.count(a)==1);src=src.replace(a,b,1)
 old=[l for l in src.splitlines() if l.startswith('const initial=')]
 require(len(old)==1)
 replace(old[0],'const initial='+json.dumps(cfg['initial'],separators=(',',':'))+',final='+json.dumps(cfg['final'],separators=(',',':'))+';')
 replace("ph=-1.0+Math.max(0,t-2.65)*1.35","ph="+str(cfg['phase'])+"+Math.max(0,t-2.65)*"+str(cfg['speed']))
 replace(".60+.58*Math.sin(i*1.17+ph)",cfg['chain'])
 return src.encode()
def compile_source(scene,timeline,shader):
 require(type(scene)is bytes and digest(scene)==SOURCE_SHA)
 require(timeline.count(b'module.exports={state,BASE_VOL,K};')==1 and scene.count(b'// NATIVE_LIQUID_SHADER')==1)
 s=b'RS.cues=()=>[];\nconst NZLiquid=(()=>{\n'+timeline.replace(b'module.exports={state,BASE_VOL,K};',b'return {state,BASE_VOL,K};',1)+b'\n})();\n(()=>{\n'+scene.replace(b'// NATIVE_LIQUID_SHADER',shader,1)+b'\n})();\n'
 require(s.count(b'RS.define(')==1 and b'R3.make(' not in s and b'rocket' not in s.lower())
 return s
def originals(root):
 d=root/REL/'pinned';result={}
 for n,h in [('scene.js',SOURCE_SHA),('timeline.cjs',TIMELINE_SHA),('warmup.js',WARMUP_SHA),('upstream-story.js',UPSTREAM_SHA),('seek.js',SEEK_SHA)]:
  p=d/n;require(p.is_file() and not p.is_symlink());b=p.read_bytes();require(digest(b)==h);result[n]=b
 return result
def build(x,src):
 x=decode(canonical(x));p=x['peca']['parametros'];brief,shots=plan(x);tl=compile_timeline(src['timeline.cjs'],p);shader=extract_shader(src['upstream-story.js']);story=compile_source(src['scene.js'],tl,shader)
 f={'request.json':canonical(x),'config.json':canonical(p),'brief.json':canonical(brief),'story.js':story,'timeline.cjs':tl,'warmup.js':src['warmup.js']}
 r={**x['pedido'],'envelope_schema':2,'operacao':x['operacao'],'estado':'liquid_motion_ready' if x['operacao']!='validar' else 'validated','sha256_peca_canonica':digest(canonical(x['peca'])),'origem_sha256_declarado':x['origem_sha256'],'source_proof_commit':'77980e465bf2ae417f196bb04260fe594c5ab8a2','sha256_fonte_historica':SOURCE_SHA,'shader_sha256':digest(shader),'timeline_sha256':digest(tl),'warmup_sha256':digest(src['warmup.js']),'sha256_fonte_adaptada':digest(story),'sha256_brief_canonica':digest(f['brief.json']),'config_sha256':digest(f['config.json']),'sha256_envelope_canonico':digest(f['request.json']),'parametros_normalizados':p,'stage_hashes':{k:digest(v) for k,v in f.items()},'source_pin':PIN,'layout':[720,1280],'fps':60,'frames':540,'planos':shots,'render_interval':{'start_frame':0,'frames':540,'shot_id':None} if x['operacao']=='render' else None,'originalidade':'ASSINATURA_CAMPO_ILUSTRATIVO_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,f
def check_bundle(r,f,src):
 fields(f,('request.json','config.json','brief.json','story.js','timeline.cjs','warmup.js'))
 x=decode(f['request.json']);expected,files=build(x,src)
 require(set(expected)<=set(r) and all(canonical(r[k])==canonical(v) for k,v in expected.items()) and f==files)
 extras=set(r)-set(expected)
 if extras:
  require(extras=={'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'})
  require(type(r['git_commit'])is str and re.fullmatch(r'[0-9a-f]{40}',r['git_commit']))
  require(type(r['request_sha256'])is str and re.fullmatch(r'[0-9a-f]{64}',r['request_sha256']))
  require(all(type(r[k])is int and r[k]>=0 for k in ('history_entries','invalid_history_entries')))
  require(type(r['edicao'])is dict and set(r['edicao'])=={'peca.json','montagem.json','parecer.json','legendas.json','guia.srt'})
  require(all(type(v)is str and re.fullmatch(r'[0-9a-f]{64}',v) for v in r['edicao'].values()))
 return x

def stage(x,root,out):
 r,f=build(x,originals(root))
 if x['operacao']!='validar':
  d=out.parent/'liquid-motion-stage';d.mkdir(exist_ok=False)
  for n,b in f.items():(d/n).write_bytes(b)
 return r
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
 r=json.loads(receipt.read_bytes());require(stage.is_dir() and not stage.is_symlink())
 f={}
 for k in stage.iterdir():require(k.is_file() and not k.is_symlink());f[k.name]=k.read_bytes()
 src=originals(ROOT);x=check_bundle(r,f,src);require(x['operacao'] in ('check','render'))
 if kit:gateway_metadata(x,r,receipt)
 native=verify_pinned_kit(kit,archive,LOCK,PIN,STYLE+'story.js').encode();require(extract_shader(native)==extract_shader(src['upstream-story.js']))
 reports=[]
 with tempfile.TemporaryDirectory() as td:
  t=Path(td)
  for preset in PRESETS:
   p={'motor':MOTOR,'tipo':'prova','fps':60,'parametros':{'sequencia':preset}}
   _,ff=build({**x,'peca':p,'origem_sha256':digest(canonical(p))},src)
   (t/'timeline.cjs').write_bytes(ff['timeline.cjs'])
   q=json.loads(subprocess.check_output(['node',str(ROOT/REL/'check.cjs'),str(t/'timeline.cjs')],text=True,timeout=60))
   require(q['frames']==540 and q['unique']==540 and q['reverse']==540 and q['maxErr']<.03 and q['maxStep']<.25 and q['contacts'][:3]==[5,1,1] and q['contacts'][3]>=4)
   reports.append({'sequencia':preset,**q})
 selected=next(q for q in reports if q['sequencia']==x['peca']['parametros']['sequencia'])
 if kit:
  materialize_kit(kit,f['story.js'],f['brief.json']);idx=kit/'nz/index.html';html=idx.read_bytes();a=b'<script src="../kit/story-kit.js"></script>'
  require(html.count(a)==1 and b'warmup.js' not in html);idx.write_bytes(html.replace(a,b'<script src="warmup.js"></script>\n'+a))
  (kit/'nz/warmup.js').write_bytes(f['warmup.js']);r['index_sha256']=digest(idx.read_bytes());r['runtime_brief_sha256']=digest((kit/'nz/brief.js').read_bytes())
 q={'samples':540,'boundary_cases':len(reports),'cases':reports,'selected':selected,'config_sha256':r['config_sha256'],'source_sha256':r['sha256_fonte_adaptada'],'origin_sha256':r['origem_sha256_declarado'],'warmup_sha256':r['warmup_sha256'],'timeline_sha256':r['timeline_sha256'],'index_sha256':r.get('index_sha256'),'runtime_brief_sha256':r.get('runtime_brief_sha256')}
 r.update(estado='state_checked',kit_lock='PASS',kit_checkout=bool(kit),check_nativo_estados=q,render_executado=False);receipt.write_bytes(canonical(r));return q
def main():
 ap=argparse.ArgumentParser();g=ap.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path);ap.add_argument('--stage',type=Path,required=True);ap.add_argument('--receipt',type=Path,required=True);a=ap.parse_args()
 try:
  checks=check_kit(a.kit,a.archive,a.stage,a.receipt);print(json.dumps(checks))
 except (ValueError,KeyError,TypeError,AttributeError,OSError,subprocess.SubprocessError,zipfile.BadZipFile,StopIteration):print('CHECK BLOQUEADO (sem payload)',file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()
