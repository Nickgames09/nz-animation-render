"""Closed neutral Pixel Science 3D adapter, native low-resolution R3 and exact palette runtime."""
import argparse,hashlib,json,math,re,shutil,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];REL=Path('engines/reel/pixel-science-3d-gateway')
MOTOR='reel-skills-pixel-science-3d';STAGE='pixel-science-3d-stage';READY='pixel_science_3d_ready';FRAMES=540;FPS=60
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079';PROOF='47658b9c3f8bf7856f03c57507e9c5ac8ecf0a61';RUN=53022299007
KIT='c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71'
HASHES={'r3-helpers.js': 'bdcb6158321070ad4fa496ee83ab80b7facf3ab80096c637d19282fc8f622811', 'LICENSE': 'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79', 'scene-adapter.js': 'bd4153d9d822a1e4f8f559b1adcd60e19cdea8bd08920c79843e8325691883b9', 'candidate.js': '6de582c1a830603cf2d21d5c2fbc5137f6aa973df6878f9adac414100860f443', 'pixel-font.js': 'c99b85e8fcd6e001b01c8a22a8d79c33778536956c619cbfb37986b293010eea', 'render.mjs': '21178d020184121d95b367f8f5609fe9919313962db04ed25b0704a6e9acf8bc'}
EXAMPLES=('duas-formas','tres-formas');KEYS=(0,66,114,147,204,270,315,390,480,539)
SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z');HEX=re.compile(r'[0-9a-f]{64}\Z')
def require(ok,msg='Contrato Pixel Science 3D rejeitado'):
 if not ok:raise ValueError(msg)
def canonical(x):return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def digest(b):return hashlib.sha256(b).hexdigest()
def fields(x,k):require(type(x)is dict and set(x)==set(k))
def unique(p):
 r={}
 for k,v in p:require(k not in r);r[k]=v
 return r
def config(p):
 fields(p,('motor','tipo','fps','tema','perfil'));require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps']) is int and p['fps']==60 and p['tema']=='calibracao-rotor' and type(p['perfil']) is str and p['perfil'] in EXAMPLES)
 return dict(version=1,profile=p['perfil'],fps=60,duration=9)
def decode(raw,stem=None):
 require(type(raw)is bytes and 0<len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=lambda _:require(False));fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in ('validar','check','render'))
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));config(p)
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova' and all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(r['id']==stem)
 require(type(x['origem_sha256'])is str and x['origem_sha256']==digest(canonical(p)));return x
def signature(x):
 p=decode(canonical(x))['peca'];return p['perfil']
def originals(root):
 out={}
 for n,h in HASHES.items():
  p=Path(root)/REL/n;require(p.is_file() and not p.is_symlink());b=p.read_bytes();require(digest(b)==h);out[n]=b
 return out
