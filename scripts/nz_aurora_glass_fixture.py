import hashlib, json, re, pathlib, subprocess, zipfile
from types import MappingProxyType
MOTOR='reel-skills-aurora-glass'
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079'
PROOF_COMMIT='cf4d7f56246cced2491a22ff05587ef053fc5762'
SOURCE_SHA='900980926e77c7f284b8d0f7533fa49bd31ebb69f4f6afc103520934c73e16d4'
STAGE='aurora-glass-stage'
FPS=60; FRAMES=540; LAYOUT=(720,1280)
OPS=frozenset(('validar','check','render'))
ID=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z')
SHA=re.compile(r'[0-9a-f]{64}\Z')
def require(ok,msg='Aurora Glass contract rejected'):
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
# Presets are invented decorative volume trajectories, never hydrodynamic assertions.
# Each has distinct initial levels, transfer amount, timing, delay, and pulse geometry.
PRESETS={
 'cadencia-longa':{'upper':.71,'lower':.27,'amount':.42,'delay':.87,'dt':.08,'pulses':[(.42,.25,6.9)],'labels':['Nível inicial','Fluxo contínuo','Nível final']},
 'pulso-duplo':{'upper':.75,'lower':.23,'amount':.48,'delay':.72,'dt':.07,'pulses':[(.21,.18,2.6),(.27,4,3.15)],'labels':['Primeira passagem','Intervalo e retorno','Duas passagens']},
 'tres-ondas':{'upper':.80,'lower':.18,'amount':.50,'delay':.65,'dt':.07,'pulses':[(.13,.15,1.8),(.18,2.7,1.9),(.19,5.2,2.2)],'labels':['Primeira onda','Segunda onda','Terceira onda']},
}
def validate_piece(p):
 fields(p,('motor','tipo','fps','tema','parametros'))
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==FPS and p['tema']=='transferencia-decorativa')
 d=p['parametros'];fields(d,('sequencia',));require(type(d['sequencia'])is str and d['sequencia'] in PRESETS)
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
 x=decode(canonical(x));cfg=PRESETS[x['peca']['parametros']['sequencia']]
 return cfg,[{'id':k,'start_frame':i*180,'frames':180,'texto':line,'destaque':len(line.split())-1} for i,(k,line) in enumerate(zip(('origem','fluxo','destino'),cfg['labels']))]
def replace_once(src,old,new):
 require(src.count(old)==1,'Retained source anchor mismatch')
 return src.replace(old,new,1)


PLAN_SHA='49a2927cc5a7b49cc069775ceaac1e0626c36e14b6fbe4920e51d900681a5207'
PINNED_SHA={'scene.js':SOURCE_SHA,'plan.js':PLAN_SHA,'story-kit.js':'c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71','LICENSE':'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79','native-story.js':'269081a4c9d497e57046f02107acb37602b185107b7e68e884a03f8810080151','render.mjs':'21178d020184121d95b367f8f5609fe9919313962db04ed25b0704a6e9acf8bc'}
HTML=b'<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style></head><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>'
def read_pins(pinned):
 d=pathlib.Path(pinned);require(d.is_dir() and not d.is_symlink())
 files={}
 for n,h in PINNED_SHA.items():
  f=d/n;require(f.is_file() and not f.is_symlink());b=f.read_bytes();require(digest(b)==h);files[n]=b
 for k in ('field','glass','pill','word'):
  a=[l.strip() for l in files['native-story.js'].decode().splitlines() if l.strip().startswith('const '+k+' = ')]
  b=[l.strip() for l in files['scene.js'].decode().splitlines() if l.strip().startswith('const '+k+' = ')]
  require(len(a)==1 and a==b,'Native helper mismatch')
 return files
