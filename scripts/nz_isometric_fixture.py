"""Closed declarative isometric 2.5D native V3 proof adapter."""
import hashlib,json,re,subprocess,tempfile,os
from pathlib import Path
MOTOR='reel-skills-isometric-2-5d';STAGE='isometric-stage';READY='isometric_ready';FRAMES=540;FPS=60
SOURCE='35c7f6e372464da64c6de9ec58bd71b9351e60e3';PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079';META={'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'}
PRESETS={
 'caminho':{'title':'CAMINHO DA PRAÇA','subtitle':'Pavimento em duas frentes','order':[0,2,4,6,8,9,7,5,3,1],'cross':[0,1,2,3,4],'row_start':.16,'cross_start':.9,'truck_end':4.80,'bus_start':4.90,'bus_stop':7.75,'accel':.64,'brake':.65,'passenger':[5.45,8.10],'gardener':[4.4,8.55],'lawn':[1.05,2.35],'fountain':[2.10,3.45],'benches':[3.3,4.20],'tree_start':2.60},
 'jardim':{'title':'JARDIM DA ESQUINA','subtitle':'Canteiros e caminho em cruz','order':[9,8,7,6,5,4,3,2,1,0],'cross':[2,1,3,0,4],'row_start':.52,'cross_start':.16,'truck_end':3.8,'bus_start':5.0,'bus_stop':7.80,'accel':.66,'brake':.67,'passenger':[5.55,8.20],'gardener':[4.3,8.70],'lawn':[.72,2.25],'fountain':[1.30,2.75],'benches':[2.8,3.95],'tree_start':2.85},
}
PINS={'brief.js': 'b36bf532c0c0166cf0e4fe8a892d5d3f7f32b27b3f5f891b57540d10e6fbb2af', 'pixel-font.js': 'c99b85e8fcd6e001b01c8a22a8d79c33778536956c619cbfb37986b293010eea', 'story-kit.js': 'c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71', 'native-story.js': '42bf674ee487036dd9d8ea886dd93521226eb5fe0a4fd8083755c359f937b214', 'SKILL.md': '6a08d9a5a88edd9064f6274a5a9f931262e48fd4eec88058243f92d724f77f3a', 'LICENSE': 'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79', 'physics_gate.py': '84aa2af75e222a22b27d5bd51c3c50045652bba54614743f3b6e5d4c1f6499f3', 'package-lock.json': '1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f', 'package.json': '8026d2375799b135e87453f6b4e61564b389f9b9cca1cb5d33ec64cf2fb620c6', 'historical-workflow.yml': 'aa29d715e0630a5daef24a36e5fb287b4192a3cd4bc7f601cd2116f0092c373c', 'index.html': 'b9b41fe7480a66d6342d75bd51401d3a5531fb87b5b549ec5efb08f626b73cc1', 'prepare.py': 'fd8581b6287661e08579e5f923d1745d882f4d05d5573cbdad178139f4d4e31f', 'timeline.test.cjs': '0603c58c7b5e73390a99b7d2a1e9130bad25e3ad329157ee390515e3d8fe9b53', 'timeline.js': 'fb0d20700d6c37c0fb1e060c308800b0855e015ffe665417b765793944ece268', 'scene.js': '9c826cde306e87dca32109c336f19e186ebbaa09f54d370c7a7560d1c56e7528', 'render.mjs': 'e21e1f33ded63b1dc8f31fa6fe7ff5b2091dee4fb663babd2607763d58b49136', 'physical.test.cjs': '581650c666c968df2797433d1f85953d5da704da94a60738446e548b95f1b0b1', 'check_plan.py': '5e97caf53a46c78f28cfc6116a1d32d24bf1c98cfe7d7c0348c3da13d7e80da2', 'check_motion.cjs': '5327236dbfc8ca69183973e825064efe9716c6c7bab09067d766f756ad19d2cf', 'PROVENANCE.md': '4180c37f52c4d963be54a97cf4b3412b8b3fe6f7fabfef897db53036aa6ed625'}
def canonical(x):return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def digest(b):return hashlib.sha256(b).hexdigest()
def strict(b):
 def pairs(p):
  d={}
  for k,v in p:
   if k in d:raise ValueError('duplicate')
   d[k]=v
  return d
 return json.loads(b,object_pairs_hook=pairs,parse_constant=lambda _:(_ for _ in ()).throw(ValueError('invalid number')))
def require(ok,msg='Isometric rejected'):
 if not ok:raise ValueError(msg)