def once(s,a,b):require(s.count(a)==1,'Original renderer anchor mismatch');return s.replace(a,b,1)
def compile_renderer(src):
 s=src.decode()
 s=once(s,"fs.mkdirSync(path.join(out,'frames'),{recursive:true});","const OP=process.env.NZ_OPERATION; if(!['check','render'].includes(OP))throw Error('operation');fs.mkdirSync(out);if(OP==='render')fs.mkdirSync(path.join(out,'frames'));")
 s=once(s," async function capture(", """ const physical=await page.evaluate(()=>{if(THREE.REVISION!=='169'||JSON.stringify(RS.def.res)!=='[180,320]'||NZ_PIXEL3D_PALETTE.length!==16)throw Error('Three or native pixel grid');const cases=[{version:1,profile:'duas-formas',fps:60,duration:9},{version:1,profile:'tres-formas',fps:60,duration:9},NZ_REQUEST].map(q=>{const p=NZ_PIXEL3D_LIB.compile(q);return {config:q,...NZ_PIXEL3D_LIB.check(p,NZ_PIXEL3D_LIB.build(p))}});return {revision:THREE.REVISION,cases};});
 fs.writeFileSync(path.join(out,'physical.json'),JSON.stringify(physical,null,2));
 async function capture(""")
 s=once(s,"const c=document.getElementById('c'),s=window.nzState();let qa=null;","const c=document.getElementById('c'),s=window.nzState();const expected=NZ_PIXEL3D_LIB.state(NZ_PIXEL3D_LIB.compile(NZ_REQUEST),Math.max(0,Math.min(539,Math.round(t*60))));if(JSON.stringify(s)!==JSON.stringify(expected)||SHOWCASE.cues.length!==0)throw Error('actual rendered state or silent contract mismatch');let qa=null;")
 s=once(s,"row={f,same:a.hash===b.hash,stateEqual:JSON.stringify(a.state)===JSON.stringify(b.state),state:a.state,luma:a.qa}","row={f,same:a.hash===b.hash,stateEqual:JSON.stringify(a.state)===JSON.stringify(b.state),state:a.state,luma:a.qa,hash:a.hash}")
 s=once(s," if(errors.length)throw Error(errors.join('\\n'));"," for(const row of [...qa].reverse()){const q=await capture(row.f,.94,true);if(q.hash!==row.hash||JSON.stringify(q.state)!==JSON.stringify(row.state))throw Error('reverse exact seek '+row.f);row.reverseExact=true;}fs.writeFileSync(path.join(out,'qa.json'),JSON.stringify(qa,null,2));\n if(errors.length)throw Error(errors.join('\\n'));")
 s=once(s,"fs.writeFileSync(path.join(out,'still-'+String(f).padStart(3,'0')+'.jpg'),a.b);","if(OP==='render')fs.writeFileSync(path.join(out,'still-'+String(f).padStart(3,'0')+'.jpg'),a.b);")
 s=once(s,"fs.writeFileSync(path.join(out,'frames','f'+String(f).padStart(4,'0')+'.jpg'),a.b);","if(OP==='render')fs.writeFileSync(path.join(out,'frames','f'+String(f).padStart(4,'0')+'.jpg'),a.b,{flag:'wx'});")
 s=once(s,"return {data:c.toDataURL('image/jpeg',quality),state:s,qa};","const iw=664,ih=752,rg=c.getContext('2d').getImageData(28,216,iw,ih).data,palette=new Set(NZ_PIXEL3D_PALETTE.map(x=>parseInt(x.slice(1),16))),v=new Uint8Array(iw*ih/16);let n=0,paletteMismatch=0,uniformMismatch=inspect?0:null;\n    for(let y=0;y<ih;y+=4)for(let x=0;x<iw;x+=4){const i=(y*iw+x)*4,col=(rg[i]<<16)|(rg[i+1]<<8)|rg[i+2];if(!palette.has(col)||rg[i+3]!==255)paletteMismatch++;v[n++]=Math.round(.299*rg[i]+.587*rg[i+1]+.114*rg[i+2]);\n     if(inspect)for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++){const j=((y+dy)*iw+x+dx)*4;if(rg[j]!==rg[i]||rg[j+1]!==rg[i+1]||rg[j+2]!==rg[i+2]||rg[j+3]!==rg[i+3])uniformMismatch++;}}\n    if(paletteMismatch||inspect&&uniformMismatch)throw Error('pixel ROI palette/nearest');\n    const fi=Math.round(t*60),mad=(a,b)=>{let d=0;for(let j=0;j<a.length;j++)d+=Math.abs(a[j]-b[j]);return d/a.length;};let adjacent=null,lag30=null;\n    if(!inspect){if(fi===0)window.__NZ_ROI={next:0,ring:[]};const Q=window.__NZ_ROI;if(!Q||Q.next!==fi)throw Error('ROI source order');if(Q.ring.length)adjacent=mad(v,Q.ring.at(-1));if(Q.ring.length===30)lag30=mad(v,Q.ring[0]);Q.ring.push(v);if(Q.ring.length>30)Q.ring.shift();Q.next++;}\n    return {data:c.toDataURL('image/jpeg',quality),state:s,qa,roi:{f:fi,sampleCount:n,paletteMismatch,uniformMismatch,adjacent,lag30}};")
 s=once(s,'return {b,hash:hash(b),state:result.state,qa:result.qa};','return {b,hash:hash(b),state:result.state,qa:result.qa,roi:result.roi};')
 s=once(s,'state:a.state,luma:a.qa,hash:a.hash}','state:a.state,luma:a.qa,hash:a.hash,pixelROI:a.roi}')
 s=once(s,'const hashes=[],begin=Date.now();','const hashes=[],roiRows=[],begin=Date.now();')
 s=once(s,'hashes.push(a.hash);','hashes.push(a.hash);roiRows.push(a.roi);')
 s=once(s,' const dup=hashes.slice(1)'," fs.writeFileSync(path.join(out,'roi.json'),JSON.stringify(roiRows,null,2));if(roiRows.length!==540||roiRows.slice(1).some(q=>!(q.adjacent>0))||roiRows.slice(30).some(q=>!(q.lag30>.1)))throw Error('actual source pixel ROI motion');\n const dup=hashes.slice(1)")
 return s.encode()
