"""Source-only closed neutral paper multi-shot adapter. Never authorizes a render."""
import hashlib,json,math,re,subprocess,os
from pathlib import Path
REPO=Path(__file__).resolve().parents[1]
REL=Path("engines/reel/paper-multishot-gateway")
ROOT=REPO/REL
MOTOR='reel-recorte-papel';PROFILE='paper-object-multishot-v1';PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079'
GENERIC_SHA='d6f7a8e6d40f0c6bde398128bc64e9af1fccc7eb222dc5bfe38a577dc2031676';PRIMITIVES_SHA='bf563b998876d1f79b340975194da8dbbcd0d336ba52eed140f23c8a1d2d50de'
SLUG=re.compile('[a-z][a-z0-9_-]{0,45}\\Z');KIND_SIZES={'star':{32,40,48},'mail':{25,30,35,40},'bird':{25,30,35,40}};LANES=[(80,360),(420,680)];ARC=4*2*16/27
def need(ok,msg='Closed paper multi-shot contract rejected'):
 if not ok:raise ValueError(msg)
def fields(x,k):need(type(x)is dict and set(x)==set(k))
def digest(b):return hashlib.sha256(b).hexdigest()
def canonical(x):return (json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n').encode()
def unique(pairs):
 d={}
 for k,v in pairs:need(k not in d);d[k]=v
 return d
def radius(a):return a['size']+25 if a['kind']=='star' else (250 if a['kind']=='bird' else 230)*a['size']/100+25
def validate_piece(p):
 fields(p,('motor','tipo','perfil','tema','fps','total_frames','atores','planos'))
 need(p['motor']==MOTOR and p['tipo']=='episodio-autonomia' and p['perfil']==PROFILE and p['tema']=='composicao-neutra' and type(p['fps'])is int and p['fps']==30 and type(p['total_frames'])is int and 1800<=p['total_frames']<=2700)
 a=p['atores'];need(type(a)is list and len(a)==2)
 for i,v in enumerate(a):
  fields(v,('id','kind','size'));need(v['id']==('a','b')[i] and type(v['kind'])is str and v['kind'] in KIND_SIZES and type(v['size'])is int and v['size'] in KIND_SIZES[v['kind']])
 shots=p['planos'];need(type(shots)is list and 8<=len(shots)<=18);last=None;total=0
 for j,s in enumerate(shots,1):
  fields(s,('id','frames','fundo','poses'));need(type(s['id'])is int and s['id']==j and type(s['frames'])is int and 90<=s['frames']<=240 and s['frames']%30==0 and s['fundo'] in ('mesa','noite'))
  v=s['poses'];need(type(v)is list and len(v)==2)
  for i,row in enumerate(v):
   fields(row,('id','de','para'));need(row['id']==a[i]['id']);r=radius(a[i]);L,H=LANES[i]
   for z in (row['de'],row['para']):
    need(type(z)is list and len(z)==4 and all(type(k)is int for k in z));x,y,ang,fold=z
    need(L+r+ARC<=x<=H-r-ARC and 190+r<=y<=1000-r and -45<=ang<=45)
    need((a[i]['kind']=='mail' and 0<=fold<=100) or (a[i]['kind']!='mail' and fold==0))
   need(last is None or row['de']==last[i]['para'],'discontinuous pose')
   need(220<=math.dist(row['de'][:2],row['para'][:2])<=600,'both visible actor paths must move genuinely each shot')
  xmax=max(v[0][k][0] for k in ('de','para'));xmin=min(v[1][k][0] for k in ('de','para'))
  need(xmin-xmax-2*ARC-radius(a[0])-radius(a[1])>=6,'continuous separation blocked')
  total+=s['frames'];last=v
 need(total==p['total_frames']);return p
def decode(raw):
 need(type(raw)is bytes and 0<len(raw)<=32768)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=lambda _:need(False))
 fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'));need(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in ('validar','check','render'))
 q=x['pedido'];fields(q,('schema','id','motor','peca','modo'));need(type(q['schema'])is int and q['schema']==1 and q['motor']==MOTOR and q['modo']=='episodio-autonomia' and all(type(q[k])is str and SLUG.fullmatch(q[k]) and q[k]!='ambas' for k in ('id','peca')))
 p=validate_piece(x['peca']);need(type(x['origem_sha256'])is str and digest(canonical(p))==x['origem_sha256']);return x
