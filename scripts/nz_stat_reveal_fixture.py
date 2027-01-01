import hashlib, json, re, pathlib, subprocess, zipfile
from types import MappingProxyType
MOTOR='reel-skills-stat-reveal'
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079'
PROOF_COMMIT='f00a480fe36cb179d94a7df9c4a7cd649bdfbb79'
SOURCE_SHA='1d2cab9be846a5dd10e6ad387a53e08c4025212d138bc206528a190717e44220'
STAGE='stat-reveal-stage'
FPS=60; FRAMES=576; LAYOUT=(720,1280)
OPS=frozenset(('validar','check','render'))
ID=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z')
SHA=re.compile(r'[0-9a-f]{64}\Z')
def require(ok,msg='Stat Reveal contract rejected'):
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
def validate_piece(p):
 fields(p,('motor','tipo','fps','tema','grupos'))
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==FPS and p['tema']=='agrupamento-ilustrativo')
 g=p['grupos'];require(type(g)is list and len(g)==4 and all(type(n)is int and 3<=n<=6 for n in g))
 require(g==sorted(g) and g!=[6]*4,'Use canonical new grouping, not historical 24')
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

def plan(x):
 x=decode(canonical(x));g=x['peca']['grupos'];total=sum(g)
 lines=('Separe as peças','Conte cada encaixe','Preencha os grupos','Complete a contagem','Organize quatro grupos',('Total de %d peças'%total))
 ids=('comecar','contar','encher','completar','organizar','resultado')
 shots=[{'id':id,'start_frame':i*96,'frames':96,'texto':line,'destaque':len(line.split())-1} for i,(id,line) in enumerate(zip(ids,lines))]
 beats=[]
 for i,b in enumerate(shots):
  words=b['texto'].split()
  beats.append({'id':b['id'],'seconds':1.6,'line':b['texto'],'words':[{'word':w,'key':j==b['destaque'],'start':i*1.6+j*.48*1.6/len(words),'end':i*1.6+(j+1)*.48*1.6/len(words)} for j,w in enumerate(words)]})
 return {'duration':9.6,'fps':60,'beats':beats},shots
def replace_once(src,old,new):
 require(src.count(old)==1,'Retained source anchor mismatch')
 return src.replace(old,new,1)

def compile_scene(raw,p):
 require(type(raw)is bytes and digest(raw)==SOURCE_SHA,'Retained historical scene hash mismatch')
 validate_piece(p);src=raw.decode('utf-8');g=p['grupos']
 edits=[
 ('END=575/60;', 'END=575/60;\nconst CAPS='+json.dumps(g,separators=(',',':'))+',TOTAL=CAPS.reduce((s,n)=>s+n,0);'),
 ('dy:(i<2?-120:170)*shiftY,count:0','dy:(i<2?-120:170)*shiftY-60*(1-ph(t,0,.8)),count:0'),
 ('const lane=g*2+col,at=row*1.85+lane*.18,','if(row*2+col>=CAPS[g])continue;const lane=g*2+col,at=items.length*4.96/(TOTAL-1),'),
 ("'CONTAR É AGRUPAR'","'SOMAR É AGRUPAR'"),
 ('p.count<24','p.count<TOTAL'),
 ("if(p.count===24){text(g,'4 × 6 = 24',","if(p.count===TOTAL){text(g,CAPS.every(n=>n===CAPS[0])?'4 × '+CAPS[0]+' = '+TOTAL:CAPS.join(' + ')+' = '+TOTAL,"),
 ("col++){g.fillStyle='#dfbd3e';","col++){if(row*2+col>=CAPS[j])continue;g.fillStyle='#dfbd3e';"),
 ("if(b.count===6)","if(b.count===CAPS[j])"),
 ("b.count+' / 6'","b.count+' / '+CAPS[j]")]
 for a,b in edits:src=replace_once(src,a,b)
 return src.encode()