def exact(x,y):require(canonical(x)==canonical(y))
def keys(x,n):require(type(x)is dict and set(x)==set(n.split()))
def decode(b):
 require(type(b)is bytes and len(b)<=8192);x=strict(b)
 keys(x,'schema destino operacao pedido peca origem_sha256');exact(x['schema'],2);exact(x['destino'],'github-public-review')
 require(x['operacao'] in ('validar','check','render'))
 q=x['pedido'];keys(q,'schema id motor peca modo');exact(q['schema'],1);exact(q['motor'],MOTOR);exact(q['modo'],'prova')
 for n in ('id','peca'):require(type(q[n])is str and re.fullmatch('[a-z0-9][a-z0-9-]{2,63}',q[n]))
 p=x['peca'];keys(p,'motor tipo fps tema preset');exact(p['motor'],MOTOR);exact(p['tipo'],'prova');exact(p['fps'],60);exact(p['tema'],'praca-isometrica');require(type(p['preset'])is str and p['preset'] in PRESETS)
 exact(x['origem_sha256'],digest(canonical(p)));return x
def readpins(p):
 p=Path(p);out={}
 for n,h in PINS.items():
  f=p/n;require(f.is_file() and not f.is_symlink());b=f.read_bytes();require(digest(b)==h,'pin mismatch');out[n]=b
 return out