def motion_signature(p):
 # No background or duration in originality signature: mere recolor/re-time does not make a new trajectory.
 return digest(canonical({'actors':p['atores'],'poses':[s['poses'] for s in p['planos']]}))
def history_gate(x,previous):
 x=decode(canonical(x));r=x['pedido'];h=x['origem_sha256'];sig=motion_signature(x['peca'])
 for o in previous:
  q=o['pedido'];oh=digest(canonical(o['peca']));need(q['id']!=r['id'],'duplicate id')
  if q['peca']==r['peca'] or oh==h:
   need(q['peca']==r['peca'] and oh==h and o.get('origem_sha256')==h,'renamed/reused content')
   need((o['operacao'],x['operacao']) in {('validar','check'),('validar','render'),('check','render')},'repeat/non-monotone operation')
  if q['motor']==MOTOR and o['peca'].get('perfil')==PROFILE and oh!=h:need(motion_signature(o['peca'])!=sig,'same choreography relabeled/retimed')
 return h
def short_ease(u,n):
 e=8/n
 return u*u/(2*e*(1-e)) if u<e else 1-(1-u)**2/(2*e*(1-e)) if u>1-e else (u-e/2)/(1-e)
def pose_at(p,j,t):
 s=p['planos'][j];n=s['frames'];u=max(0,min(1,t/n));q=short_ease(u,n);a=u*n;b=n-a
 out=[]
 for i,row in enumerate(s['poses']):
  sg=lambda k:1 if (k+i)%2 else -1
  dx=sg(j)*2*a*(1-a/16)**2 if j>0 and a<16 else -sg(j+1)*2*b*(1-b/16)**2 if j<len(p['planos'])-1 and b<16 else 0
  out.append([x+(y-x)*q+(dx if k==0 else 0) for k,(x,y) in enumerate(zip(row['de'],row['para']))])
 return out
def analytic(p):
 p=validate_piece(p);a=p['atores'];r=list(map(radius,a));prev=vel=None;half=0;pose_unique=set();mind=1e9;vmax=amax=0;tan=0;continuous=1e9
 for j,s in enumerate(p['planos']):
  n=s['frames'];v=s['poses'];need(pose_at(p,j,0)==[x['de'] for x in v] and pose_at(p,j,n)==[x['para'] for x in v])
  continuous=min(continuous,min(v[1][k][0] for k in ('de','para'))-max(v[0][k][0] for k in ('de','para'))-2*ARC-sum(r))
  if j+1<len(p['planos']):
   z=pose_at(p,j,n);zz=pose_at(p,j+1,0);need(z==zz);eps=1e-5
   l=pose_at(p,j,n-eps);rr=pose_at(p,j+1,eps)
   tan=max(tan,max(abs((x-y)/eps-(w-x)/eps) for q,m,k in zip(z,l,rr) for x,y,w in zip(q,m,k)))
  for i in range(n*2):
   half+=1;z=pose_at(p,j,i/2);xy=[q[:2] for q in z]
   if i%2==0:pose_unique.add(tuple(round(v,6) for a0 in z for v in a0))
   for k,q in enumerate(z):
    L,H=LANES[k];need(L+r[k]<=q[0]<=H-r[k] and 190+r[k]<=q[1]<=1000-r[k] and -45<=q[2]<=45 and 0<=q[3]<=100)
   mind=min(mind,math.dist(*xy)-sum(r))
   if prev:
    new=[[(x-y)*2 for x,y in zip(q,k)] for q,k in zip(xy,prev)];vmax=max(vmax,max(math.hypot(*w) for w in new))
    if vel:amax=max(amax,max(2*math.dist(w,v) for w,v in zip(new,vel)))
    vel=new
   prev=xy
 need(half==p['total_frames']*2 and len(pose_unique)==p['total_frames'] and mind>=6 and continuous>=6 and tan<.001 and vmax<=6 and amax<=1.2)
 return {'half_frames':half,'analytic_pose_unique':len(pose_unique),'min_clearance':mind,'continuous_gap':continuous,'tangent_error':tan,'max_speed':vmax,'max_accel':amax,'joins':len(p['planos'])-1}