def build(x,src):
 x=decode(canonical(x));cfg=config(x['peca'])
 brief={'title':'Amostra sintética','fps':60,'duration':9,'beats':[{'t':t,'d':3,'seconds':3,'line':'','words':[]} for t in (0,3,6)]}
 f={'request.json':canonical(x),'config.json':canonical(cfg),'brief.json':canonical(brief),'candidate.js':src['candidate.js'],'r3-helpers.js':src['r3-helpers.js'],'pixel-font.js':src['pixel-font.js'],'scene-adapter.js':src['scene-adapter.js'],'render.mjs':compile_renderer(src['render.mjs'])}
 r={**x['pedido'],'envelope_schema':2,'operacao':x['operacao'],'estado':READY if x['operacao']!='validar' else 'validated','sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],'source_proof_commit':PROOF,'source_pin':PIN,'original_renderer_sha256':HASHES['render.mjs'],'sha256_fonte_adaptada':digest(f['candidate.js']+f['r3-helpers.js']+f['pixel-font.js']+f['scene-adapter.js']),'sha256_brief_canonica':digest(f['brief.json']),'config_sha256':digest(f['config.json']),'stage_hashes':{k:digest(v) for k,v in f.items()},'config':cfg,'layout':[720,1280],'fps':60,'frames':540,'planos':[dict(id='medicao',start_frame=0,frames=540,texto='',destaque=None)],'render_interval':{'start_frame':0,'frames':540,'shot_id':None} if x['operacao']=='render' else None,'originalidade':'ASSINATURA_ROTOR_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','qa_tecnico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,f
def stage(x,root,out):
 r,f=build(x,originals(root))
 if x['operacao']!='validar':
  d=out.parent/STAGE;d.mkdir(exist_ok=False)
  for n,b in f.items():(d/n).write_bytes(b)
 return r
def verify_stage(d,r):
 require(d.is_dir() and not d.is_symlink());f={}
 for p in d.iterdir():
  require(p.is_file() and not p.is_symlink());f[p.name]=p.read_bytes()
 x=decode(f['request.json']);a,b=build(x,originals(ROOT));require(f==b and all(k in r and canonical(r[k])==canonical(v) for k,v in a.items()))
 require(set(r)-set(a) in (set(),{'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'}));return x
def physical_gate(q,cfg):
 n=2 if cfg['profile']=='duas-formas' else 3
 require(q['config']==cfg and q['frames']==q['reverse']==540 and q['markers']==n and q['rayContacts']==540*n and q['occludedFrames']==0)
 for k in ('maxSupportError','minGap','minRadialGap','minCrop','minDepth','maxTurnStep','maxCamStep','minMotion30','minActorHeight'):require(type(q[k]) in (int,float) and math.isfinite(q[k]))
 require(0<=q['maxSupportError']<=1e-5 and q['minGap']>=.10 and q['minRadialGap']>=.07 and q['minCrop']>=0 and q['minDepth']>0 and 0<q['maxTurnStep']<.03 and 0<q['maxCamStep']<.2 and q['minMotion30']>=100 and q['minActorHeight']>=100)
def roi_gate(rows):
 require(type(rows)is list and len(rows)==540)
 for f,row in enumerate(rows):
  require(row['f']==f and row['sampleCount']==31208 and row['paletteMismatch']==0 and row['uniformMismatch'] is None)
  for k,start in [('adjacent',1),('lag30',30)]:
   v=row[k]
   require(v is None if f<start else type(v) in (int,float) and math.isfinite(v) and 0<v<=255 and (k!='lag30' or v>.1))
 return {'samples':540,'adjacent_moved':539,'lag_samples':510,'min_adjacent':min(q['adjacent'] for q in rows[1:]),'min_lag30':min(q['lag30'] for q in rows[30:]),'palette_mismatch':0}
def seek_pixel_gate(q):
 require(q['pixelROI']['f']==q['f'] and q['pixelROI']['sampleCount']==31208 and q['pixelROI']['paletteMismatch']==q['pixelROI']['uniformMismatch']==0)
def native_evidence(r):
 require(r['motor']==MOTOR and r['kit_lock']=='PASS' and r['kit_checkout'] is True)
 a,b=r['check_nativo_estados'],r['check_nativo_browser'];require(a['samples']==540 and a['revision']=='169' and len(a['cases'])==3 and a['selected']==a['cases'][2])
 for i,p in enumerate(EXAMPLES):physical_gate(a['cases'][i],dict(version=1,profile=p,fps=60,duration=9))
 physical_gate(a['selected'],r['config'])
 require(b['samples']==b['unique']==540 and b['native_seek_exact']==10 and b['actual_state_checks']==540 and b['revision']=='169' and type(b['source_frame_list_sha256'])is str and HEX.fullmatch(b['source_frame_list_sha256']))
 roi=b['source_roi'];require(roi['samples']==540 and roi['adjacent_moved']==539 and roi['lag_samples']==510 and roi['palette_mismatch']==0 and 0<roi['min_adjacent']<=255 and .1<roi['min_lag30']<=255 and b['seek_pixel_exact']==10 and HEX.fullmatch(b['source_roi_sha256']))
 require(len(b['luma'])==10 and {q['f'] for q in b['luma']}==set(KEYS))
 for q in b['luma']:require(40<=q['mean']<=255 and q['max']-q['min']>=60 and .4<=q['bright']<=1)
 for k in ('config_sha256','origem_sha256_declarado','sha256_fonte_adaptada','sha256_brief_canonica','index_sha256','runtime_script_sha256','runtime_renderer_sha256'):
  require(type(r[k])is str and HEX.fullmatch(r[k]) and a[k]==b[k]==r[k])
 require(r['original_renderer_sha256']==HASHES['render.mjs'] and r['origem_sha256_declarado']==r['sha256_peca_canonica'])
def runner_prepare(kit,st,receipt):
 from nz_liquid_motion_fixture import gateway_metadata
 r=json.loads(receipt.read_bytes());x=verify_stage(st,r);gateway_metadata(x,r,receipt)
 require(subprocess.check_output(['git','-C',str(kit),'rev-parse','HEAD'],text=True).strip()==PIN)
 require({str(p.relative_to(kit)) for p in kit.rglob('*') if p.is_file() and '.git' not in p.relative_to(kit).parts}=={'LICENSE','kit/story-kit.js'})
 require(digest((kit/'LICENSE').read_bytes())==HASHES['LICENSE'] and digest((kit/'kit/story-kit.js').read_bytes())==KIT)
 prefix=b"import * as THREE from './vendor/three.module.js'; globalThis.THREE=THREE;\n"+b'globalThis.NZ_REQUEST='+ canonical(r['config']).rstrip()+b';\nglobalThis.STORY='+ (st/'brief.json').read_bytes().rstrip()+b';\n'
 module=prefix+b'\n'.join((p.read_bytes() for p in (kit/'kit/story-kit.js',st/'r3-helpers.js',st/'pixel-font.js',st/'candidate.js',st/'scene-adapter.js')))
 idx=b'<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style></head><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>'
 (st/'render-scene.mjs').write_bytes(module);(st/'index.html').write_bytes(idx)
 r.update(index_sha256=digest(idx),runtime_script_sha256=digest(module),runtime_renderer_sha256=digest((st/'render.mjs').read_bytes()));receipt.write_bytes(canonical(r))
def runner_finish(st,receipt):
 r=json.loads(receipt.read_bytes());out=st/'out'
 for p,k in [('index.html','index_sha256'),('render-scene.mjs','runtime_script_sha256'),('render.mjs','runtime_renderer_sha256')]:require(digest((st/p).read_bytes())==r[k])
 physical=json.loads((out/'physical.json').read_bytes());frames=json.loads((out/'frames.json').read_bytes());qa=json.loads((out/'qa.json').read_bytes())
 require(frames['native']==frames['unique']==540 and frames['adjacentDuplicates']==0 and frames['fps']==60 and frames['duration']==9 and len(frames['hashes'])==len(set(frames['hashes']))==540 and all(HEX.fullmatch(h) for h in frames['hashes']))
 require(len(qa)==10 and {x['f'] for x in qa}==set(KEYS) and all(x['same'] is True and x['stateEqual'] is True and x['reverseExact'] is True and HEX.fullmatch(x['hash']) for x in qa))
 if r['operacao']=='render':
  files=sorted((out/'frames').iterdir());require([p.name for p in files]==[f'f{i:04d}.jpg' for i in range(540)] and all(p.is_file() and not p.is_symlink() for p in files));require([digest(p.read_bytes()) for p in files]==frames['hashes'])
 else:require(not (out/'frames').exists())
 roi_raw=(out/'roi.json').read_bytes();roi=roi_gate(json.loads(roi_raw));
 for q in qa:seek_pixel_gate(q)
 (receipt.parent/'pixel-science-3d-source-roi.json').write_bytes(roi_raw)
 binds={k:r[k] for k in ('config_sha256','origem_sha256_declarado','sha256_fonte_adaptada','sha256_brief_canonica','index_sha256','runtime_script_sha256','runtime_renderer_sha256')}
 r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,check_nativo_estados=dict(samples=540,revision=physical['revision'],cases=physical['cases'],selected=physical['cases'][2],**binds),check_nativo_browser=dict(samples=540,unique=540,native_seek_exact=10,actual_state_checks=540,source_roi=roi,source_roi_sha256=digest(roi_raw),seek_pixel_exact=10,revision=physical['revision'],source_frame_list_sha256=digest('\n'.join(frames['hashes']).encode()),luma=[dict(f=q['f'],**q['luma']) for q in qa],**binds))
 native_evidence(r);receipt.write_bytes(canonical(r))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('operation',choices=['prepare','finish']);p.add_argument('--kit',type=Path);p.add_argument('--stage',type=Path,required=True);p.add_argument('--receipt',type=Path,required=True);a=p.parse_args()
 (runner_prepare(a.kit,a.stage,a.receipt) if a.operation=='prepare' else runner_finish(a.stage,a.receipt))

