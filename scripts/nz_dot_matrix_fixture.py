import hashlib,json,re,pathlib,subprocess
MOTOR='reel-skills-dot-matrix-art'
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079'
PROOF_COMMIT='d920d64f96edf84afff689ba3c7f301622cc8dbf'
SOURCE_SHA='15997e9f827cd1170b64f07508b1399f8104b94d82da52f05538da43cf267ba7'
STAGE='dot-matrix-art-stage'
FPS=60;FRAMES=540;LAYOUT=(720,1280)
OPS=frozenset(('validar','check','render'))
ID=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z')
SHA=re.compile(r'[0-9a-f]{64}\Z')
def require(ok,msg='Dot Matrix contract rejected'):
 if not ok:raise ValueError(msg)
def fields(obj,keys):
 require(type(obj)is dict and set(obj)==set(keys))
def unique(pairs):
 d={}
 for k,v in pairs:
  require(k not in d);d[k]=v
 return d
def const(_):
 raise ValueError('Nonfinite JSON')
def canonical(x):
 return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode('utf-8')
def digest(x):
 return hashlib.sha256(x).hexdigest()

PROFILES={'lagoa-longa':(350,615,198,175,1.0,'LAGOA DE LUZ'),'enseada-alta':(365,595,190,180,1.2,'ENSEADA DE LUZ'),'recife-fundo':(355,650,200,172,.8,'RECIFE DE LUZ')}
def validate_piece(p):
 fields(p,('motor','tipo','fps','tema','perfil'))
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==60 and p['tema']=='aquario-ficticio')
 require(type(p['perfil'])is str and p['perfil'] in PROFILES)
 return p
def decode(raw,stem=None):
 require(type(raw)is bytes and 0<len(raw)<=8192)
 try:x=json.loads(raw,object_pairs_hook=unique,parse_constant=const)
 except (UnicodeError,RecursionError,TypeError) as e:raise ValueError('Invalid JSON') from e
 fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and type(x['operacao'])is str and x['operacao'] in OPS)
 r=x['pedido'];fields(r,('schema','id','motor','peca','modo'))
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k])is str and ID.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 validate_piece(x['peca']);h=x['origem_sha256'];require(type(h)is str and SHA.fullmatch(h) and h==digest(canonical(x['peca'])))
 return x

PINNED_SHA={'package.json':'8026d2375799b135e87453f6b4e61564b389f9b9cca1cb5d33ec64cf2fb620c6','package-lock.json':'1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f','scene.js':SOURCE_SHA,'plan.js':'df929e96b9dbbd2e5d19ef0f9a804fbf34a2950e2f73ccc71f30f9fdf50a26db','plan.test.mjs':'951258e2735f3405837210a826182b89e8872be7fc141fd9d55ebf4f88ef1075','story-kit.js':'c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71','LICENSE':'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79','render.mjs':'5a0763da55f6cd68fa5329c4be8c33db3d38ccb85c1722564677332672cb1f9e','luma-profile.mjs':'822b62f37352581dab22d5e9e9a5a611ee27a095d6e9f9b52360f65937630436','qa.py':'950715db1ad0447600f6ac62fd16333aceb6f8711c075f7a4a21c14aa82ee0bb','spec.json':'3a1c7710ae00e83ed0680005eb212581a91a55400fbc755176cc19cd0f212cda'}
def replace_once(src,old,new):
 require(src.count(old)==1,'Historical anchor mismatch');return src.replace(old,new,1)
def read_pins(d):
 d=pathlib.Path(d);require(d.is_dir() and not d.is_symlink())
 o={}
 for k,h in PINNED_SHA.items():
  f=d/k;require(f.is_file() and not f.is_symlink());v=f.read_bytes();require(digest(v)==h,'Pin mismatch: '+k);o[k]=v
 return o
