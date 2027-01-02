"""One closed Reel Liminal proof profile. Historical evidence is not current authority."""
import json,hashlib,re
from pathlib import Path
import nz_liminal_neutral as N
MOTOR='reel-skills-liminal-horror';STAGE='liminal-neutral-stage';READY='liminal_neutral_ready'
PROOF='5384847f678e2e49c54f0d945e295f7196977027';PROOF_RUN=53284475075
STORY_SHA='ac90fb0c2548d47676589c3417468df798a740a40b0f264b5b9134801fd97eb2'
RUNTIME_SHA='e9d238d8f46241b55ee163ec5cde8dc3408707f2527e803d9db9792388fff8ca'
SOURCE_HASHES={'LICENSE':'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79','candidate.js':'f642b71eca221ffbda8e01abc975e2d15cf65dfc4696aa3b36ec9bdd725a095b','preflight.cjs':'268fa910adf6d6681e6e31a03a4c66fa5d9ea449284ed45036b5e239346a6aaf','r3-builders.js':'427ae71631732f5b4c17930b4967740c59eb25cc5e69b7da039ab30e9d5f6f78','scene-adapter.js':'899cdb2a113282fc591ead28b3710bc479baf5c84785e2fef178a49aede2c411','seek.js':'7a2b1331afb7bade3b5369ca3fd07061d6817cf8243f72bde4403c35087ed98c'}
PIN=N.PIN;ROOT=Path(__file__).resolve().parents[1];SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z')
PIECE=dict(motor=MOTOR,tipo='prova',fps=60,tema='calibracao-profundidade-neutra',perfil='depth-panel-v1')
def need(q,m='Contrato Liminal rejeitado'):
 if not q:raise ValueError(m)
