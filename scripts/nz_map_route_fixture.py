"""Map Route V3: narrow data-only adapter, source pinned, no client code."""
import argparse,json,sys,zipfile,subprocess,tempfile
from pathlib import Path
from nz_bar_race_fixture import ROOT,PIN,LOCK as BAR_LOCK,SLUG,SHA,OPS,require,fields,unique,const,canonical,digest,verify_pinned_kit,materialize_kit
MOTOR='reel-skills-map-route'
SOURCE_SHA='d547dd6ab7fec49ec827d97f638f9d6ca85f2d6ea98e1cddcb605a0f82fa341f'
STYLE='styles/data-and-charts/map-route/'
REL='engines/reel/map-route-gateway/'
LOCK={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
LOCK.update({STYLE+'SKILL.md':'eb8a3ece72b87157fdb60ed0c14bdb4dfeb24d8d587764692d807a1324bdb198',STYLE+'story.js':'c90b927b3990c10eb489e22b098c84908ecc8f4826cfa078c6a4ee7273b342d6'})
FRAMES=576;READY='map_route_ready'
ORIGENS={'biblioteca':'BIBLIOTECA','escola':'ESCOLA','mercado':'MERCADO'}
DESTINOS={'jardim':'JARDIM','praca':'PRAÇA','museu':'MUSEU'}
def decode(raw,stem=None):
 require(type(raw) is bytes and 1<=len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=const)
 fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema']) is int and x['schema']==2 and x['destino']=='github-public-review' and type(x['operacao']) is str and x['operacao'] in OPS)
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));fields(p,('motor','tipo','fps','parametros'))
 require(type(r['schema']) is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k]) is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(type(stem) is str and stem==r['id'])
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps']) is int and p['fps']==60)
 q=p['parametros'];fields(q,('inicio_y','fim_y','rampa_frames','origem','destino'))
 for k,lo,hi in (('inicio_y',890,930),('fim_y',395,440),('rampa_frames',34,40)):
  require(type(q[k]) is int and lo<=q[k]<=hi)
 require(type(q['origem']) is str and q['origem'] in ORIGENS and type(q['destino']) is str and q['destino'] in DESTINOS)
 # A cosmetic label change alone cannot replay the original V3 motion.
 require((q['inicio_y'],q['fim_y'],q['rampa_frames'])!=(930,395,36))
 h=x['origem_sha256'];require(type(h) is str and SHA.fullmatch(h) and h==digest(canonical(p)))
 return x
def plan(x):
 q=x['peca']['parametros'];a,b=ORIGENS[q['origem']],DESTINOS[q['destino']]
 phases=(('partida','Partida da rota'),('acelerar','O veículo acelera'),('curvaum','Curva sem cortar quadras'),('prosseguir','Segue pela avenida'),('curvadois','Segunda curva tangencial'),('chegada','Chegada ao destino'))
 beats=[];shots=[]
 for i,(id,line) in enumerate(phases):
  w=line.split();beats.append(dict(id=id,line=line,seconds=1.6,fundo='bairro-ficticio-noturno',words=[dict(word=v,key=j==len(w)-1,start=i*1.6+j*.48*1.6/len(w),end=i*1.6+(j+1)*.48*1.6/len(w)) for j,v in enumerate(w)]))
  shots.append(dict(id=id,start_frame=i*96,frames=96,texto=line,destaque=len(w)-1))
 return dict(id='nz',title=a+' → '+b,size=[720,1280],fps=60,beats=beats,route=dict(inicio_y=q['inicio_y'],fim_y=q['fim_y'],rampa_frames=q['rampa_frames'],label=a+' → '+b)),shots
def compile_source(original):
 require(type(original) is bytes and digest(original)==SOURCE_SHA)
 s=original.decode()
 edits={
 "const start=[140,930],end=[560,395],SEG=[[[140,930],[140,710]],[[140,710],[140,640],[210,640]],[[210,640],[490,640]],[[490,640],[560,640],[560,570]],[[560,570],[560,395]]],END=575/60;":"const R=RS.story.route,ACC=R.rampa_frames/60,start=[140,R.inicio_y],end=[560,R.fim_y],SEG=[[start,[140,710]],[[140,710],[140,640],[210,640]],[[210,640],[490,640]],[[490,640],[560,640],[560,570]],[[560,570],end]],END=575/60;",
 "acc=.60,weight":"acc=ACC,weight",
 "line(g,[[74,930],start],C.route,3,[4,5]);line(g,[end,[641,395]],C.warm,3,[4,5]);pin(g,74,930,1,'INÍCIO',C.route);pin(g,641,395,1,'FIM',C.warm);":"line(g,[[74,start[1]],start],C.route,3,[4,5]);line(g,[end,[641,end[1]]],C.warm,3,[4,5]);pin(g,74,start[1],1,'INÍCIO',C.route);pin(g,641,end[1],1,'FIM',C.warm);",
 "text(g,'BIBLIOTECA → JARDIM'":"text(g,R.label",
 "LEN/(END-.60)":"LEN/(END-ACC)",
 "if(globalThis.NZ_ROUTE_TEST)":"globalThis.nzRoutePose=pose;\nif(globalThis.NZ_ROUTE_TEST)"
 }
 for old,new in edits.items():require(s.count(old)==1);s=s.replace(old,new)
 return s.encode()
def original(root):
 p=root/REL/'scene-original.js';require(p.is_file() and not p.is_symlink());b=p.read_bytes();require(digest(b)==SOURCE_SHA);return b
