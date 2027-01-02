"""Bind source/runner identity and actual gate output; private proof, never art approval."""
import hashlib,json,sys,subprocess,os
from pathlib import Path
work,engine,template,here=map(Path,sys.argv[1:])
out=work/'out';prepared=work/'prepared'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def load(p):return json.loads(p.read_text())
src=load(out/'source-qa.json');qa=load(out/'receipt.json');det=load(out/'determinism.json');motion=load(out/'motion.json');acting=load(out/'acting-qa.json')
if not (src['source_unique']==240 and qa['unique']==240 and qa['frames']==240 and qa['fps']==60 and qa['audio'] is False and qa['publication'] is False and qa['art_approved'] is False and len(det)==5 and all(d['same'] is True for d in det) and acting['status']=='GEOMETRIC_MOTION_PASS_NOT_PIXELS' and acting['frames']==240 and len(motion)==240 and all(x['threeRevision']=='169' and x['props']['frames']==240 and 'propsFrame'in x for x in motion)):
 raise ValueError('actual evidence incomplete')
if qa['sha256']!=sha(out/'nz-cena.mp4'):raise ValueError('encoded result hash divergence')
request=Path(os.environ['NZ_VALIDATED_REQUEST']);prep=load(prepared/'recibo.json')
if prep['sha256_pedido']!=sha(request):raise ValueError('validated request hash changed')
result={'validated_engine_request_sha256':sha(request),'status':'PASS_TECNICO_REVIEW_ONLY','art_approved':False,'publication':False,'source_original_branch_commit':'8ae684748bdf5c13bd3e7386e4e4ed7b4227410f','motion_reference_commit':'02aba5d4935282624377612b7bd5dd15ed8ede9a','motion_failed_run':53251996512,'engine_checkout_head':subprocess.check_output(['git','-C',str(engine),'rev-parse','HEAD'],text=True).strip(),'template_git_blob':'b2cc58b0ddff32bf39087e473e6dd9e41be960e4','template_sha256':sha(template),'locked_files':{n:sha(engine/n) for n in ['package.json','package-lock.json','scene.mjs','timeline.mjs','prepare.mjs','render_cena.mjs','qa_cena.py']},'adapter_sha256':{n:sha(here/n) for n in ['example.json','base_cena.py','nz_cena_props.py','render_cena.mjs','props-gate.mjs','acting.mjs','motion-gate.mjs','source_qa.py','qa_cena.py','run-proof.sh','provenance.py']},'assembled_sha256':{n:sha(prepared/n) for n in ['scene.mjs','timeline.mjs','prepare.mjs','scene.html','acting.mjs','recibo.json']},'file_sha256':{n:sha(out/n) for n in ['nz-cena.mp4','review.jpg','receipt.json','source-qa.json','source-frames.json','determinism.json','motion.json','acting-qa.json','render.log','quality.log','preparacao.json']},'qa_limit':'Technical and actual captures only, no artistic approval or publication; no automatic story, speech or contact with prop.'}
(out/'provenance.json').write_text(json.dumps(result,indent=2)+'\n')
