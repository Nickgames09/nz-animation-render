"""Closed, silent visual sensor analysis: native FFT + ring/wave motor; no audio files."""
import argparse,base64,hashlib,json,math,os,re,subprocess,tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];REL=Path('engines/reel/audio-viz-gateway')
MOTOR='reel-skills-audio-viz';STAGE='audio-viz-stage';READY='audio_viz_ready';FRAMES=360;FPS=60
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079';PROOF='d5b7f4e309ba09d4d61c4e8749d38b959c1b8f41';RUN=53107968156
STYLE='styles/ui-type-abstract/audio-viz/';UPSTREAM_SHA='35e2c295ba57233f32f9367015642c9949be574d8ab440d53245c0ccc69a911e';FFT_SHA='f606544cc955e328117308fe766b479fc893347a7f4c1424b554f3f85fdf1318'
HISTORICAL_HASH='ef2becf0e150303b63a7a81f4a19d2c5fb7cbab8ab8c9c5d0c7c584a4170c0f5'
HASHES={'generator-original.cjs':'2862a2499a054e4c3009943935dfee182ee479621a09fc8eddb7abbf4aaded29','power-native.js':'2acb99fb71c7c598828d95507bd4710df6e353ddb33036125e6c3406b6a8c75c','helpers-native.js':'a0eec8ad6389567e45f2d513480d981bf488a937b2aaf79afff48c239b1d14d3','before-native.js':'dfb1138fccacefce098283cd9d6ce3d5046659a0ad5e3447b71b6f7404589f0b','scene-engine.js':'bdf37e7a351976f34586e359ae71b2a20bdf3a1a08049c81d5fb9f9035188e0c','seek.js':'c2158348372aa3f0745f27cb1a46573a845f403b378cfd8d5873eefaf2ee215c','warmup.js':'3c190a2fc295fab0cd6fba674e8bb68fe1f029993d1738264ee4a9edf5983145'}
PRESETS={'faixa-ampla':(145,8200,'0x61ae319b','e174f971278c2d307747a69ded13de88a183d6d60532cd52524c5be070c696ad'),'faixa-deslocada':(100,6500,'0x75c019a1','5c102c4af79a314c45a942c2dbdd25c3c5c0cabc862caab6841abacb0a266fa4')}
SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z');HEX=re.compile(r'[0-9a-f]{64}\Z')
def require(ok,msg='Contrato espectro rejeitado'):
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
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==60 and p['tema']=='espectro-calibrado' and type(p['preset']) is str and p['preset'] in PRESETS)
 require(type(x['origem_sha256'])is str and x['origem_sha256']==digest(canonical(p)));return x
def signature(x):return PRESETS[decode(canonical(x))['peca']['preset']][:3]
def originals(root):
 d=Path(root)/REL;out={}
 for n,h in HASHES.items():
  p=d/n;require(p.is_file() and not p.is_symlink());v=p.read_bytes();require(digest(v)==h);out[n]=v
 return out
def once(s,a,b):require(s.count(a)==1,'Native source anchor mismatch');return s.replace(a,b,1)
def compile_generator(src,preset):
 s=src['generator-original.cjs'].decode();s=once(s,'// NATIVE_POWER',src['power-native.js'].decode())
 if preset is not None:
  f0,f1,seed,_=PRESETS[preset];s=once(s,'f0=120,f1=9000',f'f0={f0},f1={f1}');s=once(s,'0x27e42b19',seed)
 return s.encode()
def compile_scene(src):
 h,b=src['helpers-native.js'].decode(),src['before-native.js'].decode()
 h=once(h,"=> { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0","=> { drawn.bars.push({i:drawn.bars.length,a,r0,r1,w,c}); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0")
 h=once(h,"au.wave.forEach((v, i) => g.lineTo(60 + (i / 63) * 600, y + s * clamp(v * 3.2, -1, 1) * h * Math.sin((i / 63) * Math.PI)));","au.wave.forEach((v, i) => { const px=60+(i/63)*600,py=y+s*clamp(v*3.2,-1,1)*h*Math.sin((i/63)*Math.PI); drawn.wave.push({s,i,x:px,y:py}); g.lineTo(px,py); });")
 b=once(b,"au = RS.audio(k.t);","au = RS.audio(k.t); drawn={frame:Math.round(k.t*60),bands:[...au.bands],samples:[...au.wave],bars:[],wave:[]};")
 s=once(src['scene-engine.js'].decode(),'// NATIVE_VIZ_HELPERS',h);s=once(s,'// NATIVE_VIZ_BEFORE',b)
 require('RS.rocket' not in s and 'music:' not in s and 'sound:' not in s and 'RS.cues=()=>[]' in s and s.count('RS.define(')==1);return s.encode()