def build(x,src):
 x=decode(canonical(x));brief,shots=plan(x);op=x['operacao'];p=x['peca'];r=x['pedido']
 files={'request.json':canonical(x),'config.json':canonical(p['parametros']),'brief.json':canonical(brief),'story.js':compile_source(src)}
 rec={**r,'envelope_schema':2,'operacao':op,'estado':'validated' if op=='validar' else READY,
 'sha256_peca_canonica':digest(canonical(p)),'origem_sha256_declarado':x['origem_sha256'],
 'sha256_fonte_historica':SOURCE_SHA,'sha256_fonte_adaptada':digest(files['story.js']),'sha256_brief_canonica':digest(files['brief.json']),
 'config_sha256':digest(files['config.json']),'parametros_normalizados':p['parametros'],'sha256_envelope_canonico':digest(files['request.json']),
 'stage_hashes':{k:digest(v) for k,v in files.items()},'source_pin':PIN,'layout':[720,1280],'fps':60,'frames':FRAMES,'planos':shots,
 'render_interval':{'start_frame':0,'frames':FRAMES,'shot_id':None} if op=='render' else None,
 'originalidade':'IDENTIDADE_E_HASH_APENAS_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return rec,files
def stage(x,root,out):
 rec,files=build(x,original(root))
 if x['operacao']!='validar':
  dest=out.parent/'map-route-stage';dest.mkdir(exist_ok=False)
  for k,v in files.items():(dest/k).write_bytes(v)
 return rec
def check_bundle(rec,actual,src):
 require(type(actual) is dict and set(actual)=={'request.json','config.json','brief.json','story.js'})
 x=decode(actual['request.json']);e,f=build(x,src)
 require(e['estado']==READY and rec['estado']==READY and all(rec.get(k)==v for k,v in e.items()) and actual==f)
 return x,e
BOUNDARIES=((890,395,34),(890,440,40),(930,440,34),(930,395,40),(910,420,36))
def check_states(story,brief):
 cp=subprocess.run(['node',str(ROOT/REL/'check.cjs'),str(story),str(brief)],capture_output=True,text=True,timeout=30)
 require(cp.returncode==0);checks=json.loads(cp.stdout)
 require(checks['samples']==FRAMES and checks['reverseChecks']==FRAMES and checks['cornerChecks']==FRAMES*4 and checks['clearanceChecks']==FRAMES*9 and checks['minClear']>=55 and checks['maxRoad']<=55 and checks['minStep']>0)
 return checks
def check_boundaries(src):
 # Inert local/source-only geometrical stress cases; no inbox, browser or product.
 checks=[]
 with tempfile.TemporaryDirectory() as td:
  tmp=Path(td)
  for st,en,a in BOUNDARIES:
   p={'motor':MOTOR,'tipo':'prova','fps':60,'parametros':{'inicio_y':st,'fim_y':en,'rampa_frames':a,'origem':'escola','destino':'praca'}}
   x={'schema':2,'destino':'github-public-review','operacao':'check','pedido':{'schema':1,'id':'unit-map-boundary','peca':'unit-map-boundary','motor':MOTOR,'modo':'prova'},'peca':p,'origem_sha256':digest(canonical(p))}
   _,stage=build(x,src)
   story=tmp/'story.js';brief=tmp/'brief.json';story.write_bytes(stage['story.js']);brief.write_bytes(stage['brief.json'])
   checks.append(check_states(story,brief))
 require(len(checks)==len(BOUNDARIES))
 return checks
def check_kit(kit,archive,stage,receipt):
 r=json.loads(receipt.read_bytes());require(stage.is_dir() and not stage.is_symlink());actual={}
 for p in stage.iterdir():
  require(p.is_file() and not p.is_symlink());actual[p.name]=p.read_bytes()
 x,e=check_bundle(r,actual,original(ROOT));native=verify_pinned_kit(kit,archive,LOCK,PIN,STYLE+'story.js')
 for key in ('pin','chip'):
  helper=next(l.strip() for l in native.splitlines() if l.startswith('  const '+key+' = '));require(helper in actual['story.js'].decode())
 checks=check_states(stage/'story.js',stage/'brief.json')
 # After verifying the actual checkout/lock, re-evaluate the closed geometry
 # boundary cases with the same pinned source and original native state check.
 if kit:
  cases=check_boundaries(original(ROOT));checks['boundary_cases']=len(cases)
 checks.update(config_sha256=r['config_sha256'],source_sha256=r['sha256_fonte_adaptada'],origin_sha256=r['origem_sha256_declarado'])
 if kit:materialize_kit(kit,actual['story.js'],actual['brief.json'])
 r.update(estado='state_checked',check_nativo_estados=checks,kit_lock='PASS',kit_checkout=bool(kit),render_executado=False)
 receipt.write_bytes(canonical(r));return checks
def main():
 ap=argparse.ArgumentParser();g=ap.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path)
 ap.add_argument('--stage',type=Path,required=True);ap.add_argument('--receipt',type=Path,required=True);a=ap.parse_args()
 try:print(json.dumps(check_kit(a.kit,a.archive,a.stage,a.receipt)))
 except (ValueError,TypeError,KeyError,AttributeError,RecursionError,OSError,zipfile.BadZipFile,subprocess.CalledProcessError,subprocess.TimeoutExpired,StopIteration):
  print('CHECK BLOQUEADO (sem payload)',file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()