def compile_source(raw,p):
 require(type(raw)is bytes and digest(raw)==SOURCE_SHA);validate_piece(p)
 x,y,rx,ry,phase,title=PROFILES[p['perfil']]
 src=replace_once(raw.decode(),'const a=Math.PI+TAU*t/9;const x=360+205*Math.cos(a),y=625+170*Math.sin(a);const dx=-205*Math.sin(a),dy=170*Math.cos(a);',f'const a=Math.PI*{phase}+TAU*t/9;const x={x}+{rx}*Math.cos(a),y={y}+{ry}*Math.sin(a);const dx=-{rx}*Math.sin(a),dy={ry}*Math.cos(a);')
 src=replace_once(src,"'AQUARIO DE LUZ'",json.dumps(title))
 return replace_once(src,"const SC=[fish,fish,fish];","window.nzPhysicalAt=t=>{fish(sg,{t,i:3});return small;};\nconst SC=[fish,fish,fish];").encode()
def compile_plan(raw,p):
 require(digest(raw)==PINNED_SHA['plan.js']);validate_piece(p)
 return replace_once(raw.decode(),"'Aquario de luz'",json.dumps(PROFILES[p['perfil']][-1].title())).encode()
def compile_renderer(raw):
 require(digest(raw)==PINNED_SHA['render.mjs'])
 s=raw.decode()
 s=replace_once(s,"const FPS=spec.fps,N=spec.frames,out=path.join(root,'out');fs.mkdirSync(path.join(out,'frames'),{recursive:true});","const checkOnly=process.argv.includes('--check-only');const FPS=spec.fps,N=spec.frames,out=path.join(root,'out');fs.mkdirSync(checkOnly?out:path.join(out,'frames'),{recursive:true});")
 gate=""" const roi=[];const samples=Array.from({length:34},(_,i)=>30+i*15).concat(539);
 for(const f of samples){const r=await page.evaluate(({f,fps})=>{
  
  const mini=document.createElement('canvas');mini.width=180;mini.height=320;const m=mini.getContext('2d',{willReadFrequently:true});
  function read(c){m.clearRect(0,0,180,320);m.drawImage(c,0,0,180,320);const p=m.getImageData(0,72,180,166).data;return Array.from({length:p.length/4},(_,i)=>.299*p[4*i]+.587*p[4*i+1]+.114*p[4*i+2]);}
  function mad(a,b){return a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length;}
  function sample(i){const t=i/fps;const p=read(window.nzPhysicalAt(t));window.renderAt(t);return [p,read(document.getElementById('c'))];}
  const a=sample(f-30),b=sample(f);
  return {f,physical_mad:mad(a[0],b[0]),dot_mad:mad(a[1],b[1])};
 },{f,fps:FPS});roi.push(r);if(!(r.physical_mad>=1&&r.dot_mad>=1))throw Error('lag30 motion floor '+JSON.stringify(r));}
 if(errors.length)throw Error(errors.join(' | '));
 const bind={source_sha256:hash(fs.readFileSync(path.join(root,'scene.js'))),brief_sha256:hash(fs.readFileSync(path.join(root,'brief.json'))),renderer_sha256:hash(fs.readFileSync(fileURLToPath(import.meta.url)))};
 fs.writeFileSync(path.join(out,'native-check.json'),JSON.stringify({mode:checkOnly?'check-only':'pre-render',seek:qa,roi,render_executado:false,...bind},null,2));
 if(!checkOnly){"""
 s=replace_once(s," const hashes=[],begin=Date.now();",gate+"\n const hashes=[],begin=Date.now();")
 return replace_once(s,"if(dup||new Set(hashes).size!==N)throw Error('native cadence duplicate');","if(dup||new Set(hashes).size!==N)throw Error('native cadence duplicate');\n }").encode()