def canonical(q):return (json.dumps(q,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n').encode()
def digest(b):return hashlib.sha256(b).hexdigest()
def approved_envelope():
 return dict(schema=2,destino='github-public-review',operacao='render',pedido=dict(schema=1,id='unit-liminal-office-proof-20270102',peca='liminal-neutral-depth-panel',motor=MOTOR,modo='prova'),peca=dict(PIECE),origem_sha256=digest(canonical(PIECE)))
def decode(raw):
 need(type(raw)is bytes and 0<len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=N.pairs,parse_constant=lambda _:need(False))
 need(type(x)is dict and set(x)=={'schema','destino','operacao','pedido','peca','origem_sha256'} and type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in ('validar','check','render'))
 r=x['pedido'];need(type(r)is dict and set(r)=={'schema','id','peca','motor','modo'} and type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova' and all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 need(canonical(x['peca'])==canonical(PIECE) and x['origem_sha256']==digest(canonical(PIECE)));return x
def signature(x):decode(canonical(x));return PIECE['perfil']
def source(root):
 d=Path(root)/N.REL
 for k,h in SOURCE_HASHES.items():
  f=d/k;need(f.is_file() and not f.is_symlink() and digest(f.read_bytes())==h,'rendered source changed')
 story=b'function loadCandidate(){\n'+b'\n'.join((d/k).read_bytes() for k in ('r3-builders.js','candidate.js'))+b'\n}\n'+(d/'scene-adapter.js').read_bytes()
 need(digest(story)==STORY_SHA);return story
def bundle(x,root):
 x=decode(canonical(x));return {'request.json':canonical(x),'config.json':canonical(N.CONFIG),'story.js':source(root)}
def stage(x,root,out):
 x=decode(canonical(x));f=bundle(x,root);op=x['operacao'];r=dict(**x['pedido'],envelope_schema=2,operacao=op,estado='validated' if op=='validar' else READY,proof_only=True,isolated_only=True,can_export=False,source_proof_commit=PROOF,source_proof_run=PROOF_RUN,source_pin=PIN,source_hashes=SOURCE_HASHES,sha256_peca_canonica=x['origem_sha256'],origem_sha256_declarado=x['origem_sha256'],envelope_sha256=digest(f['request.json']),sha256_fonte_adaptada=STORY_SHA,stage_hashes={k:digest(v) for k,v in f.items()},fps=60,frames=540,layout=[720,1280],duration=9,planos=[dict(id='calibracao',start_frame=0,frames=540,texto='',destaque=None)],render_interval={'start_frame':0,'frames':540,'shot_id':None} if op=='render' else None,qa_artistico='PENDENTE',qa_tecnico='PENDENTE',publicacao=False,render_executado=False,audio='mudo',originalidade='REGRESSAO_NEUTRA_MESMO_PERFIL_NAO_INEDITA')
 if op!='validar':
  dest=Path(out).parent/STAGE;dest.mkdir()
  for k,v in f.items():(dest/k).write_bytes(v)
 return r
def verify_stage(r,d,root):
 need(d.is_dir() and not d.is_symlink() and set(p.name for p in d.iterdir())=={'request.json','config.json','story.js'})
 f={k:p.read_bytes() for k in ('request.json','config.json','story.js') if (p:=d/k).is_file() and not p.is_symlink()}
 need(set(f)=={'request.json','config.json','story.js'});x=decode(f['request.json']);need(f==bundle(x,root))
 for k,v in x['pedido'].items():need(r.get(k)==v)
 need(r['operacao']==x['operacao'] and r['envelope_sha256']==digest(f['request.json']) and r['sha256_peca_canonica']==r['origem_sha256_declarado']==x['origem_sha256'] and r['stage_hashes']=={k:digest(v) for k,v in f.items()} and r['source_hashes']==SOURCE_HASHES and r['sha256_fonte_adaptada']==STORY_SHA)
 need(r.get('source_proof_run')==PROOF_RUN and r.get('source_proof_commit')==PROOF and r.get('source_pin')==PIN and r.get('proof_only') is True and r.get('isolated_only') is True and r.get('can_export') is False and r.get('publicacao') is False)
 return x
def authorize_dispatch(r):
 need(r.get('operacao')=='render','only exact isolated render runs real check and export; check source-only')
 identity=N.runner_identity();x=verify_stage(r,ROOT/STAGE,ROOT)
 need(x==approved_envelope() and r.get('git_commit')==identity['commit'] and r.get('request_sha256')==identity['raw_sha256'])
 edit=ROOT/'gateway-out/edicao';need(edit.is_dir() and not edit.is_symlink() and set(p.name for p in edit.iterdir())=={'peca.json','montagem.json','parecer.json'})
 need(r.get('edicao')=={p.name:digest(p.read_bytes()) for p in edit.iterdir() if p.is_file() and not p.is_symlink()})
 return identity
def physical_receipt(r):
 identity=authorize_dispatch(r);p=N.OUT/'receipt.json';need(p.is_file() and not p.is_symlink());q=json.loads(p.read_bytes())
 need(q.get('state') in ('native_checked_no_export','isolated_proof_review_ready') and q.get('identity')==identity and q.get('request_sha256')==identity['raw_sha256'] and q.get('internal_calibration_request_sha256')=='4525af466b5290a77b499787bcaec99804c5774e6c13c440061634294ea1b6dc' and q.get('envelope_sha256')==r['envelope_sha256'] and q.get('source_hashes')==SOURCE_HASHES and q.get('source_pin')==PIN and q.get('runtime_sha256')==RUNTIME_SHA and q.get('stage_hashes')=={'brief.js':'f7520641b82814d2afee73fa866945575b8da57344f8b8708b4549c9f299f01b','index.html':'30cf2d3b5296e4b50f625f50b415def3bedf83381b5dede7e386040a29614b70','story.js':STORY_SHA} and q.get('can_export') is False and q.get('publicacao') is False)
 N.verify_kit()
 for k,v in q['stage_hashes'].items():need(digest((N.KIT/'nz'/k).read_bytes())==v)
 need(digest((N.KIT/'scripts/nz-liminal-neutral-native.mjs').read_bytes())==RUNTIME_SHA)
 h=N.native_evidence(q['native']);need(h==q['source_frame_list_sha256'])
 fs=sorted((N.NATIVE/'frames').iterdir());need([f.name for f in fs]==[f'f{i:04d}.jpg' for i in range(540)] and all(f.is_file() and not f.is_symlink() for f in fs) and [digest(f.read_bytes()) for f in fs]==q['native']['hashes'],'current capture bytes')
 return q
def summary(q):
 return dict(source_frame_list_sha256=q['source_frame_list_sha256'],state_sha256=q['native']['state_sha256'],revision=q['native']['revision'],physical=q['native']['seek']['physical'],exact_roi=q['native']['seek']['exact_roi'],exact_same_context_rgba=q['native']['seek']['exact_same_context_rgba'],current_run=q['identity']['run'],envelope_sha256=q['envelope_sha256'],runtime_sha256=q['runtime_sha256'])
def native_evidence(r):
 q=physical_receipt(r);need(r.get('check_nativo_browser')==summary(q) and r.get('check_nativo_estados')=={'samples':540,'physical':q['native']['seek']['physical']} and r.get('kit_lock')=='PASS' and r.get('kit_checkout') is True)
def update_native():
 from nz_geo_unified import browser_checked
 path=ROOT/'gateway-out/receipt.json';r=json.loads(path.read_bytes());need(r['estado']==READY);q=physical_receipt(r)
 r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,check_nativo_estados={'samples':540,'physical':q['native']['seek']['physical']},check_nativo_browser=summary(q))
 path.write_bytes(canonical(browser_checked(r)))
def finish_export():
 from nz_geo_unified import require_render
 p=ROOT/'gateway-out/receipt.json';r=json.loads(p.read_bytes());require_render(r);q=physical_receipt(r);need(q['state']=='isolated_proof_review_ready' and q['qa_tecnico']=='PASS_ISOLATED_PROOF_ONLY' and q['render_executado'] is True and q['decoded_unique']==540 and q['color']=='BT709 TV')
 need(q['strict_gates']==['source-full','source-scaled','source-roi','decoded-full','decoded-scaled','decoded-roi'])
 v=N.OUT/'review.mp4';need(v.is_file() and not v.is_symlink() and 0<v.stat().st_size==q['bytes']<=5000000 and digest(v.read_bytes())==q['video_sha256'])
 for k in q['strict_gates']:need(not re.search('freeze_start|black_start',(N.OUT/(k+'.log')).read_text()))
 from nz_liminal_neutral_encode import framehashes
 for k in ('source-decoded.md5','review-decoded.md5'):framehashes((N.OUT/k).read_bytes())
 import shutil
 shutil.copyfile(v,p.parent/'review.mp4');shutil.copyfile(N.OUT/'folha.jpg',p.parent/'folha.jpg')
 r.update(estado='isolated_proof_review_ready',render_executado=True,qa_tecnico='PASS_ISOLATED_PROOF_ONLY',qa_artistico='PENDENTE',review_mp4_sha256=q['video_sha256'],strict_gates=q['strict_gates'],decoded_unique=540,color=q['color'],motion=q['motion'],bytes=q['bytes'],can_export=False,publicacao=False,proof_only=True)
 p.write_bytes(canonical(r))
if __name__=='__main__':
 import argparse
 p=argparse.ArgumentParser();p.add_argument('op',choices=('request','native','finalize'));a=p.parse_args()
 if a.op=='request':print(canonical(approved_envelope()).decode(),end='')
 else:({'native':update_native,'finalize':finish_export}[a.op])()
