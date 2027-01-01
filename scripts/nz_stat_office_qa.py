"""Runner-only bridge for the original Stat Reveal manual Canvas route."""
import argparse, json, math, os, re, shutil, subprocess, tempfile
from pathlib import Path
from fractions import Fraction
import nz_stat_reveal_fixture as s
ROOT=Path(__file__).resolve().parents[1]
PIN_REL=Path('engines/reel/stat-reveal-gateway/pinned')
EXPECTED=[0,95,96,192,288,384,480,575]
CHECK='stat-reveal-check-work'
RENDER='stat-reveal-render-work'
META={'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'}
STATE={'estado','kit_lock','kit_checkout','check_nativo_estados','check_nativo'}
BROWSER={'check_nativo_browser'}
RUNTIME={'package.json':'8026d2375799b135e87453f6b4e61564b389f9b9cca1cb5d33ec64cf2fb620c6','package-lock.json':'1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f'}
def require(ok,msg='Stat Reveal office QA rejected'):
 if not ok:raise ValueError(msg)
def raw(p):
 p=Path(p);require(p.is_file() and not p.is_symlink() and p.resolve()==p.absolute(),'Regular trusted file required')
 return p.read_bytes()
def read(p):return json.loads(raw(p),object_pairs_hook=s.unique,parse_constant=s.const)
def sha(p):return s.digest(raw(p))
def finite(v):return type(v) in (float,int) and math.isfinite(v)
def same(a,b):return s.canonical(a)==s.canonical(b)
def h(x):return type(x)is str and s.SHA.fullmatch(x) is not None
def numeric_equal(a,b):return finite(a) and finite(b) and abs(a-b)<1e-9
def runner_guard():
 require(os.getenv('GITHUB_ACTIONS')=='true' and os.getenv('RUNNER_ENVIRONMENT')=='github-hosted' and os.getenv('RUNNER_OS')=='Linux' and os.getenv('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render','Runner only')
def bind_stage(root,r,phase):
 root=Path(root).resolve();stage=root/s.STAGE;out=root/'gateway-out';pin=root/PIN_REL
 x=s.decode(raw(stage/'envelope.json'));expected,files=s.derive(x,pin)
 allowed=set(expected)|META|(STATE if phase!='state' else set())|(BROWSER if phase=='finish' else set())
 require(set(r)==allowed,'Unexpected receipt fields')
 base={k:r[k] for k in set(expected)|META};base['estado']=expected['estado']
 # Only state is mutable before finish. All other base fields remain exact.
 s.verify_stage(stage,base,pin)
 require(r['estado']=={'state':'stat_reveal_ready','browser':'state_checked_local','finish':'checked'}[phase])
 require(type(r['git_commit'])is str and re.fullmatch('[0-9a-f]{40}',r['git_commit']) is not None and r['git_commit']==os.getenv('GITHUB_SHA'))
 require(r['git_commit']==subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip())
 require(h(r['request_sha256']))
 import nz_geo_gateway as gw
 from nz_geo_edicao import write_edit_kit
 inbox=root/'geo/gateway/inbox';require(inbox.is_dir() and inbox.resolve()==inbox.absolute())
 p=inbox/(x['pedido']['id']+'.json');require(sha(p)==r['request_sha256'])
 rows=[]
 for q in sorted(inbox.glob('*.json')):
  if q==p:continue
  b=raw(q) if q.is_file() and not q.is_symlink() and q.stat().st_size<=272*1024 else None
  rows.append((q.stem,b))
 previous,invalid=gw.parse_history(rows)
 require(type(r['history_entries'])is int and r['history_entries']==len(previous) and type(r['invalid_history_entries'])is int and invalid==r['invalid_history_entries'])
 resolved=gw.resolve_request(raw(p),previous);require(same(resolved,x));require(gw.history_gate(resolved,previous)==r['sha256_peca_canonica'])
 # Regenerate actual edit kit and compare every byte and hash, including captions/SRT.
 with tempfile.TemporaryDirectory() as td:
  rec=dict(expected,git_commit=r['git_commit']);write_edit_kit(td,resolved,rec)
  require(same(rec['edicao'],r['edicao']))
  d=out/'edicao';require(d.is_dir() and d.resolve()==d.absolute() and {q.name for q in d.iterdir()}==set(rec['edicao']))
  for n,digest in rec['edicao'].items():require(sha(d/n)==digest and raw(d/n)==raw(Path(td)/'edicao'/n))
 for n,digest in RUNTIME.items():require(sha(pin/n)==digest)
 return x,expected,files
def create_work(root,name,files):
 d=root/name;require(not d.exists() and not d.is_symlink(),'Workdir must be fresh');d.mkdir()
 for n,b in files.items():(d/n).write_bytes(b)
 for n in RUNTIME:(d/n).write_bytes(raw(root/PIN_REL/n))
 return d
def bind_work(root,name,files):
 d=root/name;require(d.is_dir() and d.resolve()==d.absolute())
 require({p.name for p in d.iterdir()}==set(files)|set(RUNTIME)|{'node_modules','out'},'Unexpected work files')
 for n,b in files.items():require(raw(d/n)==b)
 for n,digest in RUNTIME.items():require(sha(d/n)==digest)
 require((d/'node_modules').is_dir() and (d/'node_modules').resolve()==(d/'node_modules').absolute())
 return d/'out'
def browser_evidence(r,x,d,check=True):
 d=Path(d);require(d.is_dir() and d.resolve()==d.absolute())
 det=read(d/'determinism.json');ph=read(d/'physics.json');st=r['check_nativo_estados'];caps=x['peca']['grupos'];total=sum(caps)
 require(set(det)=={'frames','sha256','reverseSeeking'} and same(det['frames'],EXPECTED) and det['reverseSeeking'] is True)
 hashes=det['sha256'];require(type(hashes)is list and len(hashes)==len(set(hashes))==8 and all(h(i) for i in hashes))
 for i,dig in zip(EXPECTED,hashes):
  b=raw(d/f'still-{i}.png');require(b.startswith(b'\x89PNG\r\n\x1a\n') and s.digest(b)==dig)
 require(set(ph)=={'states','pairChecks','penetrations','minAxisSeparation','paintedExtent','maxStep','countTransitions','final','total','cameraFixed'})
 require(all(type(ph[k])is int and ph[k]==v for k,v in [('states',576),('penetrations',0),('paintedExtent',47),('total',total),('pairChecks',st['pair_checks'])]) and ph['cameraFixed'] is True)
 require(same(ph['countTransitions'],list(range(total+1))) and same(ph['final'],caps))
 require(numeric_equal(ph['minAxisSeparation'],st['min_axis']) and ph['minAxisSeparation']>=47 and numeric_equal(ph['maxStep'],st['max_step']) and 0<ph['maxStep']<10)
 motion=d/'motion.json';require(sha(motion)==st['state_sha256'],'Browser state differs from native state proof')
 if check:
  c=read(d/'check-only.json')
  require(set(c)=={'mode','samples','seek_exact','physical_samples','render_executado','source_sha256','brief_sha256','renderer_sha256'})
  require(c['mode']=='check-only' and type(c['samples'])is int and c['samples']==8 and c['seek_exact'] is True and type(c['physical_samples'])is int and c['physical_samples']==576 and c['render_executado'] is False)
  for k,f in [('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('renderer_sha256','sha256_renderer_adaptado')]:require(h(c[k]) and c[k]==r[f])
  require({q.name for q in d.iterdir()}=={'determinism.json','physics.json','motion.json','check-only.json'}|{f'still-{i}.png' for i in EXPECTED})
 else:c=None
 return {'samples':8,'seek_pass':8,'physical_samples':576,'physics_min':ph['minAxisSeparation'],'max_step':ph['maxStep'],'pair_checks':ph['pairChecks'],'state_sha256':st['state_sha256'],'source_sha256':r['sha256_fonte_adaptada'],'brief_sha256':r['sha256_brief_canonica'],'renderer_sha256':r['sha256_renderer_adaptado'],'origin_sha256':r['sha256_peca_canonica'],'raw_evidence_sha256':s.digest(s.canonical({'determinism':det,'physics':ph,'motion_sha256':sha(motion),'check':c}))}
def write(r,root): (root/'gateway-out/receipt.json').write_bytes(s.canonical(r))
def stage_check(root,r):
 x,_,files=bind_stage(root,r,'state');local=s.check_local(root/s.STAGE,r,root/PIN_REL)
 r.update(estado='state_checked_local',kit_lock='PASS',kit_checkout=False,check_nativo_estados=local,check_nativo=False)
 create_work(root,CHECK,files);write(r,root)
def browser_check(root,r):
 import nz_geo_unified as uni
 x,_,files=bind_stage(root,r,'browser');require(r['kit_lock']=='PASS' and r['kit_checkout'] is False and r['check_nativo'] is False)
 # Recompute local evidence from exact stage before trusting browser.
 base={k:v for k,v in r.items() if k not in STATE-{'estado'}};base['estado']='stat_reveal_ready'
 require(same(s.check_local(root/s.STAGE,base,root/PIN_REL),r['check_nativo_estados']))
 d=bind_work(root,CHECK,files);ev=browser_evidence(r,x,d)
 r.update(estado='state_checked',kit_checkout=True,check_nativo_browser=ev);r=uni.browser_checked(r)
 if r['operacao']=='render':create_work(root,RENDER,files)
 for n in ('determinism.json','physics.json','check-only.json'):shutil.copyfile(d/n,root/'gateway-out'/('stat-check-'+n))
 write(r,root)
def decoded(p):
 log=raw(p).decode();tb=re.findall(r'^#tb 0: ([1-9]\d{0,9}/[1-9]\d{0,9})\s*$',log,re.M)
 require(len(tb)==1 and len(re.findall(r'^#dimensions 0: 720x1280\s*$',log,re.M))==1)
 unit=Fraction(tb[0]);hashes=[]
 for line in log.splitlines():
  if not line or line.startswith('#'):continue
  a=[v.strip() for v in line.split(',')];require(len(a)==6 and re.fullmatch('[a-f0-9]{32}',a[-1]) and all(re.fullmatch(r'\d+',v) for v in a[:5]))
  v=list(map(int,a[:5]));i=len(hashes);require(v[0]==0 and v[1]*unit==v[2]*unit==Fraction(i,60) and v[3]*unit==Fraction(1,60) and v[4]>0);hashes.append(a[-1])
 require(len(hashes)==len(set(hashes))==576);return len(hashes)
def video_probe(probe,pts):
 require(type(probe['streams'])is list and len(probe['streams'])==1)
 v=probe['streams'][0];require(v['codec_type']=='video' and (v['width'],v['height'],v['r_frame_rate'],v['avg_frame_rate'],int(v['nb_frames']))==(720,1280,'60/1','60/1',576))
 require(v['color_space']==v['color_transfer']==v['color_primaries']=='bt709' and v['color_range']=='tv' and v['pix_fmt']=='yuv420p' and abs(float(probe['format']['duration'])-9.6)<.002)
 times=[float(z['best_effort_timestamp_time']) for z in pts['frames']];require(len(times)==576 and all(math.isfinite(t) and abs(t-i/60)<.000002 for i,t in enumerate(times)) and all(abs(b-a-1/60)<.000002 for a,b in zip(times,times[1:])))
def export_evidence(r,d):
 for name in ('source','master','review'):
  log=raw(d/(('quality' if name=='review' else name+'-quality')+'.log')).decode();require(not re.search(r'freeze_(?:start|end|duration):|black_(?:start|end|duration):',log))
  require(decoded(d/f'{name}-decoded.md5')==576)
  if name!='source':video_probe(read(d/f'{name}-probe.json'),read(d/f'{name}-pts.json'))
 frames=d/'frames';require(frames.is_dir() and frames.resolve()==frames.absolute() and sorted(i.name for i in frames.iterdir())==[f'f{i:04d}.png' for i in range(576)])
 hs=[sha(frames/f'f{i:04d}.png') for i in range(576)];n=read(d/'frames.json');require(set(n)=={'nativeFrames','nativeUnique','sha256'} and n['nativeFrames']==n['nativeUnique']==len(set(hs))==576 and hs==n['sha256'])
 roi=read(d/'roi.json');windows=roi['windows'];require(roi['roi']==[12,117,156,161] and type(windows)is list and len(windows)==23)
 for i,w in enumerate(windows):require(type(w['start'])is int and w['start']==i*24 and w['end']==min(i*24+30,575) and finite(w['ratio']) and .004<w['ratio']<=1 and finite(w['mae']) and 0<w['mae']<=255)
 require(numeric_equal(roi['minRatio'],min(w['ratio'] for w in windows)) and numeric_equal(roi['minMAE'],min(w['mae'] for w in windows)))
 ev=read(d/'export-evidence.json')
 require(ev['native_frames']==ev['decoded_unique']==576 and ev['encoded_fps']==60 and ev['duration']==9.6 and ev['bt709'] is True and ev['audio'] is False and ev['art_approved'] is False and ev['publication'] is False)
 require(ev['manual_t_to_k'] is True and ev['direct_RS_renderAt'] is False and ev['source']=='satyaxbt/reel-skills@'+s.PIN and ev['historical_scene_sha256']==s.SOURCE_SHA)
 for key,field in [('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('renderer_sha256','sha256_renderer_adaptado'),('origin_sha256','sha256_peca_canonica')]:require(h(ev[key]) and ev[key]==r[field])
 require((d/'review.mp4').stat().st_size<=int(4.5*1024*1024) and sha(d/'review.mp4')==ev['sha256'])
 return ev
def finish(root,r):
 import nz_geo_unified as uni
 uni.require_render(r);x,_,files=bind_stage(root,r,'finish');c=bind_work(root,CHECK,files);d=bind_work(root,RENDER,files)
 require(same(browser_evidence(r,x,c),r['check_nativo_browser']))
 e=browser_evidence(r,x,d,False);require(same(read(c/'determinism.json'),read(d/'determinism.json')) and same(read(c/'physics.json'),read(d/'physics.json')))
 export_evidence(r,d)
 names=('review.mp4','master.mp4','sheet.jpg','frames.json','roi.json','export-evidence.json','source-quality.log','master-quality.log','quality.log','source-decoded.md5','master-decoded.md5','review-decoded.md5','master-probe.json','review-probe.json','master-pts.json','review-pts.json')
 for n in names:raw(d/n)
 for n in names:shutil.copyfile(d/n,root/'gateway-out'/n)
 r.update(estado='rendered',qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False,render_executado=True,can_export=False,source_decoded_unique=576,master_mp4_sha256=sha(root/'gateway-out/master.mp4'),review_mp4_sha256=sha(root/'gateway-out/review.mp4'),physics_min=e['physics_min']);write(r,root)
def ready(root,r,render):
 import nz_geo_unified as uni
 phase='finish' if render else 'browser';x,_,files=bind_stage(root,r,phase)
 if render:
  uni.require_render(r);require(same(browser_evidence(r,x,bind_work(root,CHECK,files)),r['check_nativo_browser']))
 else:require(r['kit_lock']=='PASS' and r['kit_checkout'] is False and r['check_nativo'] is False)
 d=root/(RENDER if render else CHECK)
 require(d.is_dir() and d.resolve()==d.absolute())
 extras={p.name for p in d.iterdir()}-set(files)-set(RUNTIME)
 require(extras in (set(),{'node_modules'}))
 for n,b in files.items():require(raw(d/n)==b)
 for n,digest in RUNTIME.items():require(sha(d/n)==digest)
 if extras:require((d/'node_modules').is_dir() and (d/'node_modules').resolve()==(d/'node_modules').absolute())
def main():
 p=argparse.ArgumentParser();p.add_argument('operation',choices=('state','browser','finish','ready-check','ready-render'));a=p.parse_args()
 runner_guard();r=read(ROOT/'gateway-out/receipt.json')
 if a.operation.startswith('ready-'):ready(ROOT,r,a.operation=='ready-render')
 else:{'state':stage_check,'browser':browser_check,'finish':finish}[a.operation](ROOT,r)
if __name__=='__main__':main()
