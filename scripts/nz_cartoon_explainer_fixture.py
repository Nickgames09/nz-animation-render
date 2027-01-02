"""Closed Cartoon Explainer route candidate. No network, subprocess render or executable request fields."""
import hashlib,json,re,argparse,subprocess,tempfile,zipfile,os,math,sys
from pathlib import Path
from nz_bar_race_fixture import LOCK as BAR_LOCK,verify_pinned_kit,materialize_kit
ROOT=Path(__file__).resolve().parents[1]
SHA=re.compile(r"[a-f0-9]{64}\Z")
MOTOR='reel-skills-cartoon-explainer';PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079';PROOF_COMMIT='f236fada0cc74a6bf927b5bba7083825bcca5065';PROOF_RUN=53016364480;FRAMES=576;FPS=60
SOURCE_SHA='97c6f4b24501c43787d3761420ecf5e897e8a0047e87774eba9c81ae40ecc29b';UPSTREAM_SHA='06b5947aa6fed2c398edcc955fb989dc59d956e398b81c26754e098a06635a67'
MOTION_SHA='f4ac16d2dea4b861930eb6524564c7a1dc2d33335cc804b7fabdd285f29db310'
REL='engines/reel/cartoon-explainer-gateway';STYLE='styles/flat-and-sticker/cartoon-explainer';SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z')
PRESETS={'guardar':('O regador tem lugar','Lima observa o regador','A mão segura firme','Leva até o suporte','Encosta no suporte','Solta com cuidado','Tudo em seu lugar'),'examinar':('Lima confere o regador','Olha o regador','Mão segura a alça','Lima gira devagar','Volta ao chão','Solta o regador','Conferência terminada'),'transportar':('Lima abre caminho','Vê o regador','Pega pela alça','Lima leva adiante','Encosta no chão','Deixa passagem livre','Caminho organizado')}
LOCK={'LICENSE':'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79','kit/story-kit.js':'c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71','kit/word-captions.js':'c335fd6175b3236d1d0129b56a8f9c88aaf7df2b3de37cbdfb71140ae4e05bec','kit/pixel-font.js':'c99b85e8fcd6e001b01c8a22a8d79c33778536956c619cbfb37986b293010eea','template/index.html':'30cf2d3b5296e4b50f625f50b415def3bedf83381b5dede7e386040a29614b70',STYLE+'/story.js':UPSTREAM_SHA,STYLE+'/SKILL.md':'69b31e8f8fa88a68906f6c8dd7db77a5d5d360129adb585591fe0d41577459f9'}
KIT_LOCK={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
KIT_LOCK.update({STYLE+'/story.js':UPSTREAM_SHA,STYLE+'/SKILL.md':LOCK[STYLE+'/SKILL.md']})
CONTEXT_JS=b'''(function preferReadback(){const native=HTMLCanvasElement.prototype.getContext,seen=new WeakSet();window.__cartoonContexts=0;HTMLCanvasElement.prototype.getContext=function(type,opts){const result=native.call(this,type,type==='2d'?{...(opts||{}),willReadFrequently:true}:opts);if(type==='2d'&&!result)throw Error('Native Canvas2D unavailable');if(type==='2d'&&result&&!seen.has(result)){seen.add(result);window.__cartoonContexts++;}return result;};})();\n'''
def require(ok,msg='Cartoon Explainer contract rejected'):
 if not ok:raise ValueError(msg)
def canonical(x):return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def digest(x):return hashlib.sha256(x).hexdigest()
def fields(x,y):require(type(x)is dict and set(x)==set(y))
def unique(pairs):
 x={}
 for k,v in pairs:require(k not in x);x[k]=v
 return x
def decode(raw,stem=None):
 require(type(raw)is bytes and 0<len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=lambda _:require(False));fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'));r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));fields(p,('motor','tipo','fps','parametros'))
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in ('validar','check','render'))
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova' and all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==FPS)
 q=p['parametros'];fields(q,('acao',));require(type(q['acao'])is str and q['acao'] in PRESETS);require(type(x['origem_sha256'])is str and x['origem_sha256']==digest(canonical(p)));return x