HTML=b'<!doctype html><html><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>'
def derive(x,pinned):
 x=decode(canonical(x));base=read_pins(pinned);p=x['peca'];scene=compile_source(base['scene.js'],p);renderer=compile_renderer(base['render.mjs'])
 spec=json.loads(base['spec.json']);spec['hashes']['scene.js']=digest(scene);plan=compile_plan(base['plan.js'],p);spec['hashes']['plan.js']=digest(plan)
 brief=canonical({'tema':p['tema'],'perfil':p['perfil'],'geometry':list(PROFILES[p['perfil']][:-1]),'frames':540,'fps':60})
 root='work/'+MOTOR+'/'
 combined=b'\n'.join((plan,base['story-kit.js'],scene))
 # Historical plan.js and kit unchanged; original test retained in pins, not copied as if adapted.
 files={'package.json':base['package.json'],'package-lock.json':base['package-lock.json'],'envelope.json':canonical(x),'manifest.json':canonical({'schema':1,'fixtures':{MOTOR:spec}}),'render.mjs':renderer,'qa.py':base['qa.py'],'luma-profile.mjs':base['luma-profile.mjs'],root+'brief.json':brief,root+'spec.json':canonical({'id':MOTOR,**spec}),root+'scene.js':scene,root+'plan.js':plan,root+'story-kit.js':base['story-kit.js'],root+'LICENSE':base['LICENSE'],root+'index.html':HTML,root+'render-scene.mjs':combined}
 op=x['operacao']
 rec={**x['pedido'],'envelope_schema':2,'operacao':op,'estado':'validated' if op=='validar' else 'dot_matrix_ready','sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],'source_pin':PIN,'source_proof_commit':PROOF_COMMIT,'sha256_fonte_historica':SOURCE_SHA,'sha256_fonte_adaptada':digest(scene),'sha256_brief_canonica':digest(brief),'sha256_scene_compilada':digest(combined),'sha256_renderer_adaptado':digest(renderer),'layout':list(LAYOUT),'fps':FPS,'frames':FRAMES,'planos':[{'id':v,'start_frame':i*180,'frames':180} for i,v in enumerate(('mergulho','bolhas','volta'))],'render_interval':{'start_frame':0,'frames':540,'shot_id':None} if op=='render' else None,'originalidade':'IDENTIDADE_E_HASH_APENAS_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','qa_tecnico':'PENDENTE','audio':'mudo','render_executado':False,'master':False,'can_export':False}
 return rec,files
def stage(x,pinned,out):
 rec,files=derive(x,pinned)
 if x['operacao']!='validar':
  dst=pathlib.Path(out).parent/STAGE;require(not dst.exists() and not dst.is_symlink());dst.mkdir()
  for k,v in files.items():
   f=dst/k;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(v)
 return rec
def verify_stage(stage_dir,receipt,pinned):
 d=pathlib.Path(stage_dir);require(d.is_dir() and not d.is_symlink())
 f=d/'envelope.json';require(f.is_file() and not f.is_symlink() and f.stat().st_size<=8192)
 require(all(not p.is_symlink() for p in d.rglob('*')),'Symlink denied');x=decode(f.read_bytes());want,files=derive(x,pinned)
 require(x['operacao'] in ('check','render') and type(receipt)is dict and set(want)<=set(receipt),'Unbound receipt')
 require(canonical({k:receipt[k] for k in want})==canonical(want),'Unbound receipt')
 extras=set(receipt)-set(want)
 if extras:
  require(extras=={'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'},'Unexpected gateway metadata')
  require(type(receipt['git_commit'])is str and re.fullmatch(r'[0-9a-f]{40}',receipt['git_commit']) is not None)
  require(type(receipt['request_sha256'])is str and SHA.fullmatch(receipt['request_sha256']) is not None)
  for key in ('history_entries','invalid_history_entries'):
   require(type(receipt[key])is int and receipt[key]>=0)
  edits=receipt['edicao'];require(type(edits)is dict and set(edits)=={'peca.json','montagem.json','parecer.json'})
  require(all(type(h)is str and SHA.fullmatch(h) is not None for h in edits.values()))
 require({p.relative_to(d).as_posix() for p in d.rglob('*') if p.is_file() or p.is_symlink()}==set(files),'Extra/missing stage files')
 for name,expected in files.items():
  f=d/name;require(f.is_file() and not f.is_symlink() and f.stat().st_size==len(expected) and f.read_bytes()==expected,'Stage content changed')
 return want,files


def check_local(stage_dir,receipt,pinned):
 want,files=verify_stage(stage_dir,receipt,pinned)
 script=pathlib.Path(__file__).resolve().parent/'check_dot_matrix_geometry.cjs'
 try:
  p=subprocess.run(['node',str(script),str(pathlib.Path(stage_dir)/'work'/MOTOR)],capture_output=True,text=True,check=True,timeout=30)
  q=json.loads(p.stdout)
 except (subprocess.SubprocessError,OSError,json.JSONDecodeError) as e:raise ValueError('Local state check blocked: '+str(e)) from e
 require(q.get('samples')==540 and q.get('state_unique')==540 and q.get('reverse_seeks')==540 and q.get('min_step',0)>1.97 and q.get('max_step',3)<2.39 and q.get('minimum_substrate_gap',0)>10 and q.get('bubble_births')==22)
 require(q.get('pixel_qa') is False and q.get('source_sha256')==want['sha256_fonte_adaptada'] and q.get('brief_sha256')==want['sha256_brief_canonica'])
 return dict(want,estado='state_checked_local',check_nativo_estados=q,kit_lock='PASS',kit_checkout=False,check_nativo=False)

def validate_native_check(raw,receipt):
 """Gate for trusted runner evidence only; this does not establish provenance/attestation."""
 require(type(raw)is bytes and 0<len(raw)<100000)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=const)
 fields(x,('mode','seek','roi','source_sha256','brief_sha256','renderer_sha256','render_executado'))
 require(x['mode']==('check-only' if receipt['operacao']=='check' else 'pre-render') and x['render_executado'] is False)
 for k,r in [('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('renderer_sha256','sha256_renderer_adaptado')]:
  require(x[k]==receipt[r])
 require(type(x['seek'])is list and len(x['seek'])==10)
 require(type(x['roi'])is list and len(x['roi'])==35)
 for row,f in zip(x['seek'],[0,60,120,180,240,299,359,419,479,539]):
  fields(row,('f','same','stateEqual','state','luma'))
  require(type(row['f'])is int and row['f']==f and row['same'] is True and row['stateEqual'] is True)
  fields(row['state'],('fish','bubbles'));fields(row['state']['fish'],('x','y','a'))
  require(all(type(z) in (int,float) and -10000<z<10000 for z in row['state']['fish'].values()))
  require(type(row['state']['bubbles'])is list and len(row['state']['bubbles'])<=22)
  for b in row['state']['bubbles']:
   fields(b,('j','x','y','r','d'))
   require(type(b['j'])is int and 0<=b['j']<22 and 286<=b['y'] and 0<=b['d']<=4.3 and all(type(z) in (int,float) and -10000<z<10000 for z in b.values()))
  l=row['luma'];fields(l,('mean','min','max','bright'))
  require(all(type(z) in (int,float) for z in l.values()) and 0<=l['min']<=l['mean']<=l['max']<=255 and .15<=l['bright']<=1 and l['mean']>=20 and l['max']-l['min']>=60)
 for row,f in zip(x['roi'],list(range(30,526,15))+[539]):
  fields(row,('f','physical_mad','dot_mad'))
  require(type(row['f'])is int and row['f']==f and all(type(row[k]) in (int,float) and 1<=row[k]<=255 for k in ('physical_mad','dot_mad')))
 return {'seek_exact':True,'samples':10,'roi_samples':35,'physical_min':min(x['physical_mad'] for x in x['roi']),'dot_min':min(x['dot_mad'] for x in x['roi']),'render_executado':False,'can_export':False}