def once(s,a,b):require(s.count(a)==1,'anchor mismatch');return s.replace(a,b,1)
def js(x):return json.dumps(x,ensure_ascii=False,separators=(',',':'))
def derive(x,pin):
 x=decode(canonical(x));p=readpins(pin);cfg=PRESETS[x['peca']['preset']]
 timeline=p['timeline.js'].decode()
 timeline=once(timeline,'BUS_START=4.95,BUS_STOP=7.75,ACCEL=.64,BRAKE=.65','BUS_START='+str(cfg['bus_start'])+',BUS_STOP='+str(cfg['bus_stop'])+',ACCEL='+str(cfg['accel'])+',BRAKE='+str(cfg['brake']))
 timeline=once(timeline,'grow(t,-.35,3.6)','grow(t,-.35,'+str(cfg['truck_end'])+')')
 timeline=once(timeline,'walker(t,.02,2.06,5.55,8.15,5,true)','walker(t,.02,2.06,'+','.join(map(str,cfg['passenger']))+',5,true)')
 timeline=once(timeline,'walker(t,-2.92,1.94,4.3,8.5,3)','walker(t,-2.92,1.94,'+','.join(map(str,cfg['gardener']))+',3)')
 for name,old in [('lawn','grow(t,.95,2.13)'),('fountain','grow(t,2.2,3.45)'),('benches','grow(t,3.2,4.15)')]:timeline=once(timeline,old,'grow(t,'+','.join(map(str,cfg[name]))+')')
 # The paving order and exact timing are represented in the actual state, consumed directly by draw.
 # The failing caminho render has measured holds in four windows. Keep camera, road and actors unchanged.
 if x['peca']['preset']=='caminho':
  shutters=[{'x':-.55,'y':-1.79,'z':.28,'w':.86,'h':2.0,'start':3.50,'end':4.55},
            {'x':-3.98,'y':-1.78,'z':.15,'w':2.12,'h':1.80,'start':6.10,'end':7.30},
            {'x':2.38,'y':-1.80,'z':.12,'w':1.63,'h':1.45,'start':6.10,'end':7.30},
            {'x':.42,'y':-1.79,'z':.28,'w':.86,'h':2.0,'start':8.12,'end':9.45}]
 else:shutters=[]
 row_span=.82 if shutters else .49
 timeline=once(timeline,'return {t,truck:truckAt(t),','return {t,buildRow:'+js(cfg['order'])+'.map(i=>grow(t,'+str(cfg['row_start'])+'+i*.11,'+str(cfg['row_start']+row_span)+'+i*.11)),buildCross:'+js(cfg['cross'])+'.map(i=>grow(t,'+str(cfg['cross_start'])+'+i*.13,'+str(cfg['cross_start']+.58)+'+i*.13)),truck:truckAt(t),')
 timeline=once(timeline,'return {t,buildRow:','return {t,shutters:'+js(shutters)+'.map((h,i)=>({...h,id:i,lift:h.h*grow(t,h.start,h.end)})),buildRow:')
 timeline=once(timeline,"camera:[360,640,38],actors};","camera:[360,640,38],construction:{buildRow:s.buildRow,buildCross:s.buildCross,shutters:s.shutters},actors};")

 scene=p['scene.js'].decode()
 scene=once(scene,'const q=NZISO.grow(t,.16+i*.11,.65+i*.11);','const q=s.buildRow[i];')
 scene=once(scene,'const q=NZISO.grow(t,.76+i*.13,1.34+i*.13);','const q=s.buildCross[i];')
 if shutters:
  scene=once(scene,"const rise=.76*Math.sin(Math.PI*q),w=.847,h=.085+.10*Math.sin(Math.PI*q);","const rise=1.08*Math.sin(Math.PI*q),w=.847,h=.085+.10*Math.sin(Math.PI*q);")
  scene=once(scene,"w,.41*q,h,paving","w,.64*q,h,paving")
  shutter_draw="""  function storefrontShutter(g,h){
    const top=h.z+h.h,slat=.10;
    // Rigid slats slide along the facade rail; each disappears into a fixed roller housing.
    for(let j=0;j<Math.ceil(h.h/slat);j++){
      const z=h.z+j*slat+h.lift,visible=Math.min(.085,top-z);
      if(visible>1e-8)block(g,h.x,h.y,z,h.w,.065,visible,j%2?'#323b64':'#465684');
    }
    block(g,h.x-.035,h.y-.015,top,h.w+.07,.13,.13,'#4a4c78');
    block(g,h.x-.025,h.y-.008,h.z,.035,.09,h.h,'#4a4c78');
    block(g,h.x+h.w-.010,h.y-.008,h.z,.035,.09,h.h,'#4a4c78');
  }
"""
  scene=once(scene,"  const Z=0.012;",shutter_draw+"  const Z=0.012;")
  scene=once(scene,"    for(const [i,x,y] of [[0,-3.56,-.88]","    for(const h of s.shutters)add(h.x,h.y,h.w,.13,()=>storefrontShutter(g,h));\n    for(const [i,x,y] of [[0,-3.56,-.88]")
  scene=once(scene,"k.t<NZISO.BUS_STOP?'O ônibus está chegando':'Chegou! O bairro ganhou vida'","k.t<6?'O comércio começa a abrir':k.t<NZISO.BUS_STOP?'O ônibus chega, as lojas abrem':'Chegou! O bairro ganhou vida'")

 scene=once(scene,'NZISO.grow(t,2.55+i*.34,3.25+i*.34)','NZISO.grow(t,'+str(cfg['tree_start'])+'+i*.34,'+str(cfg['tree_start']+.7)+'+i*.34)')
 scene=once(scene,"'PRAÇA DO BAIRRO'",js(cfg['title']))
 scene=once(scene,"'Uma pequena transformação'",js(cfg['subtitle']))
 scene=once(scene,"'Chegam os materiais do jardim'",js('Pavimento em duas frentes' if x['peca']['preset']=='caminho' else 'Canteiros e caminho em cruz'))
 native=p['native-story.js'].decode();starts=('  const { seg,','  const iso =','  const tone =','  const block =','  const shadow =','  const tree =','  const ball =','  const flat =','  const slab =','  const grow =')
 parts=[line for line in native.splitlines() if line.startswith(starts)];require(len(parts)==len(starts))
 story=('(() => {\n'+'\n'.join(parts)+'\n'+scene+'\n})();\n').encode()
 brief=p['brief.js'].decode();brief=once(brief,"id:'nz-praca-do-bairro'",'id:'+js('nz-isometrico-'+x['peca']['preset']));brief=once(brief,"title:'Praça do bairro'",'title:'+js(cfg['title']));brief=once(brief,"line:'O bairro ganha uma praça.'",'line:'+js(cfg['subtitle']))
 files={'timeline.js':timeline.encode(),'scene.js':scene.encode(),'story.js':story,'brief.js':brief.encode(),'brief.json':canonical({'preset':x['peca']['preset'],**cfg}),'index.html':p['index.html'],'upstream/kit/story-kit.js':p['story-kit.js'],'upstream/kit/pixel-font.js':p['pixel-font.js'],'LICENSE':p['LICENSE'],'package.json':p['package.json'],'package-lock.json':p['package-lock.json'],'check_motion.cjs':p['check_motion.cjs'],'check_plan.py':p['check_plan.py'],'physics_gate.py':p['physics_gate.py'],'physical.test.cjs':p['physical.test.cjs'],'timeline.test.cjs':p['timeline.test.cjs'],'envelope.json':canonical(x)}
 renderer=p['render.mjs'].decode()
 renderer=once(renderer,"fs.mkdirSync(path.join(folder,'frames'),{recursive:true});","const checkOnly=process.argv.includes('--check-only');fs.mkdirSync(checkOnly?folder:path.join(folder,'frames'),{recursive:true});")
 anchor=" let hs=[],motion=[];"
 renderer=once(renderer,anchor,Path(__file__).with_name('isometric-native-check-fragment.js').read_text()+'\n'+anchor)
 renderer=once(renderer,'}finally{await browser.close();}',' }\n}finally{await browser.close();}')
 files['render.mjs']=renderer.encode()
 r={**x['pedido'],'envelope_schema':2,'operacao':x['operacao'],'estado':'validated' if x['operacao']=='validar' else READY,'sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],'source_pin':PIN,'source_proof_commit':SOURCE,'source_blob':'3ac8c112ca5c7a81234c2936fbc726375b06ad80','physics_gate_blob':'910bbb21d52f583c5442bbb32655892bdf898962','sha256_fonte_historica':PINS['scene.js'],'sha256_fonte_adaptada':digest(files['scene.js']),'sha256_plan_adaptado':digest(files['timeline.js']),'sha256_brief_canonica':digest(files['brief.json']),'sha256_scene_compilada':digest(story),'sha256_renderer_adaptado':digest(files['render.mjs']),'layout':[720,1280],'fps':60,'frames':540,'duration_seconds':9.0,'planos':[{'id':'bairro','start_frame':0,'frames':540}],'render_interval':{'start_frame':0,'frames':540,'shot_id':None} if x['operacao']=='render' else None,'originalidade':'IDENTIDADE_E_HASH_APENAS_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','qa_tecnico':'PENDENTE','audio':'mudo','render_executado':False,'master':False,'can_export':False,'check_nativo':False}
 return r,files
def stage(x,pin,out):
 r,files=derive(x,pin)
 if x['operacao']!='validar':
  d=Path(out).parent/STAGE;require(not d.exists() and not d.is_symlink());d.mkdir()
  for n,b in files.items():
   f=d/n;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b)
 return r