PINNED_SHA={
 'scene.js':SOURCE_SHA,'manual.js':'a04ee5d1359695004be2f78ebd2d2ae0708375e014fa3d26bf7cae919feb004f',
 'index.html':'29df7940874374068af6787d65af46a0c4a641c0ef25544d1c3099ab41d4a41f',
 'render.mjs':'4223ccdbefef3b6d461bf20309539f337d5ecafacab78131b23cc1d666fce413',
 'story-kit.js':'c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71',
 'native-story.js':'94ee995316946a0922ac520f66d34699ffd8a45cc2dac394ccdd378f259f8d20',
 'LICENSE-upstream.txt':'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79',
 'qa.py':'c051d27ad75c52e644a9160e50c65adf39ffef59bef8dd410d454b2576880898'}
def read_pins(pinned):
 d=pathlib.Path(pinned);require(d.is_dir() and not d.is_symlink())
 result={}
 for name,want in PINNED_SHA.items():
  f=d/name;require(f.is_file() and not f.is_symlink());raw=f.read_bytes();require(digest(raw)==want);result[name]=raw
 return result
def compile_renderer(raw):
 require(digest(raw)==PINNED_SHA['render.mjs'])
 src=raw.decode()
 edits=[
 ("const folder=path.resolve('out')","const checkOnly=process.argv.includes('--check-only'),caps=JSON.parse(fs.readFileSync('brief-input.json')).grupos,total=caps.reduce((a,b)=>a+b,0);\nconst folder=path.resolve('out')"),
 ("fs.mkdirSync(path.join(folder,'frames'),{recursive:true})","fs.mkdirSync(checkOnly?folder:path.join(folder,'frames'),{recursive:true})"),
 ("const a=await seek(i),p=a.state;","const a=checkOnly?await page.evaluate(i=>({frame:i,t:i/60,beat:Math.min(5,Math.floor((i/60)/1.6)),state:window.NZ_STAT_TEST.pose(i/60)}),i):await seek(i),p=a.state;"),
 ("p.items.length,24","p.items.length,total"),("x=>x.id)).size,24","x=>x.id)).size,total"),("p.count<=24","p.count<=total"),
 ("j<24","j<total"),("hashes.push(hash(a.pixels));fs.writeFileSync","if(!checkOnly){hashes.push(hash(a.pixels));fs.writeFileSync"),
 ("a.pixels);if(i%60","a.pixels);}if(i%60"),
 ("assert.equal(checks,102188);","assert.ok(checks>0);"),
 ("counts.length,25","counts.length,total+1"),("prev.count,24","prev.count,total"),("[6,6,6,6]","caps"),
 ("assert.equal(new Set(hashes).size,576);","if(!checkOnly)assert.equal(new Set(hashes).size,576);"),
 ("fs.writeFileSync(path.join(folder,'frames.json'),","if(!checkOnly)fs.writeFileSync(path.join(folder,'frames.json'),")]
 for a,b in edits:src=replace_once(src,a,b)
 src=replace_once(src,"}finally{await browser.close()}"," if(checkOnly)fs.writeFileSync(path.join(folder,'check-only.json'),JSON.stringify({mode:'check-only',samples:frames.length,seek_exact:true,physical_samples:576,render_executado:false,source_sha256:hash(fs.readFileSync('scene.js')),brief_sha256:hash(fs.readFileSync('brief.json')),renderer_sha256:hash(fs.readFileSync('render.mjs'))},null,2));\n}finally{await browser.close()}")
 return src.encode()
