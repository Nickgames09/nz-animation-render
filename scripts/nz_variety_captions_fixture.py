"""Closed neutral calibration trace, exact native manual Variety caption compositor."""
import argparse,hashlib,json,re,subprocess,tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];REL=Path('engines/reel/variety-captions-gateway')
MOTOR='reel-skills-variety-captions';STAGE='variety-captions-stage';READY='variety_captions_ready';FRAMES=576;FPS=60
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079';PROOF='153d2de18a8c83c5eb6c9a7ff65515f6166e35d7';RUN=53107007683;STYLE='styles/flat-and-sticker/variety-captions/'
HISTORICAL_SCENE_SHA='5537357a7667e227a9cba072cd0b0f6d7bafbc6ecf58de907aacfcbe78f641be';UPSTREAM_SHA='a640fc1cf258a83832699fc0397e7b61589770fc997648d830a0d754ebc000d6'
HASHES={'caption-native.js':'76faab1754395a2efa8d9318acc3bd3c2864d6bd36cc64ca1b4077918c0b381b','motion-native.js':'6591155428e21c4b47ea9268d67a70051f37be3ea40dc88545ed271549dde314','manual-variety.js':'5ed4187a8708ccca7b84e29148012f7278f943ce9bb6d95ac068b32b18498448','mask-engine.js':'a2639fb00e3ce24babd431383f8f61de1ce0bc3306cbdba2f91ba4360aa2fe11','check.cjs':'2b9ac2707c9b2f6a5b74e55161e294c94228a9ff87e519ac1dcd801be76b61ff'}
PRESETS={'escada-aberta':{'vertices':[[330,445],[405,445],[405,500],[320,500],[320,555],[430,555],[430,615],[330,615],[330,675],[450,675],[450,735]],'labels':['Fase A','Pulso 01','Setor B','Traço 02','Eixo C','Medida 03']},'contorno-fechado':{'vertices':[[360,490],[436.412083,514.827791],[483.637347,579.827791],[483.637347,660.172209],[436.412083,725.172209],[360,750],[283.587917,725.172209],[236.362653,660.172209],[236.362653,579.827791],[283.587917,514.827791],[360,490]],'labels':['Fase B','Arco 01','Setor C','Arco 02','Eixo D','Controle 03']}}
# Opt into the same native readback policy used by the proven Chalkboard
# Canvas path, but only on this manual renderer's main canvas before first use.
# The drawing/typography source and exact historical manual adapter stay intact.
CONTEXT_JS=b"""(function preferManualReadback(){
 if(document.readyState!=='loading')throw Error('Manual context must initialize before native load');
 const c=document.getElementById('c'),g=c.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'});
 if(!g)throw Error('Native Canvas2D unavailable');
 const a=g.getContextAttributes();
 if(!a||a.willReadFrequently!==true||a.colorSpace!=='srgb')throw Error('Manual native sRGB readback context unavailable');
})();
"""
SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z');HEX=re.compile(r'[0-9a-f]{64}\Z')
def require(ok,msg='Contrato Variety Captions rejeitado'):
 if not ok:raise ValueError(msg)
def canonical(x):return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def digest(b):return hashlib.sha256(b).hexdigest()
def fields(x,k):require(type(x)is dict and set(x)==set(k))
def unique(p):
 r={}
 for k,v in p:require(k not in r);r[k]=v
 return r
def decode(raw,stem=None):
 require(type(raw)is bytes and 0<len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=lambda _:require(False));fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in ('validar','check','render'))
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));fields(p,('motor','tipo','fps','tema','preset'))
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(r['id']==stem)
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==60 and p['tema']=='marcacao-geometrica' and type(p['preset'])is str and p['preset'] in PRESETS)
 require(type(x['origem_sha256'])is str and x['origem_sha256']==digest(canonical(p)));return x
def signature(x):return PRESETS[decode(canonical(x))['peca']['preset']]['vertices']
def originals(root):
 d=Path(root)/REL;out={}
 for n,h in HASHES.items():
  p=d/n;require(p.is_file() and not p.is_symlink());v=p.read_bytes();require(digest(v)==h);out[n]=v
 return out
def plan(p):
 cfg=PRESETS[p];beats=[];shots=[]
 for i,line in enumerate(cfg['labels']):
  words=line.split();require(len(line)<=13 and 1<=len(words)<=3)
  m=[dict(word=w,key=j==len(words)-1,start=i*1.6+j*1.6/len(words),end=i*1.6+(j+1)*1.6/len(words)) for j,w in enumerate(words)]
  beats.append(dict(id='fase-'+str(i+1),seconds=1.6,line=line,words=m));shots.append(dict(id='fase-'+str(i+1),start_frame=i*96,frames=96,texto=line,destaque=len(words)-1))
 return dict(duration=9.6,fps=60,beats=beats),shots