def stage_names(files):
 dirs=set()
 for n in files:
  for p in Path(n).parents:
   if str(p)!='.':dirs.add(str(p))
 return set(files)|dirs
def verify_stage(d,r,pin):
 d=Path(d);require(d.is_dir() and not d.is_symlink());e=d/'envelope.json';require(e.is_file() and not e.is_symlink());x=decode(e.read_bytes());expected,files=derive(x,pin);require(x['operacao']!='validar')
 require(set(r)-set(expected) in (set(),META));require(all(canonical(r.get(k))==canonical(v) for k,v in expected.items()))
 if META<=set(r):
  for n,l in [('git_commit',40),('request_sha256',64)]:require(type(r[n])is str and re.fullmatch('[0-9a-f]{'+str(l)+'}',r[n]))
  for n in ('history_entries','invalid_history_entries'):require(type(r[n])is int and r[n]>=0)
  require(type(r['edicao'])is dict and set(r['edicao'])=={'peca.json','montagem.json','parecer.json'} and all(type(h)is str and re.fullmatch('[0-9a-f]{64}',h) for h in r['edicao'].values()))
 require(set(str(f.relative_to(d)) for f in d.rglob('*'))==stage_names(files))
 for f in d.rglob('*'):require(not f.is_symlink())
 for n,b in files.items():f=d/n;require(f.is_file() and f.read_bytes()==b)
 return expected,files
def check_local(d,r,pin):
 e,_=verify_stage(d,r,pin);d=Path(d).resolve();subprocess.run(['node','--test',str(d/'timeline.test.cjs'),str(d/'physical.test.cjs')],cwd=d,capture_output=True,check=True,timeout=30)
 with tempfile.TemporaryDirectory() as tmp:
  t=Path(tmp);motion=t/'planned_trace.json';p=subprocess.run(['node',str(Path(__file__).with_name('check_isometric.cjs')),str(d),str(motion)],cwd=d,capture_output=True,text=True,check=True,timeout=30)
  q=strict(p.stdout.encode())
  subprocess.run(['node',str(d/'check_motion.cjs'),str(motion),str(t/'motion-receipt.json'),'--dry-run'],cwd=d,capture_output=True,check=True,timeout=30)
  subprocess.run(['python3',str(d/'check_plan.py'),str(motion),str(t/'physics-receipt.json')],cwd=d,env=os.environ|{'NZ_PHYSICS_DIR':str(d),'PYTHONDONTWRITEBYTECODE':'1'},capture_output=True,check=True,timeout=30)
  physical=strict((t/'motion-receipt.json').read_bytes());gate=strict((t/'physics-receipt.json').read_bytes())
 require(q['samples']==q['state_unique']==q['reverse_seeks']==540 and q['geometry'] is True and q['pixel_qa'] is False)
 require(physical['actual_seek_draw_state'] is False and physical['frames']==540 and physical['contactSamples']>700 and all(not z['issues'] and z['status']=='objective_checks_passed' for z in gate['reports']))
 q.update(physical=physical,physics_gate_reports=len(gate['reports']))
 for a,b in [('plan_sha256','sha256_plan_adaptado'),('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('renderer_sha256','sha256_renderer_adaptado'),('origin_sha256','sha256_peca_canonica')]:exact(q[a],e[b])
 return e|{'estado':'state_checked_local','kit_lock':'PASS','kit_checkout':False,'check_nativo_estados':q}