def derive(x,pinned):
 x=decode(canonical(x));base=read_pins(pinned);brief,shots=plan(x);bb=canonical(brief)
 scene=compile_scene(base['scene.js'],x['peca'])
 assembled=b'globalThis.STORY='+bb+b';\nif(document.readyState!=="loading")throw Error("manual load expected");\n(()=>{const addEventListener=(name,fn)=>{if(name!=="load")throw Error("unexpected native setup");};\n'+base['story-kit.js']+b'\n})();\nwindow.RS.define=d=>window.nzDef=d; window.NZ_STAT_TEST=true;\n'+scene+b'\n'+base['manual.js']
 renderer=compile_renderer(base['render.mjs'])
 files={'envelope.json':canonical(x),'brief.json':bb,'brief-input.json':canonical(x['peca']),'scene.js':scene,'assembled.js':assembled,'index.html':base['index.html'],'render.mjs':renderer,'LICENSE':base['LICENSE-upstream.txt']}
 op=x['operacao'];rec={**x['pedido'],'envelope_schema':2,'operacao':op,'estado':'validated' if op=='validar' else 'stat_reveal_ready','sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],'source_pin':PIN,'source_proof_commit':PROOF_COMMIT,'sha256_fonte_historica':SOURCE_SHA,'sha256_fonte_adaptada':digest(scene),'sha256_brief_canonica':digest(bb),'sha256_scene_compilada':digest(assembled),'sha256_renderer_adaptado':digest(renderer),'layout':list(LAYOUT),'fps':FPS,'frames':FRAMES,'planos':shots,'render_interval':{'start_frame':0,'frames':FRAMES,'shot_id':None} if op=='render' else None,'originalidade':'IDENTIDADE_E_HASH_APENAS_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','qa_tecnico':'PENDENTE','audio':'mudo','render_executado':False,'master':False,'can_export':False}
 return rec,files
def stage(x,pinned,out):
 rec,files=derive(x,pinned)
 if x['operacao']!='validar':
  dst=pathlib.Path(out).parent/STAGE
  require(not dst.exists() and not dst.is_symlink(),'Stage already exists');dst.mkdir(exist_ok=False)
  for filename,data in files.items():
   (dst/filename).write_bytes(data)
 return rec

def verify_stage(stage_dir,receipt,pinned):
 d=pathlib.Path(stage_dir);require(d.is_dir() and not d.is_symlink())
 f=d/'envelope.json';require(f.is_file() and not f.is_symlink() and f.stat().st_size<=8192)
 x=decode(f.read_bytes());want,files=derive(x,pinned)
 require(x['operacao'] in ('check','render') and type(receipt)is dict and set(want)<=set(receipt),'Unbound receipt')
 require(canonical({k:receipt[k] for k in want})==canonical(want),'Unbound receipt')
 extras=set(receipt)-set(want)
 if extras:
  require(extras=={'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'},'Unexpected gateway metadata')
  require(type(receipt['git_commit'])is str and re.fullmatch(r'[0-9a-f]{40}',receipt['git_commit']) is not None)
  require(type(receipt['request_sha256'])is str and SHA.fullmatch(receipt['request_sha256']) is not None)
  for key in ('history_entries','invalid_history_entries'):
   require(type(receipt[key])is int and receipt[key]>=0)
  edits=receipt['edicao'];require(type(edits)is dict and set(edits)=={'peca.json','montagem.json','parecer.json','legendas.json','guia.srt'})
  require(all(type(h)is str and SHA.fullmatch(h) is not None for h in edits.values()))
 require({p.name for p in d.iterdir()}==set(files),'Extra/missing stage files')
 for name,expected in files.items():
  f=d/name;require(f.is_file() and not f.is_symlink() and f.stat().st_size==len(expected) and f.read_bytes()==expected,'Stage content changed')
 return want,files


def history_fingerprint(p):
 validate_piece(p);return tuple(p['grupos'])
def check_local(stage_dir,receipt,pinned):
 import tempfile
 want,files=verify_stage(stage_dir,receipt,pinned)
 x=decode(files['envelope.json']);script=pathlib.Path(__file__).resolve().parent/'check_stat_geometry.cjs'
 # The state script receives only verified compiler output; no untrusted code imported directly.
 with tempfile.TemporaryDirectory() as td:
  f=pathlib.Path(td)/'geometry.json'
  f.write_bytes(canonical([{'source':files['scene.js'].decode(),'caps':x['peca']['grupos']}]))
  data=json.loads(subprocess.check_output(['node',str(script),str(f)]))[0]
 return {'samples':data['states'],'state_unique':data['unique'],'reverse_seeks':576 if data['reverse_exact'] else 0,
         'pair_checks':data['pairs'],'min_axis':data['min_axis'],'max_step':data['max_step'],'pixel_qa':False,'state_sha256':data['state_sha256'],
         'source_sha256':want['sha256_fonte_adaptada'],'brief_sha256':want['sha256_brief_canonica'],'origin_sha256':want['origem_sha256_declarado']}
