"""Closed PS1 technical fixture; no freely interpreted text, assets or executable input."""
import hashlib,json,re
PROFILE_ID="hinge-grip-physical-review-v1"
PROFILE_SHA="6bae50b66db02ace8df6f023347442605b269ed193ff13728e3b16711e202820"
PHYSICS_PROFILE={"id":PROFILE_ID,"sha256":PROFILE_SHA,"style_id":"reel-skills-ps1-lowpoly"}
def canon(x):return (json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n').encode()
def sha(x):return hashlib.sha256(x).hexdigest()
def req(ok): 
 if not ok:raise ValueError('Closed PS1 fixture contract')
def is_fixture(x):
 r=x.get('pedido',{})
 return r.get('motor')=='low-poly-ps1' and r.get('modo')=='prova'
def validate_fixture(x):
 p=x['peca'];fields={'motor','tipo','fixture','fps','total_frames','planos'};req(set(p) in (fields,fields|{'physics_profile'}) and p.get('physics_profile',PROFILE_ID)==PROFILE_ID and p['motor']=='low-poly-ps1' and p['tipo']=='prova' and p['fixture']=='hinge-grip-v1')
 req(type(p['fps']) is int and p['fps']==30 and type(p['total_frames']) is int and p['total_frames']==180)
 req(isinstance(p['planos'],list) and len(p['planos'])==1)
 s=p['planos'][0];req(isinstance(s,dict) and set(s)=={'id','frames','acao','fundo','camera','rig','palette'})
 req(isinstance(s['id'],str) and bool(re.fullmatch(r'[a-z][a-z0-9_-]{0,45}',s['id'])) and x.get('plano_id')==s['id'])
 req(type(s['frames']) is int and s['frames']==180 and s['acao']=='open-and-hold' and s['fundo']=='atelier' and s['camera']=='medium-dolly' and s['rig']=='mannequin' and s['palette'] in ('sage-terracotta','indigo-ivory'))
 req(x['operacao'] in ('validar','check','render') and x.get('origem_sha256')==sha(canon(p)))
 return s
def manifest(x):
 s=validate_fixture(x);interval={'start_frame':0,'frames':180,'shot_id':s['id']}
 return {'schema':'nz-ps1-fixture-manifest/1','fixture':'hinge-grip-v1','palette':s['palette'],'origem_sha256':x['origem_sha256'],'render_interval':interval,'native_interval':{'start_frame':0,'end_exclusive':360,'fps':60},'native_frames':360,'source_fps':30,'physics_profile':PHYSICS_PROFILE}
def receipt_fields(x):
 m=manifest(x)
 return {'estado':'validating','fixture':'hinge-grip-v1','frames':180,'fps':30,'native_frames':360,'native_fps':60,'render_interval':m['render_interval'],'native_interval':m['native_interval'],'manifest_sha256':sha(canon(m)),'interval_sha256':sha(canon(m['render_interval'])),'physics_profile':PHYSICS_PROFILE,'physics_status':'pending_preflight','originalidade':'FIXTURE_TECNICA_GENERICA','rendered':False,'audio':'mudo','publicacao':False,'qa_artistico':'PENDENTE'}
