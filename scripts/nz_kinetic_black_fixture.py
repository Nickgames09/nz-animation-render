"""Sixth narrow data-only Reel route; recovered Kinetic Black artwork, MIT runtime."""
import argparse,json,sys,zipfile,subprocess
from pathlib import Path
from nz_bar_race_fixture import ROOT,PIN,LOCK as BAR_LOCK,SLUG,SHA,OPS,require,fields,unique,const,canonical,digest,verify_pinned_kit,materialize_kit
from nz_kinetic_data import STYLE as MOTOR,materialize,parse
SOURCE_SHA='783bc9c55192d504b0bbf28e58168c66e83bafb23fbde703d5844af06c5f37eb'
STYLE='styles/data-and-charts/kinetic-black/'
REL='engines/reel/kinetic-black-gateway/'
LOCK={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
LOCK.update({STYLE+'SKILL.md':'fcc8e49db675c0552dbc333c407bee977b6f247c584b72677738a5698521963f',STYLE+'story.js':'aa9603fbebd33029b68a4d7dc243834de06af6d3c2465d74d4b7157ae2e1b62a'})
FRAMES=540
READY='kinetic_ready'
def decode(raw,stem=None):
 require(type(raw) is bytes and 1<=len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=const)
 fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema']) is int and x['schema']==2 and x['destino']=='github-public-review' and type(x['operacao']) is str and x['operacao'] in OPS)
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));fields(p,('motor','tipo','fps','parametros'))
 require(type(r['schema']) is int and r['schema']==1 and type(r['motor']) is str and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k]) is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(type(stem) is str and stem==r['id'])
 require(type(p['motor']) is str and p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps']) is int and p['fps']==60)
 parse(canonical({'schema':1,'style':MOTOR,'params':p['parametros']}))
 h=x['origem_sha256'];require(type(h) is str and SHA.fullmatch(h) and h==digest(canonical(p)))
 return x
def internal_config(x):
 return canonical({'schema':1,'style':MOTOR,'params':x['peca']['parametros']})
def plan(x):
 # Exact historical three-beat plan: no client text, duration, cadence or assets.
 brief={'title':'O peso da palavra','duration':9,'fps':60,'beats':[{'t':i*3,'seconds':3,'line':'','words':[]} for i in range(3)]}
 shots=[{'id':id,'start_frame':i*180,'frames':180} for i,id in enumerate(('soltura','movimento','amortece'))]
 return brief,shots
def build(x,original):
 x=decode(canonical(x));cfg,src,meta=materialize(internal_config(x),original)
 brief,shots=plan(x);op=x['operacao'];r=x['pedido']
 files={'request.json':canonical(x),'config.json':cfg,'brief.json':canonical(brief),'story.js':src}
 rec={**r,'envelope_schema':2,'operacao':op,'estado':'validated' if op=='validar' else READY,
 'sha256_peca_canonica':digest(canonical(x['peca'])),'origem_sha256_declarado':x['origem_sha256'],
 'sha256_fonte_historica':SOURCE_SHA,'sha256_fonte_adaptada':meta['scene_sha256'],'sha256_brief_canonica':digest(files['brief.json']),
 'config_sha256':meta['config_sha256'],'parametros_normalizados':parse(cfg)['params'],'sha256_envelope_canonico':digest(files['request.json']),
 'stage_hashes':{k:digest(v) for k,v in files.items()},'source_pin':PIN,'layout':[720,1280],'fps':60,'frames':FRAMES,'planos':shots,
 'render_interval':{'start_frame':0,'frames':FRAMES,'shot_id':None} if op=='render' else None,
 'originalidade':'IDENTIDADE_E_HASH_APENAS_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return rec,files
def original(root):
 p=root/REL/'scene-original.js';require(p.is_file() and not p.is_symlink());b=p.read_bytes();require(digest(b)==SOURCE_SHA);return b
def stage(x,root,out):
 rec,files=build(x,original(root))
 if x['operacao']!='validar':
  d=out.parent/'kinetic-black-stage';d.mkdir(exist_ok=False)
  for name,b in files.items():(d/name).write_bytes(b)
 return rec
def check_bundle(rec,actual,src):
 require(type(actual) is dict and set(actual)=={'request.json','config.json','brief.json','story.js'})
 x=decode(actual['request.json']);e,f=build(x,src)
 require(e['estado']==READY and rec['estado']==READY and all(rec.get(k)==v for k,v in e.items()) and actual==f)
 return x,e
def check_kit(kit,archive,stage,receipt):
 r=json.loads(receipt.read_bytes());require(stage.is_dir() and not stage.is_symlink())
 actual={}
 for p in stage.iterdir():
  require(p.is_file() and not p.is_symlink());actual[p.name]=p.read_bytes()
 x,e=check_bundle(r,actual,original(ROOT))
 verify_pinned_kit(kit,archive,LOCK,PIN,STYLE+'story.js')
 cp=subprocess.run(['node',str(ROOT/REL/'check.cjs'),str(stage/'story.js'),str(stage/'config.json')],capture_output=True,text=True,timeout=15)
 require(cp.returncode==0);checks=json.loads(cp.stdout);require(checks['samples']==FRAMES and checks['params']==r['parametros_normalizados'])
 checks.update(config_sha256=r['config_sha256'],source_sha256=r['sha256_fonte_adaptada'],origin_sha256=r['origem_sha256_declarado'])
 if kit:materialize_kit(kit,actual['story.js'],actual['brief.json'])
 r.update(estado='state_checked',check_nativo_estados=checks,kit_lock='PASS',kit_checkout=bool(kit),render_executado=False)
 receipt.write_bytes(canonical(r));return checks
def main():
 ap=argparse.ArgumentParser();g=ap.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path)
 ap.add_argument('--stage',type=Path,required=True);ap.add_argument('--receipt',type=Path,required=True);a=ap.parse_args()
 try:print(json.dumps(check_kit(a.kit,a.archive,a.stage,a.receipt)))
 except (ValueError,TypeError,KeyError,AttributeError,RecursionError,OSError,zipfile.BadZipFile,subprocess.CalledProcessError,subprocess.TimeoutExpired):
  print('CHECK BLOQUEADO (sem payload)',file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()