def compile_plan(raw,p):
 require(type(raw)is bytes and digest(raw)==PLAN_SHA);validate_piece(p);cfg=PRESETS[p['parametros']['sequencia']]
 src=raw.decode()
 edits=[
 ("label:'Origem'","label:"+json.dumps(cfg['labels'][0],ensure_ascii=False)),
 ("label:'Em fluxo'","label:"+json.dumps(cfg['labels'][1],ensure_ascii=False)),
 ("label:'Destino'","label:"+json.dumps(cfg['labels'][2],ensure_ascii=False)),
 ('delay=.78,dt=.07','delay='+str(cfg['delay'])+',dt='+str(cfg['dt'])),
 ('const D=t=>.57*smooth((t-.36)/7.46);','const D=t=>'+ '+'.join(str(a)+'*smooth((t-'+str(b)+')/'+str(c)+')' for a,b,c in cfg['pulses'])+';'),
 ('upper=.80-depart,lower=.18+arrive','upper='+str(cfg['upper'])+'-depart,lower='+str(cfg['lower'])+'+arrive'),
 ('progress:arrive/.57','progress:arrive/'+str(cfg['amount'])),
 ("title:'Aurora — fluxo de cor'","title:'Aurora — transferência decorativa'")]
 for a,b in edits:src=replace_once(src,a,b)
 return src.encode()
def compile_scene(raw):
 require(type(raw)is bytes and digest(raw)==SOURCE_SHA)
 # Keep exact glass, native field, vessels, couplings and visual physics; avoid implying actual measured volume.
 s=raw.decode();s=replace_once(s,"'FLUXO DE COR'","'FLUXO ILUSTRATIVO'")
 return s.encode()
def compile_renderer(raw):
 require(type(raw)is bytes and digest(raw)==PINNED_SHA['render.mjs'])
 s=raw.decode()
 s=replace_once(s,"const FPS=60,N=540,","const checkOnly=process.argv.includes('--check-only');\nconst FPS=60,N=540,")
 s=replace_once(s,"fs.mkdirSync(path.join(out,'frames'),{recursive:true});","fs.mkdirSync(checkOnly?out:path.join(out,'frames'),{recursive:true});")
 s=replace_once(s,"inspect=false){","inspect=false,mode='none'){")
 s=replace_once(s,"({t,quality,inspect})=>","({t,quality,inspect,mode})=>")
 s=replace_once(s,"return {data:c.toDataURL('image/jpeg',quality),state:s,qa};", """const small=window.__auroraROI||(window.__auroraROI=document.createElement('canvas'));small.width=180;small.height=320;
    const r=small.getContext('2d',{willReadFrequently:true});r.drawImage(c,0,0,180,320);let bytes=[];
    for(const [x,y,w,h] of [[25,90,44,49],[112,190,44,62]]){const p=r.getImageData(x,y,w,h).data;for(let i=0;i<p.length;i+=4)bytes.push(Math.round(.299*p[i]+.587*p[i+1]+.114*p[i+2]));}
    let exact=null;
    if(mode!=='none'){
      const raw=c.getContext('2d').getImageData(0,0,720,1280).data;
      if(mode==='save')window.__auroraSaved={raw,bytes};else{const o=window.__auroraSaved;exact={native:raw.length===o.raw.length&&raw.every((v,i)=>v===o.raw[i]),roi:bytes.length===o.bytes.length&&bytes.every((v,i)=>v===o.bytes[i])};}
    }
    return {data:c.toDataURL('image/jpeg',quality),state:s,qa,roi:btoa(String.fromCharCode(...bytes)),exact};""")
 s=replace_once(s,"{t:f/FPS,quality,inspect}","{t:f/FPS,quality,inspect,mode}")
 s=replace_once(s,"state:result.state,qa:result.qa};","state:result.state,qa:result.qa,roi:Buffer.from(result.roi,'base64'),exact:result.exact};")
 s=replace_once(s,"capture(f,.94,true);await page.evaluate(()=>window.renderAt(0));const b=await capture(f,.94,true)","capture(f,.94,true,'save');await page.evaluate(()=>window.renderAt(0));const b=await capture(f,.94,true,'compare')")
 s=replace_once(s,"state:a.state,luma:a.qa};","state:a.state,luma:a.qa,rgbaExact:b.exact?.native===true,roiExact:b.exact?.roi===true,stillSha:a.hash};")
 s=replace_once(s,"if(!row.same||!row.stateEqual)","if(!row.same||!row.stateEqual||!row.rgbaExact||!row.roiExact)")
 s=replace_once(s,"const hashes=[],begin=Date.now();","const hashes=[],rois=[],states=[],begin=Date.now();")
 s=replace_once(s,"hashes.push(a.hash);fs.writeFileSync","hashes.push(a.hash);rois.push(a.roi);states.push(a.state);if(!checkOnly)fs.writeFileSync")
 s=replace_once(s,"if(dup||new Set(hashes).size!==N)throw Error('native cadence duplicate');","""if(dup||new Set(hashes).size!==N)throw Error('native cadence duplicate');
 const ratios=[];for(let i=0;i+30<N;i+=18){const a=rois[i],b=rois[i+30];let changed=0;for(let j=0;j<a.length;j++)if(Math.abs(a[j]-b[j])>8)changed++;ratios.push(changed/a.length);}
 let streak=0,maxStatic=0,moved=0;for(let i=1;i<N;i++){if(rois[i].equals(rois[i-1]))streak++;else{streak=0;moved++;}maxStatic=Math.max(maxStatic,streak);}
 if(Math.min(...ratios)<=.002||maxStatic>=30||moved<450)throw Error('Physical reservoir ROI blocked');
 const quant=x=>JSON.stringify(x,(_,v)=>typeof v==='number'?Math.round(v*1e6)/1e6:v);
 const evidence={samples:N,unique:N,roiMoved:moved,maxStatic,lagRatios:ratios,minRatio:Math.min(...ratios),stateSha:hash(states.map(quant).join('\\n')),sourceFrameListSha:hash(hashes.join('\\n')),
 planSha:hash(fs.readFileSync(path.join(root,'plan.js'))),sceneSha:hash(fs.readFileSync(path.join(root,'scene.js'))),rendererSha:hash(fs.readFileSync(fileURLToPath(import.meta.url))),checkOnly,render_executado:!checkOnly};
 fs.writeFileSync(path.join(out,'physical.json'),JSON.stringify(evidence,null,2));
""")
 return s.encode()