def analysis_gate(a,expected):
 require(a['data_sha256']==expected and a['frames']==360 and a['fps']==60 and a['unique_rows']==a['unique_bands']==360 and a['stationary_dft_bin']==96 and a['wave_samples_verified']==23040)
 require(0<=a['max_peak_rel_err']<.12 and a['median_band_delta']>.7 and a['tail_band_delta']>.7 and 0<a['max_sample']<1 and a['peak_at_end']>25*a['peak_at_start']>0)
 require(a['pcm_saved'] is False and a['soundtrack'] is False and a['band_count']==48 and a['wave_points']==64 and a['source_sr']==48000 and a['fft_size']==4096)
def analyze(generator,d,expected):
 require(d.is_dir() and not d.is_symlink() and not list(d.iterdir()));(d/'generator.cjs').write_bytes(generator)
 subprocess.check_output(['node',str(d/'generator.cjs'),str(d)],timeout=60)
 require({p.name for p in d.iterdir()}=={'generator.cjs','analysis.json','spectrum.js'})
 a=json.loads((d/'analysis.json').read_bytes());analysis_gate(a,expected)
 s=(d/'spectrum.js').read_text();m=re.search(r'^window\.RS_SPECTRUM = (.+);$',s,re.M);p=re.search(r'^window\.NZ_SIGNAL_PEAKS = (.+);$',s,re.M);require(m and p)
 spec=json.loads(m[1]);fields(spec,('fps','bands','wave','frames','data'));require(spec['fps']==60 and spec['bands']==48 and spec['wave']==64 and spec['frames']==360)
 data=base64.b64decode(spec['data'],validate=True);require(len(data)==360*112 and digest(data)==expected and len(set(data[i:i+112] for i in range(0,len(data),112)))==360 and len(set(data[i:i+48] for i in range(0,len(data),112)))==360)
 peak=json.loads(p[1]);require(len(peak)==360 and all(type(v)is int and 0<v<=12000 for v in peak));require(peak[0]==a['peak_at_start'] and peak[-1]==a['peak_at_end'])
 return a
