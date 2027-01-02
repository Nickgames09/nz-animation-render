"""Source-only closed neutral Process 3D Host proof, no shared gateway/QA."""
import argparse,hashlib,json,math,os,re,shutil,subprocess,sys,tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
REL=Path('engines/reel/process-3d-host-gateway');MOTOR='reel-skills-process-3d-host';STAGE='process-3d-host-stage';FRAMES=540;FPS=60;DURATION=9
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079';PROOF='4934c2a2991c3742e4671e061674e6b77234431a'
BRANCH='refs/heads/test/dot-process-3d-host-office-proof-v6-20270102';REQUEST=Path('geo/gateway/inbox/unit-process3d-proof-v6-20270102.json')
REQUEST_SHA='074451a230d4b9737e8026223c6a2a6eb9488dda9236cf689940ea3cb4b2dae8';PIECE_SHA='da9f34440f37c9ebc0edf8e4b74546476d2bf6de72758adacc6b6ed378f6f5d9'
STYLE='styles/3d-and-cinematic/process-3d-host/'
LOCK={
 'LICENSE':'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79',
 'template/index.html':'30cf2d3b5296e4b50f625f50b415def3bedf83381b5dede7e386040a29614b70',
 'kit/story-kit.js':'c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71',
 'kit/word-captions.js':'c335fd6175b3236d1d0129b56a8f9c88aaf7df2b3de37cbdfb71140ae4e05bec',
 'kit/pixel-font.js':'c99b85e8fcd6e001b01c8a22a8d79c33778536956c619cbfb37986b293010eea',
 'kit/story-3d.js':'e70049d840bf8e20c7ea8ad068512bc236e48546922b48de5d45665eed255577',
 'kit/vendor/three.min.js':'170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa',
 'scripts/render-video.mjs':'81627e26eff9e7ef520e697972cebd5eddaf25e323ac15edadbd15b9ea7cf428',
 'scripts/lib/chrome.mjs':'1a991aa33fe04c5dd834ea37033482755e1e1cb42b648a85009799e8c52eb5be',
 'scripts/lib/encode.mjs':'ec4b46cf30b5178ac518113e18259dce541cef704bcad6ed03fbb7bf56ce5c33',
 'scripts/lib/sfx.mjs':'58c73101537cb130483105c2218c42501cc5554cce03325e357f68237a8656bf',
 STYLE+'SKILL.md':'3aeeec729950729ab6524aa9b72b3babfe9b30fbe843762085f169aa4c3ef810',
 STYLE+'story.js':'51078d581eead5b58fcc2e47db431a69ddc8eb11bfc2274e4a8dca3be6ab4cc5'}
HASHES={'material-native.js':'26b673915a82c78ce2903fe137266b185222aaac61ae6c1688196bc494c2d2fa','glass-native.js':'2cd7b46b02a8c714b618c241e912fb41f07ebd18af64e21fa95cecbf66e258e4','kinematics-native.js':'083d21fc3fd23ffdde56ec42eef8d32595a9c08bee9fc65e182eedb1fea7d5e1','spatial-native.js':'c27897360c7a52efded0316af806a06dc70951637c8b1f50abe4e7fcc3fdfabc','warmup.js':'e5915806b84a28e3c0952f2b25ef45503a8b6099c6e3a2340b50112e3ea3a4e0','LICENSE-upstream.txt':LOCK['LICENSE']}
PRESETS=('serial','opostos');SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z');HEX=re.compile(r'[0-9a-f]{64}\Z')
def require(ok,msg='contract'):
 if not ok:raise ValueError(msg)
def canonical(x):return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def digest(b):return hashlib.sha256(b).hexdigest()
def unique(pairs):
 d={}
 for k,v in pairs:require(k not in d,'duplicate_json');d[k]=v
 return d