def signature(x):return x['peca']['parametros']['acao']
def plan(x):
 x=decode(canonical(x));q=x['peca']['parametros'];title,*lines=PRESETS[q['acao']];ids=('observar','pegar','agir','posicionar','soltar','finalizar');beats=[];shots=[];t=0
 for i,(key,line) in enumerate(zip(ids,lines)):
  w=line.split();d=96/FPS;beats.append(dict(id=key,line=line,seconds=d,words=[dict(word=z,key=j==len(w)-1,start=t+.5*d*j/len(w),end=t+.5*d*(j+1)/len(w)) for j,z in enumerate(w)]));shots.append(dict(id=key,start_frame=i*96,frames=96,texto=line,destaque=len(w)-1));t+=d
 return dict(id='nz',title=title,size=[720,1280],fps=60,beats=beats,cartoon=q),shots
def verified(root):
 pp=root/REL/'pinned';files={}
 for k,h in LOCK.items():
  f=pp/k;require(f.is_file() and not f.is_symlink());b=f.read_bytes();require(digest(b)==h,'pin mismatch '+k);files[k]=b
 return files
def compile_source(src,upstream,motion):
 require(type(src)is bytes and digest(src)==SOURCE_SHA and type(upstream)is bytes and digest(upstream)==UPSTREAM_SHA and type(motion)is bytes and digest(motion)==MOTION_SHA)
 a=upstream.decode();keys=['{ seg, lerp, clamp, hash, E, disc, text }','o','sky','bubble','cloud','land'];helpers=[]
 for key in keys:
  rows=[l for l in a.splitlines() if l.startswith('  const '+key+' = ')];require(len(rows)==1 and rows[0].endswith(';'));helpers.append(rows[0].replace('"Comic Sans MS", "Segoe Print", cursive','"Noto Sans", Arial, sans-serif'))
 s=src.decode();start=s.index('const GROUND=');primitives=s[start:s.index('function motion(t)')].replace('g.quadraticCurveTo(...b,...c)','g.lineTo(...b);g.lineTo(...c)');draw=s[s.index('function backdrop(g,t)'):s.index('function flower(g,m,t)')];body=s[s.index('function heroBody(g,m,t)'):s.index('function frame(g,k)')]
 # Preserve original body, outfit, face, grip silhouette. Only leg coordinates and scene-driven expressions are adapted.
 l=body.index(' for(const side of [-1,1]){const hip=');r=body.index('\n shape(g,roundPath',l);body=body[:l]+" for(const q of m.legs){limb(g,q.hip,q.knee,q.foot,32,DENIM);ellipse(g,q.foot[0]+q.side*8,q.foot[1]+8,34,16,SHOE,7)}"+body[r:]
 # Blink/eyes and mouth reflect actual scene action instead of historical plot timings.
 body=body.replace('g.translate(hx,hy);const sq','g.translate(hx,hy);g.rotate(m.headTilt??0);const sq').replace('t<1.35?8:t<4.5?9:7','t<2.3?8:t<6.55?10:4').replace('t<1.35?4:t<3.2?8:t<6.9?4:-1','t<2.3?7:t<6.55?3:-1').replace('t<1.35?side*5:0','t<2.3?side*5:0').replace('if(t<1.35)','if(t<2.3)').replace('else if(t<6.80)','else if(t<6.98)')
 code='RS.cues=()=>[];\n(()=>{\n'+'\n'.join(helpers)+'\n'+primitives+draw+body+'\n'+motion.decode()+'\n})();\n';require(code.count('RS.define(')==1 and 'rocket' not in code.lower() and 'telemetry' not in code.lower());return code.encode()
