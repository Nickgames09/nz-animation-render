import hashlib,json,re,pathlib,subprocess
MOTOR='reel-skills-glitch-cut'
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079'
PROOF_COMMIT='25c0fb85ffab4bccf7ea07ef8a419a62075430ef'
SOURCE_SHA='3abb564a5e85729e643393fb8266246da4cafc74dc39fa9394033b8cfba67d1b'
STAGE='glitch-cut-stage'
FPS=60;FRAMES=540;LAYOUT=(720,1280)
OPS=frozenset(('validar','check','render'))
ID=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z')
SHA=re.compile(r'[0-9a-f]{64}\Z')
def require(ok,msg='Glitch Cut contract rejected'):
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

PROFILES={'retorno-esquerda':(150,-155,-.17,'Carta retorna à esquerda'),'cruzada-esquerda':(570,-155,.17,'Carta cruza à esquerda'),'retorno-direita':(570,155,.17,'Carta retorna à direita')}
SEEK=[0,1,163,165,170,270,367,369,374,539]
FLASH=list(range(163,172))+list(range(367,376))
def validate_piece(p):
 fields(p,('motor','tipo','fps','tema','perfil'))
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==60 and p['tema']=='postal-ficticio')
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

PINNED_SHA={'package.json':'8026d2375799b135e87453f6b4e61564b389f9b9cca1cb5d33ec64cf2fb620c6','package-lock.json':'1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f','scene.js':SOURCE_SHA,'plan.js':'f4e51f587efb869a524fd42a2314732389dc787729535977e23f4b06a75b83d9','plan.test.mjs':'c77d8bbab195f6b7345748449fd81e72ca5af18f46f1d3c1d75e836686013126','story-kit.js':'c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71','LICENSE':'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79','render.mjs':'5a0763da55f6cd68fa5329c4be8c33db3d38ccb85c1722564677332672cb1f9e','luma-profile.mjs':'822b62f37352581dab22d5e9e9a5a611ee27a095d6e9f9b52360f65937630436','qa.py':'950715db1ad0447600f6ac62fd16333aceb6f8711c075f7a4a21c14aa82ee0bb','spec.json':'8c2c62ac2503a968aac554e16f99ddf9f5b2605a0e2618e46b0b2d81b0d3b62f'}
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
 start,exit,rot,title=PROFILES[p['perfil']]
 src=raw.decode()
 if exit<0:src=replace_once(src,"g.strokeRect(352,422,328,252)","g.strokeRect(40,422,328,252)")
 return replace_once(src,"function post(g,k){","window.nzPhysicalAt=(g,t)=>draw(g,{t});\nfunction post(g,k){").encode()
def compile_plan(raw,p):
 require(digest(raw)==PINNED_SHA['plan.js']);validate_piece(p)
 start,exit,rot,title=PROFILES[p['perfil']]
 src=replace_once(raw.decode(),'x:mix(150,360,u)',f'x:mix({start},360,u)')
 src=replace_once(src,'rot:-.17*(1-u)',f'rot:{rot}*(1-u)')
 src=replace_once(src,'x:360+155*exit',f'x:360+({exit})*exit')
 src=replace_once(src,'"Carta, dobra, segue"',json.dumps(title,ensure_ascii=False))
 return src.encode()
