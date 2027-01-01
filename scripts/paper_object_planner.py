"""Code-only candidate for a new closed paper-object episode grammar; not a renderer.
Do not route existing Geo lunar requests here. All data is synthetic/public.
"""
import hashlib,json,math,re
from itertools import combinations
MOTOR='reel-recorte-papel'
PROFILE='paper-object-stage-v1'
SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z')
SHA=re.compile(r'[0-9a-f]{64}\Z')
KIND_SIZES={'star':{32,40,48},'mail':{25,30,35,40},'bird':{25,30,35,40}}
BACKGROUNDS={'mesa','noite'}
IDS=['a','b','c']
OPS={'validar','check','piloto','render'}
def need(ok):
 if not ok:raise ValueError('Contrato papel paramétrico fora do perfil')
def fields(x,keys):need(type(x)is dict and set(x)==set(keys))
def canonical(x):return (json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n').encode('utf8')
def digest(b):return hashlib.sha256(b).hexdigest()
def unique(pairs):
 d={}
 for k,v in pairs:need(k not in d);d[k]=v
 return d
def const(_):raise ValueError('Constante JSON inválida')
def envelope_radius(actor):
 # Conservative AABB-independent sphere, includes cut/shadow margin.
 return actor['size']+25 if actor['kind']=='star' else (250 if actor['kind']=='bird' else 230)*actor['size']/100+25
def pose(v,actor):
 need(type(v)is list and len(v)==4 and all(type(z)is int for z in v))
 x,y,angle,fold=v;r=envelope_radius(actor)
 need(20+r<=x<=700-r and 190+r<=y<=1000-r and -45<=angle<=45)
 need((actor['kind']=='mail' and 0<=fold<=100) or (actor['kind']!='mail' and fold==0))
 return v
def clearance(a0,a1,b0,b1):
 # Relative positions share the same bounded easing parameter q in [0,1].
 dx,dy=a0[0]-b0[0],a0[1]-b0[1];vx=(a1[0]-b1[0])-dx;vy=(a1[1]-b1[1])-dy
 den=vx*vx+vy*vy;q=max(0,min(1,-(dx*vx+dy*vy)/den)) if den else 0
 return math.hypot(dx+q*vx,dy+q*vy)
def validate_piece(p):
 fields(p,('motor','tipo','perfil','tema','fps','total_frames','atores','planos'))
 need(p['motor']==MOTOR and p['tipo']=='episodio-autonomia' and p['perfil']==PROFILE and p['tema']=='composicao-ficticia' and type(p['fps'])is int and p['fps']==30 and type(p['total_frames'])is int and 1800<=p['total_frames']<=3600)
 actors=p['atores'];need(type(actors)is list and 1<=len(actors)<=3)
 for i,a in enumerate(actors):
  fields(a,('id','kind','size'));need(a['id']==IDS[i] and a['kind'] in KIND_SIZES and type(a['size'])is int and a['size'] in KIND_SIZES[a['kind']])
 shots=p['planos'];need(type(shots)is list and 6<=len(shots)<=60)
 last=None;total=0
 for j,shot in enumerate(shots,1):
  fields(shot,('id','frames','fundo','poses'));need(type(shot['id'])is int and shot['id']==j and type(shot['frames'])is int and 60<=shot['frames']<=300 and shot['fundo'] in BACKGROUNDS)
  arr=shot['poses'];need(type(arr)is list and len(arr)==len(actors));moving=False
  for i,(a,row) in enumerate(zip(actors,arr)):
   fields(row,('id','de','para'));need(row['id']==a['id'])
   x,y=pose(row['de'],a),pose(row['para'],a)
   if last is not None:need(x==last[i]['para'])
   moving|=math.hypot(y[0]-x[0],y[1]-x[1])>=120 or abs(y[2]-x[2])>=40 or abs(y[3]-x[3])>=45
  need(moving)
  for i,k in combinations(range(len(actors)),2):
   a,b=arr[i],arr[k]
   need(clearance(a['de'],a['para'],b['de'],b['para'])>=envelope_radius(actors[i])+envelope_radius(actors[k])+6)
  last=arr;total+=shot['frames']
 need(total==p['total_frames']);return p
def decode(raw):
 need(type(raw)is bytes and len(raw)<=32768)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=const)
 need(type(x)is dict)
 keys={'schema','destino','operacao','origem_sha256','pedido','peca'}
 if x.get('operacao')=='piloto':keys.add('plano_id')
 fields(x,keys);need(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in OPS)
 r=x['pedido'];fields(r,('schema','id','modo','motor','peca'))
 need(type(r['schema'])is int and r['schema']==1 and r['modo']=='episodio-autonomia' and r['motor']==MOTOR)
 need(all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 p=validate_piece(x['peca']);h=x['origem_sha256'];need(type(h)is str and SHA.fullmatch(h) and h==digest(canonical(p)))
 if x['operacao']=='piloto':need(type(x['plano_id'])is int and 1<=x['plano_id']<=len(p['planos']))
 return x
def history_gate(x,previous):
 # Route-specific addendum; integrate after unified existing global cross-motor gate.
 r=x['pedido'];h=digest(canonical(x['peca']));same=[]
 for old in previous:
  q=old['pedido'];oldh=digest(canonical(old['peca']));need(q['id']!=r['id'])
  if q['peca']==r['peca'] or oldh==h:
   need(q['peca']==r['peca'] and oldh==h and old.get('origem_sha256')==x['origem_sha256'])
   same.append(old)
   if x['operacao']=='piloto':need(old['operacao'] in {'validar','check','piloto'} and not(old['operacao']=='piloto' and old.get('plano_id')==x['plano_id']))
   else:need((old['operacao'],x['operacao']) in {('validar','check'),('validar','render'),('check','render')})
 if x['operacao']=='piloto':need(any(old['operacao']=='validar' for old in same))
 return h
def caption(shot):
 # Captions derived from legitimate pose changes, not arbitrary story prose.
 if any(abs(a['para'][3]-a['de'][3])>=45 for a in shot['poses']):return 'A forma se dobra'
 if any(math.hypot(a['para'][0]-a['de'][0],a['para'][1]-a['de'][1])>=120 for a in shot['poses']):return 'Formas em movimento'
 return 'A forma gira'
def schedule(p):
 cursor=0;out=[]
 for s in p['planos']:
  out.append({'id':s['id'],'start_frame':cursor,'frames':s['frames'],'end_frame_exclusive':cursor+s['frames'],'caption':caption(s)})
  cursor+=s['frames']
 return out
def state(p,f):
 need(type(f) in (int,float) and math.isfinite(f) and 0<=f<p['total_frames'])
 sched=schedule(p);row=next(v for v in sched if f<v['end_frame_exclusive']);s=p['planos'][row['id']-1]
 q=max(0,min(1,(f-row['start_frame'])/(row['frames']-1)));q=q*q*(3-2*q)
 actors=[]
 for a,v in zip(p['atores'],s['poses']):
  z=[x+(y-x)*q for x,y in zip(v['de'],v['para'])]
  actors.append({**a,'x':z[0],'y':z[1],'rotation_deg':z[2],'fold':z[3]/100,'envelope':envelope_radius(a)})
 return {'frame':f,'plan':s['id'],'fundo':s['fundo'],'actors':actors}
def plan(x,previous=()):
 p=validate_piece(x['peca']);h=history_gate(x,previous);rows=schedule(p);op=x['operacao'];interval=None;segments=[]
 if op=='piloto':
  s=rows[x['plano_id']-1];interval={'start_frame':s['start_frame'],'frames':s['frames'],'shot_id':s['id']}
  segments=[{'shot_id':s['id'],'start_frame':s['start_frame'],'end_frame_exclusive':s['end_frame_exclusive'],'frames':s['frames'],'shot_frame_offset':0,'shot_start_frame':s['start_frame'],'shot_frames':s['frames']}]
 result={'estado':'blocked_adapter' if op=='render' else 'pilot_candidate_prepared' if op=='piloto' else 'candidate_validated' if op=='validar' else 'candidate_state_plan','perfil':PROFILE,'tipo':p['tipo'],'fps':30,'frames_peca':p['total_frames'],'sha256_peca_canonica':h,'origem_sha256_declarado':x['origem_sha256'],'planos':rows,'render_interval':interval,'segments':segments,'render_executado':False,'publicacao':False,'qa_artistico':'PENDENTE','audio':'mudo','originalidade':'HASH_IDENTIDADE_APENAS_QA_HUMANO_PENDENTE'}
 if interval:result['sha256_intervalo_canonico']=digest(canonical({'piece_sha256':h,'render_interval':interval,'segments':segments}))
 return result
def brief(x,m):
 # Prototype only. Intervals must be exactly derived, not user supplied.
 p=x['peca'];need(m['sha256_peca_canonica']==digest(canonical(p)) and m['render_interval'] is not None)
 s=schedule(p)[x['plano_id']-1]
 need(m['render_interval']=={'start_frame':s['start_frame'],'frames':s['frames'],'shot_id':s['id']})
 need(m['segments']==[{'shot_id':s['id'],'start_frame':s['start_frame'],'end_frame_exclusive':s['end_frame_exclusive'],'frames':s['frames'],'shot_frame_offset':0,'shot_start_frame':s['start_frame'],'shot_frames':s['frames']}])
 words=s['caption'].split();duration=s['frames']/30
 return {'id':'nz-paper-objects','title':'Formas de papel','size':[720,1280],'fps':30,'duration':duration,'beats':[{'id':s['id'],'line':s['caption'],'seconds':duration,'words':[dict(word=w,key=j==len(words)-1,start=.48*duration*j/len(words),end=.48*duration*(j+1)/len(words)) for j,w in enumerate(words)],'global_frame_start':s['start_frame'],'frames':s['frames'],'shot_start_frame':s['start_frame'],'shot_frames':s['frames']}],'data':{'actors':p['atores'],'shot':p['planos'][s['id']-1]}}