def strict(b):return json.loads(b,object_pairs_hook=unique,parse_constant=lambda _:require(False,'invalid_number'))
def fields(x,k):require(type(x)is dict and set(x)==set(k))
def decode(raw,stem=None):
 require(type(raw)is bytes and 0<len(raw)<=8192)
 x=strict(raw);fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in ('validar','check','render'))
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));fields(p,('motor','tipo','fps','parametros'));fields(p['parametros'],('perfil',))
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==p['motor']==MOTOR and r['modo']==p['tipo']=='prova' and type(p['fps'])is int and p['fps']==60)
 require(all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 require(type(p['parametros']['perfil'])is str and p['parametros']['perfil'] in PRESETS and x['origem_sha256']==digest(canonical(p)))
 return x
def signature(x):return (decode(canonical(x))['peca']['parametros']['perfil'],)
def plan(x):
 x=decode(canonical(x));p=x['peca'];beats=[];shots=[]
 # Closed neutral stage durations match each calibration interlock.
 offsets=(126,288,540) if p['parametros']['perfil']=='serial' else (114,273,540);start=0
 for i,end in enumerate(offsets):
  name='fase-'+str(i+1);line='Fase '+str(i+1);t=start/60
  beats.append(dict(id=name,line=line,seconds=(end-start)/60,words=[dict(word='Fase',key=False,start=t,end=t+.3),dict(word=str(i+1),key=True,start=t+.3,end=t+.7)]))
  shots.append(dict(id=name,start_frame=start,frames=end-start,texto=line,destaque=1));start=end
 return dict(id='nz',title='Calibração técnica',size=[720,1280],fps=60,duration=9,beats=beats,process=p['parametros']),shots
def originals(root):
 root=Path(root)
 for n,h in HASHES.items():
  p=root/REL/n;require(p.is_file() and not p.is_symlink() and digest(p.read_bytes())==h,'native_fragment')
def extract_native(up):
 require(digest(up)==LOCK[STYLE+'story.js'],'upstream_hash')
 s=up.decode();a=[l for l in s.splitlines() if l.startswith('  const M = {}, st = ')];b=[l for l in s.splitlines() if l.startswith('      const s = w.scene; A.glass = ')]
 require(len(a)==len(b)==1,'upstream_anchor')
 m=(a[0].split(', mat = ',1)[0].replace('  const M = {}, st = ','const st = ',1)+';\n').encode()
 g=(b[0].replace('      const s = w.scene; ','',1)+'\n').encode()
 require(digest(m)==HASHES['material-native.js'] and digest(g)==HASHES['glass-native.js'],'upstream_fragment')
 return m,g
def compile_source(root,p):
 originals(root);s=subprocess.check_output(['node','-e','process.stdout.write(require(process.argv[1]).compile(JSON.parse(process.argv[2])))',str(root/REL/'process-neutral.cjs'),json.dumps(p)],timeout=15)
 require(s.count(b'RS.define(')==1 and b'rocket' not in s.lower() and b'catavento' not in s.lower(),'compiled_source');return s
def build(x,root=ROOT):
 x=decode(canonical(x));brief,shots=plan(x);p=x['peca'];root=Path(root)
 f={'request.json':canonical(x),'config.json':canonical(p['parametros']),'brief.json':canonical(brief),'story.js':compile_source(root,p['parametros']),'context.js':(root/REL/'context.js').read_bytes(),'warmup.js':(root/REL/'warmup.js').read_bytes()}
 r={**x['pedido'],'operacao':x['operacao'],'envelope_schema':2,'estado':'process3d_ready' if x['operacao']!='validar' else 'validated','sha256_fonte_adaptada':digest(f['story.js']),'sha256_brief_canonica':digest(f['brief.json']),'config_sha256':digest(f['config.json']),'sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],'sha256_envelope_canonico':digest(f['request.json']),'stage_hashes':{k:digest(v) for k,v in f.items()},'source_pin':PIN,'source_proof_commit':PROOF,'context_sha256':digest(f['context.js']),'warmup_sha256':digest(f['warmup.js']),'parametros_normalizados':p['parametros'],'layout':[720,1280],'fps':60,'frames':540,'duration':9,'planos':shots,'render_interval':{'start_frame':0,'frames':540,'shot_id':None} if x['operacao']=='render' else None,'originalidade':'ASSINATURA_CALIBRACAO_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','qa_tecnico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,f
def local_check(x,root=ROOT):
 cases=[]
 with tempfile.TemporaryDirectory() as td:
  for perfil in PRESETS:
   p={**x['peca'],'parametros':{'perfil':perfil}};xx={**x,'peca':p,'origem_sha256':digest(canonical(p))};rr,f=build(xx,root);d=Path(td)
   for n in ('story.js','brief.json'):(d/n).write_bytes(f[n])
   z=strict(subprocess.check_output(['node',str(root/REL/'check.cjs'),str(d/'story.js'),str(d/'brief.json')],timeout=30));require(z['source_sha256']==rr['sha256_fonte_adaptada'] and z['brief_sha256']==rr['sha256_brief_canonica'],'local_binding');cases.append(z)
 require(len({c['state_sha256'] for c in cases})==2,'local_profiles');return cases
def guard(root=ROOT,env=None):
 env=os.environ if env is None else env;root=Path(root).resolve()
 static={'GITHUB_ACTIONS':'true','RUNNER_ENVIRONMENT':'github-hosted','RUNNER_OS':'Linux','GITHUB_REPOSITORY':'Nickgames09/nz-animation-render','GITHUB_REF':BRANCH,'GITHUB_RUN_ATTEMPT':'1','NZ_PUBLIC_REPO':'true'}
 require(all(env.get(k)==v for k,v in static.items()) and Path(env.get('GITHUB_WORKSPACE','')).resolve()==root,'runner_scope')
 head=env.get('GITHUB_SHA','');before=env.get('PREVIOUS','')
 require(re.fullmatch('[0-9a-f]{40}',head) and re.fullmatch('[0-9a-f]{40}',before),'git_metadata')
 git=lambda *a:subprocess.check_output(['git',*a],cwd=root,text=True).strip()
 require(git('rev-parse','HEAD')==head and git('rev-parse','HEAD^')==before,'git_commit')
 require(git('diff','--name-status','--no-renames',before,head)=='A\t'+str(REQUEST),'single_add_only')
 p=root/REQUEST;require(p.is_file() and not p.is_symlink(),'request_file');raw=p.read_bytes()
 require(digest(raw)==REQUEST_SHA and raw==subprocess.check_output(['git','show',head+':'+str(REQUEST)],cwd=root),'request_hash')
 x=decode(raw,REQUEST.stem);require(x['operacao']=='render' and x['origem_sha256']==PIECE_SHA,'proof_request');return x,head,before
def verify_kit(kit):
 require(kit.is_dir() and not kit.is_symlink() and subprocess.check_output(['git','-C',str(kit),'rev-parse','HEAD'],text=True).strip()==PIN,'kit_pin')
 actual={str(p.relative_to(kit)) for p in kit.rglob('*') if p.is_file() and '.git' not in p.relative_to(kit).parts};require(actual==set(LOCK),'kit_allowlist')
 for n,h in LOCK.items():p=kit/n;require(not p.is_symlink() and digest(p.read_bytes())==h,'kit_hash')
 return extract_native((kit/(STYLE+'story.js')).read_bytes())
def prepare(kit,root=ROOT):
 x,head,before=guard(root);m,g=verify_kit(kit)
 require(m==(root/REL/'material-native.js').read_bytes() and g==(root/REL/'glass-native.js').read_bytes(),'fragment_readback')
 r,f=build(x,root);cases=local_check(x,root);stage=root/STAGE;stage.mkdir(exist_ok=False)
 for n,b in f.items():(stage/n).write_bytes(b)
 dst=kit/'nz';dst.mkdir(exist_ok=False);html=(kit/'template/index.html').read_bytes();marker=b'<script src="../kit/story-kit.js"></script>';require(html.count(marker)==1,'template_anchor')
 html=html.replace(marker,b'<script src="context.js"></script>\n<script src="warmup.js"></script>\n'+marker,1);(dst/'index.html').write_bytes(html);shutil.copyfile(kit/'LICENSE',dst/'LICENSE')
 (dst/'brief.js').write_bytes(b'globalThis.STORY = '+canonical(strict(f['brief.json'])).rstrip()+b';\n')
 for n in ('story.js','context.js','warmup.js'):(dst/n).write_bytes(f[n])
 r.update(git_commit=head,previous_commit=before,request_sha256=REQUEST_SHA,index_sha256=digest(html),runtime_brief_sha256=digest((dst/'brief.js').read_bytes()),estado='state_checked',kit_lock='PASS',kit_checkout=True)
 bind={k:r[fld] for k,fld in [('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('origin_sha256','origem_sha256_declarado'),('context_sha256','context_sha256'),('warmup_sha256','warmup_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')]}
 r['check_nativo_estados']={**bind,'samples':540,'boundary_cases':2,'cases':cases}
 out=root/'gateway-out';out.mkdir(exist_ok=False);(out/'receipt.json').write_bytes(canonical(r))
 return r
def native_evidence(r):
 require(r.get('motor')==MOTOR and r.get('source_pin')==PIN and r.get('source_proof_commit')==PROOF and r.get('kit_lock')=='PASS' and r.get('kit_checkout') is True and r.get('duration')==9,'native_scope')
 a,b=r['check_nativo_estados'],r['check_nativo_browser'];require(a['samples']==540 and a['boundary_cases']==2 and len(a['cases'])==2 and {q['perfil'] for q in a['cases']}==set(PRESETS),'native_local')
 def num(v):require(type(v) in (int,float) and math.isfinite(v),'native_numeric');return v
 for q in a['cases']:
  require(q['samples']==q['state_unique']==q['reverse_seeks']==540 and q['pixel_qa'] is False and 0<=num(q['maxR'])<3.05 and num(q['minGap'])>=-1e-9 and num(q['minAlignmentClearance'])>=.20 and num(q['maxStep'])<.1 and num(q['maxArmError'])<1e-8 and q['dock']<q['clamp']<q['spin'] and num(q['final_angle'])>10 and HEX.fullmatch(q['state_sha256']),'local_geometry')
 require(len({q['state_sha256'] for q in a['cases']})==2,'local_profiles')
 selected=next(q for q in a['cases'] if q['perfil']==r['parametros_normalizados']['perfil'])
 require(selected['source_sha256']==r['sha256_fonte_adaptada'] and selected['brief_sha256']==r['sha256_brief_canonica'],'selected_binding')
 for k,v in [('samples',540),('unique',540),('exact_rounds',2),('warmup_frames',16),('unique_seeks',8),('reverse_rgba_exact',8),('reverse_roi_exact',8),('geometry_contacts',2160),('cap_alignment_checks',540),('host_overlap',0),('glass_radius',3.05),('physical_lag_samples',510),('canvas_readback_context',True)]:require(type(b[k])is type(v) and b[k]==v,'browser_count')
 require(0<num(b['max_model_radius'])<3.05 and num(b['min_cap_gap'])>=-1e-6 and 0<=num(b['max_gap_error'])<1e-8 and 0<=num(b['max_arm_error'])<1e-8 and num(b['min_block_pair_gap'])>=.19-1e-8 and 0<=num(b['max_cap_lateral_error'])<1e-8 and num(b['min_alignment_clearance'])>=.20 and abs(b['min_alignment_clearance']-selected['minAlignmentClearance'])<1e-8 and b['first_docked']==selected['dock'] and b['first_cap']==selected['clamp'] and b['first_spin']==selected['spin'] and abs(num(b['final_angle'])-selected['final_angle'])<1e-8,'browser_geometry')
 s=b['screen_bounds'];require(type(s)is list and len(s)==4 and 14<=num(s[0])<=num(s[2])<=706 and 265<=num(s[1])<=num(s[3])<=1035,'screen_bounds')
 require(type(b['geometry_changed'])is int and 450<=b['geometry_changed']<=539 and .05<num(b['physical_lag_min'])<=255 and HEX.fullmatch(b['source_frame_list_sha256']) and b['chrome_backend'] in ('swiftshader','default-angle') and type(b['chrome_product'])is str and b['chrome_product'],'browser_motion')
 for k,fld in [('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('origin_sha256','origem_sha256_declarado'),('context_sha256','context_sha256'),('warmup_sha256','warmup_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')]:require(HEX.fullmatch(r[fld]) and a[k]==b[k]==r[fld],'browser_binding')
 require(r['origem_sha256_declarado']==r['sha256_peca_canonica'],'origin_binding')
def require_render(root=ROOT):
 x,head,before=guard(root);r=strict((root/'gateway-out/receipt.json').read_bytes());rr,f=build(x,root)
 require(r['estado']=='state_checked' and r['operacao']=='render' and r['render_executado'] is False and r['publicacao'] is False and r['qa_artistico']=='PENDENTE' and r['git_commit']==head and r['previous_commit']==before and r['request_sha256']==REQUEST_SHA,'receipt_scope')
 for k,v in rr.items():
  if k!='estado':require(canonical(r[k])==canonical(v),'receipt_changed')
 stage=root/STAGE;require(stage.is_dir() and not stage.is_symlink() and {p.name for p in stage.iterdir()}==set(f),'stage_set')
 for n,b in f.items():p=stage/n;require(p.is_file() and not p.is_symlink() and p.read_bytes()==b,'stage_changed')
 for n,k in [('story.js','sha256_fonte_adaptada'),('context.js','context_sha256'),('warmup.js','warmup_sha256'),('brief.js','runtime_brief_sha256'),('index.html','index_sha256')]:
  p=root/'kit/nz'/n;require(p.is_file() and not p.is_symlink() and digest(p.read_bytes())==r[k],'runtime_changed')
 native_evidence(r);return r
def main():
 a=argparse.ArgumentParser();a.add_argument('operation',choices=['prepare','require-render']);a.add_argument('--kit',type=Path);x=a.parse_args()
 try:
  if x.operation=='prepare':require(x.kit is not None,'kit_required');r=prepare(x.kit.resolve())
  else:r=require_render()
  print('PROCESS3D TECHNICAL '+r['estado'])
 except (ValueError,OSError,KeyError,TypeError,subprocess.SubprocessError) as e:
  # Explicit safe technical stage only; never echo payload or paths.
  print('PROCESS3D BLOCKED: '+(str(e) if isinstance(e,ValueError) and re.fullmatch('[a-z_]+',str(e)) else 'technical_gate'),file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()