def derive(x,pinned):
 x=decode(canonical(x));base=read_pins(pinned);cfg,shots=plan(x);pb=compile_plan(base['plan.js'],x['peca']);scene=compile_scene(base['scene.js'])
 brief=canonical(cfg);combined=b'\n'.join((pb,base['story-kit.js'],scene));renderer=compile_renderer(base['render.mjs'])
 files={'envelope.json':canonical(x),'brief.json':brief,'plan.js':pb,'scene.js':scene,'story-kit.js':base['story-kit.js'],'LICENSE':base['LICENSE'],'render.mjs':renderer,'index.html':HTML,'render-scene.mjs':combined}
 op=x['operacao'];rec={**x['pedido'],'envelope_schema':2,'operacao':op,'estado':'validated' if op=='validar' else 'aurora_glass_ready','sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],'source_pin':PIN,'source_proof_commit':PROOF_COMMIT,'sha256_fonte_historica':SOURCE_SHA,'sha256_fonte_adaptada':digest(scene),'sha256_plan_adaptado':digest(pb),'sha256_brief_canonica':digest(brief),'sha256_scene_compilada':digest(combined),'sha256_renderer_adaptado':digest(renderer),'layout':list(LAYOUT),'fps':FPS,'frames':FRAMES,'planos':shots,'render_interval':{'start_frame':0,'frames':FRAMES,'shot_id':None} if op=='render' else None,'originalidade':'ASSINATURA_SEQUENCIA_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','qa_tecnico':'PENDENTE','audio':'mudo','render_executado':False,'master':False,'can_export':False}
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



def signature(x):return x['peca']['parametros']['sequencia']
def check_local(stage_dir,receipt,pinned):
 import tempfile
 want,files=verify_stage(stage_dir,receipt,pinned);x=decode(files['envelope.json'])
 script=pathlib.Path(__file__).resolve().parent/'check_aurora_state.cjs'
 with tempfile.TemporaryDirectory() as td:
  p=pathlib.Path(td)/'plan.js';p.write_bytes(files['plan.js'])
  report=json.loads(subprocess.check_output(['node',str(script),str(p)],text=True))
 return {'samples':540,**report,'pixel_qa':False,'plan_sha256':want['sha256_plan_adaptado'],'source_sha256':want['sha256_fonte_adaptada'],'brief_sha256':want['sha256_brief_canonica'],'origin_sha256':want['origem_sha256_declarado']}