def sample(which,op='render'):
 need(which in ('a','b'))
 if which=='a':
  actors=[{'id':'a','kind':'mail','size':35},{'id':'b','kind':'star','size':48}];n=10;dur=180
  y1=[340,730,410,790,340,700,390,750,350,720,340];y2=[760,360,730,350,700,390,760,400,740,350,760]
  x1=[220,212,225,215,222,212,225,219,214,225,220];x2=[550,525,562,540,554,527,565,540,560,530,550]
 else:
  actors=[{'id':'a','kind':'bird','size':30},{'id':'b','kind':'mail','size':30}];n=12;dur=150
  y1=[740,370,700,330,760,410,780,340,690,380,760,400,720];y2=[325,690,365,740,350,710,375,780,430,750,390,720,345]
  x1=[218,235,215,230,210,236,215,225,210,236,214,230,218];x2=[550,532,570,545,565,525,550,570,530,562,540,569,550]
 ys=[y1,y2];xs=[x1,x2];ends=[]
 for i,a in enumerate(actors):
  ends.append([[xs[i][k],ys[i][k],((k*(17 if which=='a' else 23)+i*13)%73)-36,((k*37+i*19)%101) if a['kind']=='mail' else 0] for k in range(n+1)])
 shots=[{'id':j+1,'frames':dur,'fundo':'mesa' if ((j<5) if which=='a' else (j%4<2)) else 'noite','poses':[{'id':a['id'],'de':ends[i][j],'para':ends[i][j+1]} for i,a in enumerate(actors)]} for j in range(n)]
 p={'motor':MOTOR,'tipo':'episodio-autonomia','perfil':PROFILE,'tema':'composicao-neutra','fps':30,'total_frames':1800,'atores':actors,'planos':shots}
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':'neutral-'+which+'-'+op,'motor':MOTOR,'peca':'neutral-'+which,'modo':'episodio-autonomia'},'peca':p,'origem_sha256':digest(canonical(p))}
def verified_helpers(root):
 lock_bytes=(root/'runtime-lock.json').read_bytes();need(digest(lock_bytes)=='0ebb33bbc91e0eb539cc17f30df76d3dd7861958d4f15e0b6599bd8e5abe8023');lock=json.loads(lock_bytes);need(lock['pin']==PIN and len(lock['files'])==11)
 h=(root/'native-helpers.js.txt').read_bytes();need(digest(h)=='73b9f82f764e49aeebb6b23fb77ce38fba18078b856c0021ab665e9d791fa2ac')
 prim=(root/'paper-primitives.js.txt').read_bytes();need(digest(prim)==PRIMITIVES_SHA)
 need(digest((root/'LICENSE-MIT.txt').read_bytes())==lock['files']['LICENSE'])
 return h.decode()+prim.decode(),lock
def verify_kit(kit,root=ROOT):
 _,lock=verified_helpers(root);need(kit.is_dir() and subprocess.check_output(['git','-C',str(kit),'rev-parse','HEAD'],text=True).strip()==PIN)
 files={}
 for n,h in lock['files'].items():
  p=kit/n;need(p.is_file() and not p.is_symlink());b=p.read_bytes();need(digest(b)==h);files[n]=b
 expected=set(lock['files']);nz=kit/'nz'
 if nz.exists():expected|={'nz/index.html','nz/context.js','nz/brief.js','nz/story.js','nz/LICENSE'}
 actual={str(p.relative_to(kit)) for p in kit.rglob('*') if p.is_file() and '.git' not in p.relative_to(kit).parts};need(actual==expected,'kit file set differs')
 native=files['styles/paper-and-print/cut-paper/story.js'].decode();lines=[]
 for key in ('sheet','cut','hill','cloud'):
  matches=[l for l in native.splitlines() if l.startswith('  const '+key+' = ')];need(len(matches)==1 and matches[0].endswith(';'));lines+=matches
 need(('\n'.join(lines)+'\n').encode()==(root/'native-helpers.js.txt').read_bytes(),'source helpers differ')
 return files
def derive_brief(p,h):
 rows=[];beats=[];cur=0
 for s in p['planos']:
  # Derived neutral technical caption, not client-authored prose.
  words=['Formas','em','movimento'];caption=' '.join(words);t=cur/30;seconds=s['frames']/30
  rows.append({'id':s['id'],'start_frame':cur,'frames':s['frames'],'end_frame_exclusive':cur+s['frames'],'texto':caption,'destaque':2})
  beats.append({'id':s['id'],'line':caption,'seconds':seconds,'words':[{'word':w,'key':j==2,'start':t+seconds*.5*j/3,'end':t+seconds*.5*(j+1)/3} for j,w in enumerate(words)]});cur+=s['frames']
 return {'id':'nz-paper-neutral','size':[720,1280],'title':'Composição de formas','fps':30,'duration':cur/30,'beats':beats,'data':{'profile':PROFILE,'fps':30,'total_frames':cur,'actors':p['atores'],'shots':p['planos'],'piece_sha256':h}},rows