def compile_renderer(raw):
 require(digest(raw)==PINNED_SHA['render.mjs'])
 s=raw.decode()
 s=replace_once(s,"const FPS=spec.fps,N=spec.frames,out=path.join(root,'out');fs.mkdirSync(path.join(out,'frames'),{recursive:true});","const checkOnly=process.argv.includes('--check-only');const FPS=spec.fps,N=spec.frames,out=path.join(root,'out');fs.mkdirSync(checkOnly?out:path.join(out,'frames'),{recursive:true});")
 gate=""" const roi=[];const samples=Array.from({length:34},(_,i)=>30+i*15).concat(539);
 for(const f of samples){const r=await page.evaluate(({f,fps})=>{
  
  const mini=document.createElement('canvas');mini.width=180;mini.height=320;const m=mini.getContext('2d',{willReadFrequently:true});
  function read(c){m.clearRect(0,0,180,320);m.drawImage(c,0,0,180,320);const p=m.getImageData(9,76,162,143).data;return Array.from({length:p.length/4},(_,i)=>.299*p[4*i]+.587*p[4*i+1]+.114*p[4*i+2]);}
  function mad(a,b){return a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length;}
  function sample(i){const t=i/fps;const source=document.createElement('canvas');source.width=720;source.height=1280;window.nzPhysicalAt(source.getContext('2d'),t);const p=read(source);window.renderAt(t);return [p,read(document.getElementById('c'))];}
  const a=sample(f-30),b=sample(f);
  return {f,physical_mad:mad(a[0],b[0]),final_mad:mad(a[1],b[1])};
 },{f,fps:FPS});roi.push(r);if(!(r.physical_mad>=1&&r.final_mad>=1))throw Error('lag30 motion floor '+JSON.stringify(r));}
 if(errors.length)throw Error(errors.join(' | '));
 const flash=[];for(const f of [...Array.from({length:9},(_,i)=>163+i),...Array.from({length:9},(_,i)=>367+i)]){
  const q=await page.evaluate(({f,fps})=>{const m=document.createElement('canvas');m.width=180;m.height=320;const g=m.getContext('2d',{willReadFrequently:true});
   function read(i){window.renderAt(i/fps);g.clearRect(0,0,180,320);g.drawImage(document.getElementById('c'),0,0,180,320);const p=g.getImageData(0,0,180,320).data;return Array.from({length:p.length/4},(_,j)=>.299*p[4*j]+.587*p[4*j+1]+.114*p[4*j+2]);}
   const a=read(f-1),b=read(f);let big=0,sum=0;for(let i=0;i<a.length;i++){const d=Math.abs(a[i]-b[i]);sum+=d;if(d>=50)big++;}return {f,fraction:big/a.length,mean:sum/a.length};
  },{f,fps:FPS});flash.push(q);if(q.fraction>.08||q.mean>10)throw Error('unsafe cut luma '+JSON.stringify(q));}
 if(errors.length)throw Error(errors.join(' | '));
 const bind={source_sha256:hash(fs.readFileSync(path.join(root,'scene.js'))),brief_sha256:hash(fs.readFileSync(path.join(root,'brief.json'))),renderer_sha256:hash(fs.readFileSync(fileURLToPath(import.meta.url)))};
 fs.writeFileSync(path.join(out,'native-check.json'),JSON.stringify({mode:checkOnly?'check-only':'pre-render',seek:qa,roi,flash,render_executado:false,...bind},null,2));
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
 rec={**x['pedido'],'envelope_schema':2,'operacao':op,'estado':'validated' if op=='validar' else 'glitch_ready','sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],'source_pin':PIN,'source_proof_commit':PROOF_COMMIT,'sha256_fonte_historica':SOURCE_SHA,'sha256_fonte_adaptada':digest(scene),'sha256_brief_canonica':digest(brief),'sha256_scene_compilada':digest(combined),'sha256_renderer_adaptado':digest(renderer),'layout':list(LAYOUT),'fps':FPS,'frames':FRAMES,'planos':[{'id':v,'start_frame':start,'frames':length} for v,start,length in (('carta',0,165),('dobra',165,204),('segue',369,171))],'render_interval':{'start_frame':0,'frames':540,'shot_id':None} if op=='render' else None,'originalidade':'IDENTIDADE_E_HASH_APENAS_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','qa_tecnico':'PENDENTE','audio':'mudo','render_executado':False,'master':False,'can_export':False}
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
 script=pathlib.Path(__file__).resolve().parent/'check_glitch_cut_geometry.cjs'
 try:
  p=subprocess.run(['node',str(script),str(pathlib.Path(stage_dir)/'work'/MOTOR)],capture_output=True,text=True,check=True,timeout=30)
  q=json.loads(p.stdout)
 except (subprocess.SubprocessError,OSError,json.JSONDecodeError) as e:raise ValueError('Local state check blocked: '+str(e)) from e
 require(q.get('samples')==540 and q.get('state_unique')==540 and q.get('reverse_seeks')==540 and q.get('bursts')==16 and q.get('max_alpha',1)<=.31 and q.get('contact_frames',0)>=4 and q.get('max_stamp_gap',1)<1e-8 and q.get('phase_travel_min',0)>150 and q.get('window_travel_min',0)>80 and q.get('window_step_min',0)>.20)
 require(q.get('pixel_qa') is False and q.get('source_sha256')==want['sha256_fonte_adaptada'] and q.get('brief_sha256')==want['sha256_brief_canonica'])
 return dict(want,estado='state_checked_local',check_nativo_estados=q,kit_lock='PASS',kit_checkout=False,check_nativo=False)

def validate_native_check(raw,receipt):
 """Gate for trusted runner evidence only; this does not establish provenance/attestation."""
 require(type(raw)is bytes and 0<len(raw)<100000)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=const)
 fields(x,('mode','seek','roi','flash','source_sha256','brief_sha256','renderer_sha256','render_executado'))
 require(x['mode']==('check-only' if receipt['operacao']=='check' else 'pre-render') and x['render_executado'] is False)
 for k,r in [('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('renderer_sha256','sha256_renderer_adaptado')]:
  require(x[k]==receipt[r])
 require(type(x['seek'])is list and len(x['seek'])==10)
 require(type(x['roi'])is list and len(x['roi'])==35);require(type(x['flash'])is list and len(x['flash'])==18)
 for row,f in zip(x['seek'],SEEK):
  fields(row,('f','same','stateEqual','state','luma'))
  require(type(row['f'])is int and row['f']==f and row['same'] is True and row['stateEqual'] is True)
  q=row['state'];fields(q,('t','frame','phase','card','envelope','flap','lift','tip','stamp','sealed','imprint','glitch','alpha','camera'))
  require(type(q['frame'])is int and q['frame']==f and type(q['phase'])is int and q['phase'] in (0,1,2))
  require(type(q['glitch'])is bool and type(q['sealed'])is bool and q['camera']==[1,0,0,1,0,0] and type(q['alpha']) in (int,float) and 0<=q['alpha']<=.31)
  for key,keys in [('card',('x','y','rot','visible')),('envelope',('x','y','rot')),('stamp',('x','y','show','contact','press'))]:fields(q[key],keys)
  l=row['luma'];fields(l,('mean','min','max','bright'))
  require(all(type(z) in (int,float) for z in l.values()) and 0<=l['min']<=l['mean']<=l['max']<=255 and .15<=l['bright']<=1 and l['mean']>=20 and l['max']-l['min']>=60)
 for row,f in zip(x['roi'],list(range(30,526,15))+[539]):
  fields(row,('f','physical_mad','final_mad'))
  require(type(row['f'])is int and row['f']==f and all(type(row[k]) in (int,float) and 1<=row[k]<=255 for k in ('physical_mad','final_mad')))
 for row,f in zip(x['flash'],FLASH):
  fields(row,('f','fraction','mean'));require(type(row['f'])is int and row['f']==f and type(row['fraction']) in (int,float) and 0<=row['fraction']<=.08 and type(row['mean']) in (int,float) and 0<=row['mean']<=10)
 return {'flash_samples':18,'flash_fraction_max':max(r['fraction'] for r in x['flash']),'flash_mean_max':max(r['mean'] for r in x['flash']),'seek_exact':True,'samples':10,'roi_samples':35,'physical_min':min(x['physical_mad'] for x in x['roi']),'final_min':min(x['final_mad'] for x in x['roi']),'render_executado':False,'can_export':False}