def build(x,src):
 x=decode(canonical(x));p=x['peca'];line='Intervalos numéricos' if p['preset']=='faixa-ampla' else 'Bandas deslocadas';brief={'id':'nz-espectro-calibrado','title':'Espectro calibrado','size':[720,1280],'duration':6,'fps':60,'beats':[dict(id='medicao',seconds=6,line=line,words=[])]}
 f=dict(**{'request.json':canonical(x),'config.json':canonical({'preset':p['preset']}),'brief.json':canonical(brief),'story.js':compile_scene(src),'generator.cjs':compile_generator(src,p['preset']),'warmup.js':src['warmup.js']})
 r={**x['pedido'],'envelope_schema':2,'operacao':x['operacao'],'estado':READY if x['operacao']!='validar' else 'validated','sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],'source_proof_commit':PROOF,'source_pin':PIN,'source_sha256_historical':'aa53f0fc1e26bf59e319ea6a030ead7eefea2f405a7c7a5be82b9c50e15ccb29','sha256_fonte_adaptada':digest(f['story.js']),'sha256_brief_canonica':digest(f['brief.json']),'config_sha256':digest(f['config.json']),'generator_sha256':digest(f['generator.cjs']),'warmup_sha256':HASHES['warmup.js'],'sha256_envelope_canonico':digest(f['request.json']),'stage_hashes':{k:digest(v) for k,v in f.items()},'preset':p['preset'],'expected_analysis_sha256':PRESETS[p['preset']][-1],'layout':[720,1280],'fps':60,'frames':360,'planos':[dict(id='medicao',start_frame=0,frames=360,texto=line,destaque=0)],'render_interval':{'start_frame':0,'frames':360,'shot_id':None} if x['operacao']=='render' else None,'originalidade':'ASSINATURA_SENSOR_NUMERICO_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','qa_tecnico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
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
 x=decode(f['request.json']);expected,ff=build(x,originals(root))
 require(f==ff and all(k in r and canonical(r[k])==canonical(v) for k,v in expected.items()))
 require(set(r)-set(expected) in (set(),{'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'}));return x
def verify_native_helpers(src,viz,fft):
 require(digest(viz)==UPSTREAM_SHA and digest(fft)==FFT_SHA)
 ll=viz.decode().splitlines();h='\n'.join(l for l in ll if l.startswith(('  const hue = ','  const bar = ','  const ring = ','  const disc = ','  const wave = '))).encode()
 b='\n'.join(l for l in ll if l.startswith('    before: ')).encode();s=fft.decode();p=s[s.index('function power(x)'):s.index('for (const p of loadPacks())')].strip().encode()
 require(h==src['helpers-native.js'] and b==src['before-native.js'] and p==src['power-native.js'])
def native_evidence(r):
 require(r['motor']==MOTOR and r['kit_lock']=='PASS' and r['kit_checkout'] is True)
 a,b=r['check_nativo_estados'],r['check_nativo_browser'];require(a['samples']==360 and a['boundary_cases']==2 and len(a['cases'])==2 and {c['preset'] for c in a['cases']}==set(PRESETS))
 analysis_gate(a['historical'],HISTORICAL_HASH)
 for c in a['cases']:analysis_gate(c,PRESETS[c['preset']][-1])
 selected=next(c for c in a['cases'] if c['preset']==r['preset']);require(a['selected']==selected and r['expected_analysis_sha256']==selected['data_sha256']==b['analysis_sha256'])
 p=b['physical'];require(p['frames']==360 and p['fps']==60 and p['duration']==6 and p['source_unique']==p['band_rows_unique']==360 and p['prewarm']==16 and p['exact_rounds']==2 and p['unique_seeks']==8 and p['deterministic'] is True and p['silent'] is True)
 require(p['bar_geometry_checks']==25920 and p['wave_point_checks']==46080 and 0<=p['max_bar_geo_error']<1e-9 and 0<=p['max_wave_geo_error']<1e-9)
 for key in ('ring','wave'):
  x=p[key];require(x['median']>=.25 and .0<=x['near_fraction_lt_0_25']<=.7 and x['tail']>=.25)
 require(b['samples']==b['unique']==360 and b['native_seek_exact']==8 and type(b['source_frame_list_sha256'])is str and HEX.fullmatch(b['source_frame_list_sha256']))
 for k,f in [('config_sha256','config_sha256'),('origin_sha256','origem_sha256_declarado'),('source_sha256','sha256_fonte_adaptada'),('generator_sha256','generator_sha256'),('brief_sha256','sha256_brief_canonica'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256'),('warmup_sha256','warmup_sha256'),('runtime_spectrum_sha256','runtime_spectrum_sha256')]:
  require(type(r[f]) is str and HEX.fullmatch(r[f]) and a[k]==b[k]==r[f])
 require(r['origem_sha256_declarado']==r['sha256_peca_canonica'])
def runner_check(kit,st,receipt):
 from nz_bar_race_fixture import LOCK as BAR_LOCK,verify_pinned_kit,materialize_kit
 from nz_liquid_motion_fixture import gateway_metadata
 lock={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
 lock.update({STYLE+'story.js':UPSTREAM_SHA,STYLE+'SKILL.md':'6663c1cdfaecc9769d3a53018d03fe8ef0a7e2462c7142378986fe2bf04abdde','scripts/build-spectrum.mjs':FFT_SHA})
 r=json.loads(receipt.read_bytes());x=verify_stage(st,r,ROOT);require(x['operacao'] in ('check','render'));gateway_metadata(x,r,receipt)
 viz=verify_pinned_kit(kit,None,lock,PIN,STYLE+'story.js').encode();src=originals(ROOT);verify_native_helpers(src,viz,(kit/'scripts/build-spectrum.mjs').read_bytes())
 reports=[]
 with tempfile.TemporaryDirectory() as td:
  root=Path(td)
  for p in PRESETS:
   d=root/p;d.mkdir();reports.append(dict(preset=p,**analyze(compile_generator(src,p),d,PRESETS[p][-1])))
  h=root/'historical';h.mkdir();history=analyze(compile_generator(src,None),h,HISTORICAL_HASH)
  materialize_kit(kit,(st/'story.js').read_bytes(),(st/'brief.json').read_bytes())
  dest=kit/'nz';(dest/'spectrum.js').write_bytes((root/r['preset']/'spectrum.js').read_bytes());(dest/'warmup.js').write_bytes(src['warmup.js'])
 idx=dest/'index.html';html=idx.read_bytes();marker=b'<script src="../kit/story-kit.js"></script>';require(html.count(marker)==1 and b'warmup.js' not in html)
 idx.write_bytes(html.replace(marker,b'<script src="warmup.js"></script>\n'+marker,1))
 r.update(index_sha256=digest(idx.read_bytes()),runtime_brief_sha256=digest((dest/'brief.js').read_bytes()),runtime_spectrum_sha256=digest((dest/'spectrum.js').read_bytes()))
 binds={'config_sha256':r['config_sha256'],'origin_sha256':r['origem_sha256_declarado'],'source_sha256':r['sha256_fonte_adaptada'],'generator_sha256':r['generator_sha256'],'brief_sha256':r['sha256_brief_canonica'],'index_sha256':r['index_sha256'],'runtime_brief_sha256':r['runtime_brief_sha256'],'warmup_sha256':r['warmup_sha256'],'runtime_spectrum_sha256':r['runtime_spectrum_sha256']}
 r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,check_nativo_estados=dict(samples=360,boundary_cases=2,cases=reports,selected=next(c for c in reports if c['preset']==r['preset']),historical=history,**binds));receipt.write_bytes(canonical(r))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--kit',required=True,type=Path);p.add_argument('--stage',required=True,type=Path);p.add_argument('--receipt',required=True,type=Path);a=p.parse_args();runner_check(a.kit,a.stage,a.receipt)