def build(x,src):
 x=decode(canonical(x));p=x['peca'];cfg=PRESETS[p['preset']];brief,shots=plan(p['preset'])
 # Exact native caption paint and generic arc-length contact path. New palette and probe are technical design only.
 pre='(()=>{\nconst {seg,lerp,clamp,hash,E,disc}=RS,F=\'"Arial Rounded MT Bold", "Arial Black", Arial, sans-serif\',D="#243746",GR=[["#60abc7","#267b96"],["#e4af5a","#aa6f24"],["#bb93d5","#8452ad"],["#73c4a1","#2a8b67"],["#8eaae4","#4f6dad"],["#ec987a","#c15a38"]];\nconst V='+json.dumps(cfg['vertices'],separators=(',',':'))+';\n'
 story=(pre+src['motion-native.js'].decode()+src['caption-native.js'].decode()+src['mask-engine.js'].decode()+'})();\n').encode()
 require(story.count(b'RS.define(')==1 and b'RS.cues=()=>[]' in story)
 f={'request.json':canonical(x),'config.json':canonical(cfg),'brief.json':canonical(brief),'story.js':story,'manual-variety.js':src['manual-variety.js'],'context.js':CONTEXT_JS}
 r={**x['pedido'],'envelope_schema':2,'operacao':x['operacao'],'estado':READY if x['operacao']!='validar' else 'validated','sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],'source_proof_commit':PROOF,'source_pin':PIN,'mode':'rs-manual-direct-caption','sha256_fonte_historica':HISTORICAL_SCENE_SHA,'sha256_fonte_adaptada':digest(story),'sha256_brief_canonica':digest(f['brief.json']),'config_sha256':digest(f['config.json']),'manual_sha256':HASHES['manual-variety.js'],'context_sha256':digest(CONTEXT_JS),'caption_native_sha256':HASHES['caption-native.js'],'sha256_envelope_canonico':digest(f['request.json']),'stage_hashes':{k:digest(v) for k,v in f.items()},'preset':p['preset'],'layout':[720,1280],'fps':60,'frames':576,'planos':shots,'render_interval':{'start_frame':0,'frames':576,'shot_id':None} if x['operacao']=='render' else None,'originalidade':'ASSINATURA_TRACO_NUMERICO_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','qa_tecnico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,f
def stage(x,root,out):
 r,f=build(x,originals(root))
 if x['operacao']!='validar':
  d=out.parent/STAGE;d.mkdir(exist_ok=False)
  for n,b in f.items():(d/n).write_bytes(b)
 return r
def verify_stage(d,r,root):
 require(d.is_dir() and not d.is_symlink());f={}
 for p in d.iterdir():require(p.is_file() and not p.is_symlink());f[p.name]=p.read_bytes()
 x=decode(f['request.json']);a,b=build(x,originals(root));require(f==b and all(k in r and canonical(r[k])==canonical(v) for k,v in a.items()))
 require(set(r)-set(a) in (set(),{'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'}));return x
def gate(q):
 require(q['states']==q['reverse']==q['unique']==576 and q['contacts']==482 and q['segments']==10 and q['captionChecks']==576 and .1<q['minTipStep']<=q['maxTipStep']<6 and q['pathLength']>0)
 x0,y0,x1,y1=q['bounds'];require(70<x0<x1<700 and 200<y0<y1<890 and HEX.fullmatch(q['state_sha256']))
def physical(f,root):
 originals(root)
 with tempfile.TemporaryDirectory() as t:
  d=Path(t);(d/'brief.json').write_bytes(f['brief.json']);(d/'story.js').write_bytes(f['story.js'])
  q=json.loads(subprocess.check_output(['node',str(Path(root)/REL/'check.cjs'),str(d/'brief.json'),str(d/'story.js')],text=True,timeout=30));gate(q);return q
def native_evidence(r):
 require(r['motor']==MOTOR and r['kit_lock']=='PASS' and r['kit_checkout'] is True and r['mode']=='rs-manual-direct-caption')
 a,b=r['check_nativo_estados'],r['check_nativo_browser'];require(a['samples']==576 and a['boundary_cases']==2 and len(a['cases'])==2 and {c['preset'] for c in a['cases']}==set(PRESETS))
 for q in a['cases']:gate(q)
 selected=next(c for c in a['cases'] if c['preset']==r['preset']);require(a['selected']==selected and len({c['state_sha256'] for c in a['cases']})==2 and b['state_sha256']==selected['state_sha256'])
 require(b['samples']==b['unique']==576 and b['native_seek_exact']==10 and b['native_rgba_seek_exact']==10 and b['canvas_readback_context'] is True and b['canvas_srgb'] is True and b['canvas_probe_pixel']==[17,31,47,255] and type(b['rgba_seek_list_sha256']) is str and HEX.fullmatch(b['rgba_seek_list_sha256']) and b['caption_bounds_checks']==576 and b['contact_checks']==482 and b['roi_lag_samples']==546 and b['roi_lag_min']>=1 and b['manual_t_to_k'] is True)
 require(type(b['source_frame_list_sha256'])is str and HEX.fullmatch(b['source_frame_list_sha256']))
 require(len(b['luma'])==10 and {c['f'] for c in b['luma']}=={0,71,95,96,192,288,384,480,552,575})
 for q in b['luma']:require(20<=q['mean']<=255 and q['max']-q['min']>=60 and .15<=q['bright']<=1)
 for k,f in [('config_sha256','config_sha256'),('origin_sha256','origem_sha256_declarado'),('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('manual_sha256','manual_sha256'),('context_sha256','context_sha256'),('index_sha256','index_sha256'),('runtime_script_sha256','runtime_script_sha256')]:
  require(type(r[f])is str and HEX.fullmatch(r[f]) and a[k]==b[k]==r[f])
 require(r['context_sha256']==digest(CONTEXT_JS) and r['manual_sha256']==HASHES['manual-variety.js'] and r['caption_native_sha256']==HASHES['caption-native.js'] and r['origem_sha256_declarado']==r['sha256_peca_canonica'])
def assemble_runtime(brief,context,kit,story,manual):
 require(context==CONTEXT_JS)
 return b'globalThis.STORY='+canonical(json.loads(brief)).rstrip()+b';\nif(document.readyState!=="loading")throw Error("manual load expected");\n'+context+b'\n(()=>{const addEventListener=(name,fn)=>{if(name!=="load")throw Error("unexpected native setup");};\n'+kit+b'\n})();\nwindow.RS.define=d=>window.nzDef=d;window.NZ_CAPTIONS_TEST=true;\n'+story+b'\n'+manual
def runner_check(kit,st,receipt):
 from nz_bar_race_fixture import LOCK as BAR_LOCK,verify_pinned_kit
 from nz_liquid_motion_fixture import gateway_metadata
 lock={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
 lock.update({STYLE+'story.js':UPSTREAM_SHA,STYLE+'SKILL.md':'bfb9cf0ba133085c45c362da4040adf90c298b448117c5877bdfe9d65f2cc616'})
 r=json.loads(receipt.read_bytes());x=verify_stage(st,r,ROOT);require(x['operacao'] in ('check','render'));gateway_metadata(x,r,receipt)
 verify_pinned_kit(kit,None,lock,PIN,STYLE+'story.js');src=originals(ROOT);cases=[]
 for p in PRESETS:
  piece={**x['peca'],'preset':p};_,f=build({**x,'peca':piece,'origem_sha256':digest(canonical(piece))},src);cases.append(dict(preset=p,**physical(f,ROOT)))
 dest=kit/'nz';dest.mkdir(exist_ok=False)
 script=assemble_runtime((st/'brief.json').read_bytes(),(st/'context.js').read_bytes(),(kit/'kit/story-kit.js').read_bytes(),(st/'story.js').read_bytes(),src['manual-variety.js'])
 idx=b'<!doctype html><html><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style><canvas id="c" width="720" height="1280"></canvas><script src="render-scene.js"></script></html>'
 (dest/'render-scene.js').write_bytes(script);(dest/'index.html').write_bytes(idx);r.update(index_sha256=digest(idx),runtime_script_sha256=digest(script))
 bind={'config_sha256':r['config_sha256'],'origin_sha256':r['origem_sha256_declarado'],'source_sha256':r['sha256_fonte_adaptada'],'brief_sha256':r['sha256_brief_canonica'],'manual_sha256':r['manual_sha256'],'context_sha256':r['context_sha256'],'index_sha256':r['index_sha256'],'runtime_script_sha256':r['runtime_script_sha256']}
 r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,check_nativo_estados=dict(samples=576,boundary_cases=2,cases=cases,selected=next(c for c in cases if c['preset']==r['preset']),**bind));receipt.write_bytes(canonical(r))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--kit',required=True,type=Path);p.add_argument('--stage',required=True,type=Path);p.add_argument('--receipt',required=True,type=Path);a=p.parse_args();runner_check(a.kit,a.stage,a.receipt)