def prepare(x,root=ROOT):
 x=decode(canonical(x));p=x['peca'];h=x['origem_sha256'];q=analytic(p);helper,lock=verified_helpers(root);need(digest((root/'scene-adapter.js').read_bytes())=='c3ba857b75a5f1ca0d8002d8b736dd6b7b4bda24f53aa4e199234f2750b6db30');brief,rows=derive_brief(p,h)
 source=('(()=>{\n'+helper+'\n'+(root/'scene-adapter.js').read_text()+'\n})();\n').encode()
 need(source.count(b'RS.define(')==1 and not re.search(rb'\beval\s*\(|\bnew\s+Function\b|\bfetch\s*\(|\bimport\s*\(',source) and b'gardenShots' not in source and b'function moon(' not in source)
 n=p['total_frames'];chunks=[]
 for row in rows:
  start=row['start_frame'];end=row['end_frame_exclusive'];w=list(range(max(0,start-2),start))+list(range(end,min(n,end+2)))
  c={'id':f"part-{row['id']:02d}",'start_frame':start,'frames':row['frames'],'end_frame_exclusive':end,'witnesses':w};c['sha256']=digest(canonical(c));chunks.append(c)
 manifest={'schema':1,'profile':PROFILE,'piece_sha256':h,'source_sha256':digest(source),'brief_sha256':digest(canonical(brief)),'runtime_pin':PIN,'fps':30,'frames':n,'full_stage':True,'chunks':chunks,'strict_gates':{'native_unique':n,'decoded_unique':n,'freeze_d':.5,'freeze_noise_db':-50,'black_d':.15,'black_pix_th':.10,'black_pic_th':.98,'color':'BT709 TV','audio':'mudo','roi_required_each_actor':True,'reverse_seeks':10,'continuity_witnesses':True,'qa_artistico':'PENDENTE'}}
 r={**x['pedido'],'envelope_schema':2,'operacao':x['operacao'],'sha256_peca_canonica':h,'source_pin':PIN,'render_interval':{'start_frame':0,'frames':n,'shot_id':None} if x['operacao']=='render' else None,'estado':'full_candidate_prepared_not_rendered' if x['operacao']=='render' else 'candidate_validated' if x['operacao']=='validar' else 'candidate_source_checked','motor':MOTOR,'perfil':PROFILE,'frames':n,'fps':30,'layout':[720,1280],'origem_sha256_declarado':h,'source_sha256':digest(source),'brief_sha256':digest(canonical(brief)),'motion_sha256':motion_signature(p),'runtime_pin':PIN,'kit_lock_sha256':digest(canonical(lock)),'manifest_sha256':digest(canonical(manifest)),'planos':rows,**q,'can_export':False,'publicacao':False,'render_executado':False,'qa_tecnico':'PENDENTE_BROWSER_E_DECODE','qa_artistico':'PENDENTE','master':False}
 return r,{'envelope.json':canonical(x),'story.js':source,'brief.json':canonical(brief),'brief.js':('globalThis.STORY='+json.dumps(brief,ensure_ascii=False)+';\n').encode(),'manifest.json':canonical(manifest)}
def authorize_render_from_source_only(_):
 raise ValueError('Native runner/decoded/QA authorization not implemented in source-only candidate')

def verify_manifest(x,manifest,root=ROOT):
 # No supplied interval, even if resealed or with a matching SHA field. Re-derive everything.
 _,b=prepare(x,root);need(canonical(manifest)==b['manifest.json'],'manifest or gate tampered');return True
def select_chunk(x,manifest,chunk_id,root=ROOT):
 verify_manifest(x,manifest,root);need(type(chunk_id)is str and re.fullmatch(r'part-[0-9]{2}',chunk_id));a=[c for c in manifest['chunks'] if c['id']==chunk_id];need(len(a)==1);return a[0]

def is_profile(x):
 return type(x)is dict and type(x.get('pedido'))is dict and type(x.get('peca'))is dict and x['pedido'].get('motor')==MOTOR and x['peca'].get('perfil')==PROFILE

def stage(x,root,out):
 r,b=prepare(x,Path(root)/REL);r['stage_hashes']={k:digest(v) for k,v in b.items()}
 if x['operacao']!='validar':
  d=Path(out).parent/'paper-multishot-stage';d.mkdir(exist_ok=False)
  for k,v in b.items():(d/k).write_bytes(v)
 return r