def build(x,root):
 x=decode(canonical(x));orig=verified(root);src_path=root/REL/'scene-original.js';mo_path=root/REL/'motion-candidate.js';require(all(p.is_file() and not p.is_symlink() for p in (src_path,mo_path)));src=src_path.read_bytes();mo=mo_path.read_bytes();brief,shots=plan(x);f={'request.json':canonical(x),'config.json':canonical(x['peca']['parametros']),'context.js':CONTEXT_JS,'brief.json':canonical(brief),'brief.js':('globalThis.STORY='+json.dumps(brief,ensure_ascii=False)+';\n').encode(),'story.js':compile_source(src,orig[STYLE+'/story.js'],mo),'index.html':orig['template/index.html']};r={**x['pedido'],'envelope_schema':2,'operacao':x['operacao'],'estado':'validated' if x['operacao']=='validar' else 'cartoon_explainer_ready','source_pin':PIN,'source_proof_commit':PROOF_COMMIT,'source_run':PROOF_RUN,'sha256_fonte_historica':SOURCE_SHA,'sha256_fonte_adaptada':digest(f['story.js']),'sha256_brief_canonica':digest(f['brief.json']),'sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],'parametros_normalizados':x['peca']['parametros'],'config_sha256':digest(f['config.json']),'context_sha256':digest(f['context.js']),'sha256_envelope_canonico':digest(f['request.json']),'runtime_brief_sha256':digest(f['brief.js']),'stage_hashes':{k:digest(v) for k,v in f.items()},'fps':FPS,'frames':FRAMES,'layout':[720,1280],'planos':shots,'render_interval':{'start_frame':0,'frames':FRAMES,'shot_id':None} if x['operacao']=='render' else None,'originalidade':'ASSINATURA_ACAO_QA_HUMANO_PENDENTE','publicacao':False,'audio':'mudo','qa_artistico':'PENDENTE','qa_tecnico':'PENDENTE_BROWSER','render_executado':False,'master':False,'can_export':False};return r,f
def stage(x,root,out):
 # Proposed gateway layout: pinned files copied under route dir; local candidate uses same allowlist.
 r,f=build(x,root)
 if x['operacao']!='validar':
  dest=out.parent/'cartoon-explainer-stage';dest.mkdir(exist_ok=False)
  for n,b in f.items():(dest/n).write_bytes(b)
 return r


def read_regular(p):
 require(p.is_file() and not p.is_symlink(),'nonregular evidence');return p.read_bytes()
def stage_bundle(stage,receipt,root=ROOT):
 require(stage.is_dir() and not stage.is_symlink());raw={p.name:read_regular(p) for p in stage.iterdir()};x=decode(raw['request.json']);expected,files=build(x,root)
 require(raw==files and all(receipt.get(k)==v for k,v in expected.items()),'stage/receipt mismatch');return x,expected,files

def runner_context():
 require(os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('RUNNER_ENVIRONMENT')=='github-hosted' and os.environ.get('RUNNER_OS')=='Linux' and os.environ.get('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render' and os.environ.get('GITHUB_RUN_ATTEMPT','1')=='1','runner only')
def metadata(r,x,root,out):
 require(type(r.get('git_commit'))is str and re.fullmatch(r'[a-f0-9]{40}',r['git_commit']))
 require(subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()==r['git_commit'],'git commit changed')
 p=root/'geo/gateway/inbox'/(x['pedido']['id']+'.json');require(digest(read_regular(p))==r['request_sha256'],'raw intake changed')
 require(all(type(r.get(k))is int and r[k]>=0 for k in ('history_entries','invalid_history_entries')))
 edits=out/'edicao';require(type(r.get('edicao'))is dict and set(r['edicao'])=={'peca.json','montagem.json','parecer.json','legendas.json','guia.srt'} and set(p.name for p in edits.iterdir())==set(r['edicao']))
 require(all(digest(read_regular(edits/k))==v for k,v in r['edicao'].items()),'edit kit changed')

def metric_case(c):
 require(type(c)is dict and c.get('profile') in PRESETS and all(type(c.get(k))is int and c[k]==v for k,v in [('frames',576),('reverse',576),('unique',576),('grips',256)]));p=c['profile'];s=c.get('subframes');require(type(s)is dict and s.get('samples')==1152 and s.get('grips')==511 and type(s.get('contacts'))is int and s['contacts']>0)
 require(s.get('shelfContacts')==(366 if p=='guardar' else 0));require(type(c.get('planted'))is int and 960<=c['planted']<=1152)
 def number(k,o=c):
  v=o.get(k);require(type(v) in (int,float) and math.isfinite(v));return v
 require(0<=number('maxGrip')<1e-7 and 0<=number('maxFootSlip')<1e-7 and 0<=number('maxArmErr')<1e-6 and 0<=number('maxLegErr')<1e-6 and 0<number('maxStep')<12 and number('minBodyGap')>25 and 0<number('maxReach')<124 and 0<number('maxLegReach')<127)
 require(number('minShoeGap',s)>0 and number('minBodyGap',s)>20 and number('minHeadMargin',s)>=12 and 0<=number('maxGroundPenetration',s)<1e-7 and 0<=number('maxShelfPenetration',s)<1e-7)
 displacement=number('canMax')-number('canMin');angle=number('angleMax');require((abs(displacement)<1e-9 and .30<angle<=.35) if p=='examinar' else (abs(displacement-(110 if p=='guardar' else 135))<1e-7 and angle==0))
 require(type(c.get('state_sha256'))is str and SHA.fullmatch(c['state_sha256']));return c

BINDS={'config_sha256':'config_sha256','source_sha256':'sha256_fonte_adaptada','origin_sha256':'origem_sha256_declarado','request_sha256_canonical':'sha256_envelope_canonico','brief_sha256':'sha256_brief_canonica','runtime_brief_sha256':'runtime_brief_sha256','context_sha256':'context_sha256','index_sha256':'index_sha256','source_historical_sha256':'sha256_fonte_historica'}
def bindings(r):return {k:r.get(v) for k,v in BINDS.items()}
def check_kit(kit,archive,stage,receipt,root=ROOT):
 r=json.loads(read_regular(receipt));x,expected,files=stage_bundle(stage,r,root);require(x['operacao'] in ('check','render'));extras=set(r)-set(expected)
 if kit:
  runner_context();require(kit.resolve()==(root/'kit').resolve() and stage.resolve()==(root/'cartoon-explainer-stage').resolve() and receipt.resolve()==(root/'gateway-out/receipt.json').resolve())
  require(extras=={'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'});metadata(r,x,root,receipt.parent);require(all((kit/n).is_file() and not (kit/n).is_symlink() for n in KIT_LOCK))
 else:require(archive is not None and extras==set(),'archive only with standalone receipt')
 native=verify_pinned_kit(kit,archive,KIT_LOCK,PIN,STYLE+'/story.js').encode();require(digest(native)==UPSTREAM_SHA)
 cases=[]
 with tempfile.TemporaryDirectory() as td:
  tmp=Path(td)
  for a in PRESETS:
   p={**x['peca'],'parametros':{'acao':a}};y={**x,'peca':p,'origem_sha256':digest(canonical(p))};_,b=build(y,root)
   require(b['story.js']==compile_source(read_regular(root/REL/'scene-original.js'),native,read_regular(root/REL/'motion-candidate.js')))
   for n in ('story.js','brief.json'):(tmp/n).write_bytes(b[n])
   c=json.loads(subprocess.check_output(['node',str(root/REL/'check.cjs'),str(tmp/'story.js'),str(tmp/'brief.json')],text=True,timeout=30));cases.append(metric_case(c))
 selected=next(c for c in cases if c['profile']==x['peca']['parametros']['acao']);require(len({c['state_sha256'] for c in cases})==3)
 if kit:
  materialize_kit(kit,files['story.js'],files['brief.json']);(kit/'nz/brief.js').write_bytes(files['brief.js']);(kit/'nz/context.js').write_bytes(files['context.js']);idx=kit/'nz/index.html';raw=read_regular(idx);needle=b'<script src="brief.js"></script>';require(raw==files['index.html'] and raw.count(needle)==1 and b'context.js' not in raw);idx.write_bytes(raw.replace(needle,b'<script src="context.js"></script>\n'+needle));r['index_sha256']=digest(read_regular(idx))
 else:r['index_sha256']=None
 checks={'samples':576,'boundary_cases':3,'cases':cases,'selected':selected,**bindings(r)}
 r.update(estado='state_checked',kit_lock='PASS',kit_checkout=bool(kit),check_nativo_estados=checks,render_executado=False,qa_tecnico='PENDENTE_BROWSER',can_export=False)
 receipt.write_bytes(canonical(r))
 if kit:(receipt.parent/'cartoon-state-receipt.json').write_bytes(canonical(r))
 return checks

def validate_native(r):
 require(r.get('motor')==MOTOR and r.get('frames')==576 and r.get('source_pin')==PIN and r.get('source_proof_commit')==PROOF_COMMIT and r.get('source_run')==PROOF_RUN and r.get('sha256_fonte_historica')==SOURCE_SHA and r.get('publicacao') is False and r.get('can_export') is False and r.get('kit_lock')=='PASS' and r.get('kit_checkout') is True)
 c=r.get('check_nativo_estados');b=r.get('check_nativo_browser');require(type(c)is dict and type(b)is dict and c.get('samples')==576 and c.get('boundary_cases')==3)
 cases=c.get('cases');require(type(cases)is list and len(cases)==3 and {metric_case(v)['profile'] for v in cases}==set(PRESETS) and len({v['state_sha256'] for v in cases})==3)
 p=r['parametros_normalizados'];fields(p,('acao',));selected=[v for v in cases if v['profile']==p['acao']];require(len(selected)==1 and selected[0]==c['selected'])
 require(all(type(b.get(k))is int and b[k]==v for k,v in [('samples',576),('unique',576),('seek_pass',10),('native_1to1_rgba_seek_exact',10),('scaled_roi_rgba_seek_exact',10)]));require(type(b.get('roi_changed'))is int and 550<=b['roi_changed']<=575 and type(b.get('roi_max_static'))is int and 0<=b['roi_max_static']<30)
 require(b.get('canvas_readback_context') is True and b.get('canvas_srgb') is True and type(b.get('canvas_contexts')) is int and b['canvas_contexts']>=3 and b.get('chrome_backend') in ('swiftshader','default-angle') and type(b.get('chrome_product'))is str and re.fullmatch(r'(?:HeadlessChrome|Chrome)/[0-9.]+',b['chrome_product']))
 require(b.get('state_sha256')==selected[0]['state_sha256'] and b.get('frame_files_saved') is (r['operacao']=='render'))
 for k,v in bindings(r).items():require(type(v)is str and SHA.fullmatch(v) and c.get(k)==b.get(k)==v,'binding mismatch '+k)
 for k in ('state_receipt_sha256','source_frame_list_sha256','roi_frame_list_sha256','native_state_file_sha256','native_seek_file_sha256','chrome_probe_sha256'):require(type(b.get(k))is str and SHA.fullmatch(b[k]))
 return True


def hash_lines(p):
 raw=read_regular(p);require(len(raw)==576*65 and raw.endswith(b'\n'));rows=raw.decode('ascii').splitlines();require(len(rows)==576 and all(SHA.fullmatch(x) for x in rows));return rows,digest('\n'.join(rows).encode())
def verify_evidence_files(r,root=ROOT,out=None):
 runner_context();out=out or root/'gateway-out';require(out.resolve()==(root/'gateway-out').resolve());validate_native(r)
 require(r.get('estado') in ('state_checked','checked') and (r.get('check_nativo') is True if r['estado']=='checked' else 'check_nativo' not in r))
 b=r['check_nativo_browser'];raw=read_regular(out/'cartoon-state-receipt.json');require(digest(raw)==b['state_receipt_sha256']);old=json.loads(raw);require(raw==canonical(old) and old.get('estado')=='state_checked' and old.get('kit_checkout') is True)
 expect=dict(old,check_nativo_browser=b);expect['estado']=r['estado']
 if r['estado']=='checked':expect['check_nativo']=True
 require(r==expect,'receipt mutated after native state check')
 stage=root/'cartoon-explainer-stage';x=decode(read_regular(stage/'request.json'));base,files=build(x,root);require(set(p.name for p in stage.iterdir())==set(files) and all(read_regular(stage/n)==v for n,v in files.items()));require(all(old.get(k)==v for k,v in base.items() if k!='estado'),'derived receipt changed');metadata(old,x,root,out)
 kit=root/'kit';require(kit.is_dir() and not kit.is_symlink() and subprocess.check_output(['git','-C',str(kit),'rev-parse','HEAD'],text=True).strip()==PIN);actual={str(p.relative_to(kit)) for p in kit.rglob('*') if p.is_file() and '.git' not in p.relative_to(kit).parts};require(actual==set(KIT_LOCK)|{'nz/index.html','nz/LICENSE','nz/story.js','nz/brief.js','nz/context.js'},'native kit file set changed');require(all(digest(read_regular(kit/n))==h for n,h in KIT_LOCK.items()) and digest(read_regular(kit/'nz/LICENSE'))==KIT_LOCK['LICENSE'])
 for f,k in [('story.js','sha256_fonte_adaptada'),('brief.js','runtime_brief_sha256'),('context.js','context_sha256'),('index.html','index_sha256')]:require(digest(read_regular(kit/'nz'/f))==r[k])
 jpg,jhash=hash_lines(out/'cartoon-native-hashes.txt');roi,rhash=hash_lines(out/'cartoon-native-roi-hashes.txt');require(len(set(jpg))==576 and jhash==b['source_frame_list_sha256'] and rhash==b['roi_frame_list_sha256']);changed=0;run=0;longest=0
 for a,z in zip(roi,roi[1:]):
  if a==z:run+=1;longest=max(longest,run)
  else:changed+=1;run=0
 require(changed==b['roi_changed'] and longest==b['roi_max_static'])
 for filename,field in [('cartoon-native-states.json','native_state_file_sha256'),('cartoon-native-seeks.json','native_seek_file_sha256'),('cartoon-chrome-context-probe.json','chrome_probe_sha256')]:
  p=out/filename;require(p.stat().st_size<3*1024*1024 and digest(read_regular(p))==b[field])
 probe=json.loads(read_regular(out/'cartoon-chrome-context-probe.json'));require(type(probe)is list and 1<=len(probe)<=2);winner=probe[-1];require(winner.get('product')==b['chrome_product'] and winner.get('gpu') is (b['chrome_backend']=='default-angle') and winner.get('probe',{}).get('available') is True and winner['probe']['px']==[17,31,47,255] and winner['probe']['attr']['colorSpace']=='srgb' and winner['probe']['attr']['willReadFrequently'] is True)
 state=json.loads(subprocess.check_output(['node',str(root/REL/'verify-state-files.cjs'),str(out)],text=True,timeout=15));require(state['state_sha256']==b['state_sha256'] and state['frames']==576 and state['seeks']==10)
 frames=root/'cartoon-frames'
 if r['operacao']=='render':
  require(frames.is_dir() and not frames.is_symlink());actual=sorted(frames.iterdir());require([p.name for p in actual]==[f'f{i:04}.jpg' for i in range(576)])
  for p,h in zip(actual,jpg):
   v=read_regular(p);require(1000<len(v)<2*1024*1024 and v[:2]==b'\xff\xd8' and v[-2:]==b'\xff\xd9' and digest(v)==h,'native frame changed')
 else:require(not frames.exists(),'check may not export captured frames')
 return True

def main():
 ap=argparse.ArgumentParser();g=ap.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path);ap.add_argument('--stage',required=True,type=Path);ap.add_argument('--receipt',required=True,type=Path);a=ap.parse_args()
 try:print(json.dumps(check_kit(a.kit,a.archive,a.stage,a.receipt)))
 except (ValueError,OSError,KeyError,TypeError,AttributeError,subprocess.SubprocessError,zipfile.BadZipFile):raise SystemExit('CARTOON CHECK BLOCKED')
if __name__=='__main__':main()
