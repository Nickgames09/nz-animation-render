"""Local, closed Probability Physics candidate; adapts the pinned native Reel geometry."""
import hashlib,json,re,subprocess,tempfile,argparse,sys,zipfile,os
from pathlib import Path
from nz_bar_race_fixture import ROOT,PIN,LOCK as BAR_LOCK,verify_pinned_kit,materialize_kit
MOTOR='reel-skills-probability-physics';FRAMES=570
SOURCE_SHA='1a7366cefd4b354286277897a932bbb05d211ae472475c93305259eb808c6092'
UPSTREAM_SHA='befde21da59da46945a25af3ee3ad5e770b7718c3ecfcbae7d9c20f96f1253e2'
HELPERS_SHA='a13608ad0bb58f4b74cdc60eda50a9acfea5cfa8ed26265fe24f6c012e4f653b'
REL='engines/reel/probability-physics-gateway/'
STYLE='styles/data-and-charts/probability-physics/'
LOCK={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
LOCK.update({STYLE+'story.js':UPSTREAM_SHA,STYLE+'SKILL.md':'5494ed4d85906458fa1256157f0410014333d9864136b4ec9853ded87b74c02a'})
# Fixed illustrative paths; no real-world probability claim. Original seed 2741 forbidden.
PRESETS={'fluxo-a':(2730,260),'fluxo-b':(2734,270),'fluxo-c':(2753,275)}
SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z')
def require(ok):
 if not ok:raise ValueError('Contrato Probability Physics rejeitado')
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
 q=p['parametros'];fields(q,('trajeto',))
 require(type(q['trajeto'])is str and q['trajeto'] in PRESETS)
 require(type(x['origem_sha256'])is str and x['origem_sha256']==digest(canonical(p)))
 return x

def signature(x):return PRESETS[x['peca']['parametros']['trajeto']]
def plan(x):
 x=decode(canonical(x));p=x['peca']['parametros']
 ids=('pergunta','queda','desvio','trajetos','acumulo','distribuicao')
 lines=('Painel de trajetórias','Peças entram na fila','Guias desviam o traçado','Observe os caminhos','Colunas recebem peças','Contagem desta simulação')
 lengths=(90,90,90,90,90,120);beats=[];shots=[];t=0;f=0
 for key,line,n in zip(ids,lines,lengths):
  words=line.split();duration=n/60
  beats.append(dict(id=key,line=line,seconds=duration,words=[dict(word=w,key=j==len(words)-1,start=t+.48*duration*j/len(words),end=t+.48*duration*(j+1)/len(words)) for j,w in enumerate(words)]))
  shots.append(dict(id=key,start_frame=f,frames=n,texto=line,destaque=len(words)-1));t+=duration;f+=n
 return dict(id='nz',title='Trajetórias ilustrativas',size=[720,1280],fps=60,beats=beats,probability=p),shots
def extract_helpers(upstream):
 require(type(upstream)is bytes and digest(upstream)==UPSTREAM_SHA)
 lines=[l for l in upstream.decode().splitlines() if l.startswith('  const label = ')]
 require(len(lines)==1 and lines[0].endswith(';'))
 return (lines[0]+'\n').encode()
def compile_source(src,helpers,p):
 require(type(src)is bytes and digest(src)==SOURCE_SHA and type(helpers)is bytes and digest(helpers)==HELPERS_SHA)
 seed,release=PRESETS[p['trajeto']];s=src.decode()
 def replace(a,b):
  nonlocal s
  require(s.count(a)==1);s=s.replace(a,b,1)
 replace('RS.rng(2741)','RS.rng('+str(seed)+')')
 replace('RELEASE=.26', 'RELEASE='+str(release)+'/1000')
 replace("'LABORATÓRIO DE QUEDAS'","'TRAJETÓRIAS ILUSTRATIVAS'")
 # Keep the final camera sweep inside the real visible board at its fixed 2.05x zoom.
 # The original endpoint [binX(6),800] was beyond both x/y clamp bounds and caused duplicate frames.
 replace('if(t>=6.95){', 'const scanZ=2.05,scanRight=648-288/scanZ,scanLeft=72+288/scanZ,scanY=918-371/scanZ;\n if(t>=6.95){')
 replace('q=blend(q,[binX(6),800],r);z=lerp(z,2.05,r);','q=blend(q,[scanRight,scanY],r);z=lerp(z,scanZ,r);')
 replace("const r=seg(t,7.72,8.72,'io3');q=[lerp(binX(6),binX(0),r),800];z=2.05;",'const u=clamp((t-7.72)/(8.72-7.72)),r=u*u*(3-2*u);q=[lerp(scanRight,scanLeft,r),scanY];z=scanZ;')
 replace('q=blend([binX(0),800],[360,547],r);z=lerp(2.05,1,r);','q=blend([scanLeft,scanY],[360,547],r);z=lerp(scanZ,1,r);')
 # Output only actual model state (ball positions, histogram, camera, scene scan); no clock filler.
 replace('if(globalThis.NZ_PROB_TEST)',"""globalThis.nzProbabilityState=t=>({positions:paths.map(p=>pos(p,t)),bins:histogram(t),camera:camera(t),scan:lerp(-1,7,seg(t,7.65,9.45,'io3')),final:seg(t,7.65,8.45,'io3')});
if(globalThis.NZ_PROB_TEST)""")
 code="RS.cues=()=>[];\n(() => {\n"+helpers.decode()+s+"\n})();\n"
 require(code.count('RS.define(')==1 and 'rocket' not in code.lower() and 'telemetry' not in code.lower())
 return code.encode()

# Materialize the reviewed original runtime only after exact pin/allowlist checks.
CONTEXT_JS=b'''(function preferReadbackContexts(){
 const native=HTMLCanvasElement.prototype.getContext;
 const seen=new WeakSet();window.__probReadbackContexts=0;
 HTMLCanvasElement.prototype.getContext=function(type,options){
  const result=native.call(this,type,type==='2d'?{...(options||{}),willReadFrequently:true}:options);
  if(type==='2d'&&result&&!seen.has(result)){seen.add(result);window.__probReadbackContexts++;}
  return result;
 };
})();\n'''
def build(x,src,helpers):
 x=decode(canonical(x));brief,shots=plan(x);p=x['peca']
 f={'request.json':canonical(x),'config.json':canonical(p['parametros']),'brief.json':canonical(brief),'story.js':compile_source(src,helpers,p['parametros']),'context.js':CONTEXT_JS}
 r={**x['pedido'],'envelope_schema':2,'operacao':x['operacao'],'estado':'probability_physics_ready' if x['operacao']!='validar' else 'validated',
 'sha256_peca_canonica':digest(canonical(p)),'origem_sha256_declarado':x['origem_sha256'],'source_proof_commit':'746a4d750e11cf02a2828510bf62561ed21dd867','sha256_fonte_historica':SOURCE_SHA,'helpers_sha256':HELPERS_SHA,
 'sha256_fonte_adaptada':digest(f['story.js']),'sha256_brief_canonica':digest(f['brief.json']),'config_sha256':digest(f['config.json']),
 'sha256_envelope_canonico':digest(f['request.json']),'context_sha256':digest(f['context.js']),'parametros_normalizados':p['parametros'],'stage_hashes':{k:digest(v) for k,v in f.items()},'source_pin':'abb8f8b0849714fe220bf7a8c49b4e00b6e96079',
 'layout':[720,1280],'fps':60,'frames':FRAMES,'planos':shots,'render_interval':{'start_frame':0,'frames':FRAMES,'shot_id':None} if x['operacao']=='render' else None,
 'originalidade':'ASSINATURA_TRAJETO_ILUSTRATIVO_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,f
def check_bundle(r,f,src,helpers):
 fields(f,('request.json','config.json','brief.json','story.js','context.js'))
 x=decode(f['request.json']);expected,files=build(x,src,helpers)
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
def originals(root):
 files=[]
 for n,h in [('scene-original.js',SOURCE_SHA),('helpers.js',HELPERS_SHA)]:
  p=root/REL/n;require(p.is_file() and not p.is_symlink())
  b=p.read_bytes();require(digest(b)==h);files.append(b)
 return tuple(files)
def stage(x,root,out):
 r,f=build(x,*originals(root))
 if x['operacao']!='validar':
  dest=out.parent/'probability-physics-stage';dest.mkdir(exist_ok=False)
  for n,b in f.items():(dest/n).write_bytes(b)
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
 src,helpers=originals(ROOT);x=check_bundle(r,f,src,helpers);require(x['operacao'] in ('check','render'))
 if kit:gateway_metadata(x,r,receipt)
 native=verify_pinned_kit(kit,archive,LOCK,PIN,STYLE+'story.js').encode();require(extract_helpers(native)==helpers)
 reports=[]
 with tempfile.TemporaryDirectory() as td:
  t=Path(td)
  for preset in PRESETS:
   p={'motor':MOTOR,'tipo':'prova','fps':60,'parametros':{'trajeto':preset}}
   _,ff=build({**x,'peca':p,'origem_sha256':digest(canonical(p))},src,helpers)
   for n in ('story.js','brief.json'):(t/n).write_bytes(ff[n])
   q=json.loads(subprocess.check_output(['node',str(ROOT/REL/'check.cjs'),str(t/'story.js'),str(t/'brief.json')],text=True,timeout=45))
   require(q['frames']==570 and q['reverse']==570 and q['unique']==570 and q['subframes']==1140 and q['minPeg']>=17.95 and q['minPair']>=21.9 and q['contacts']==140)
   reports.append({'trajeto':preset,**q})
 selected=next(q for q in reports if q['trajeto']==x['peca']['parametros']['trajeto'])
 if kit:
  materialize_kit(kit,f['story.js'],f['brief.json'])
  index=kit/'nz/index.html';html=index.read_bytes();a=b'<script src="brief.js"></script>';require(html.count(a)==1 and b'context.js' not in html)
  index.write_bytes(html.replace(a,b'<script src="context.js"></script>\n'+a));(kit/'nz/context.js').write_bytes(CONTEXT_JS)
  r['index_sha256']=digest(index.read_bytes());r['runtime_brief_sha256']=digest((kit/'nz/brief.js').read_bytes())
 q={'samples':570,'boundary_cases':len(reports),'cases':reports,'selected':selected,'config_sha256':r['config_sha256'],'source_sha256':r['sha256_fonte_adaptada'],'origin_sha256':r['origem_sha256_declarado'],'context_sha256':r['context_sha256'],'index_sha256':r.get('index_sha256'),'runtime_brief_sha256':r.get('runtime_brief_sha256')}
 r.update(estado='state_checked',kit_lock='PASS',kit_checkout=bool(kit),check_nativo_estados=q,render_executado=False)
 receipt.write_bytes(canonical(r));return q
def main():
 ap=argparse.ArgumentParser();g=ap.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path);ap.add_argument('--stage',type=Path,required=True);ap.add_argument('--receipt',type=Path,required=True);a=ap.parse_args()
 try:
  checks=check_kit(a.kit,a.archive,a.stage,a.receipt);print(json.dumps(checks))
 except (ValueError,KeyError,TypeError,AttributeError,OSError,subprocess.SubprocessError,zipfile.BadZipFile,StopIteration):print('CHECK BLOQUEADO (sem payload)',file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()
