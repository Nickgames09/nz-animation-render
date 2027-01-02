"""Runner-only native evidence gate for the historical Isometric Canvas route."""
import argparse,json,math,os,re,shutil,subprocess,tempfile,sys
from pathlib import Path
from fractions import Fraction
import nz_isometric_fixture as k
ROOT=Path(__file__).resolve().parents[1]
SAMPLES=[0,59,119,179,239,299,359,419,479,539]
TIMES=[0,1.7,3.8,5.25,6.25,400/60,425/60,7.9,8.98]
HEX=re.compile('[0-9a-f]{64}\\Z')
BIND={'source_sha256':'sha256_fonte_adaptada','plan_sha256':'sha256_plan_adaptado','brief_sha256':'sha256_brief_canonica','renderer_sha256':'sha256_renderer_adaptado','origin_sha256':'sha256_peca_canonica'}
STATE={'kit_lock','kit_checkout','check_nativo_estados'}
class Rejected(ValueError):
 pass
def req(ok):
 if not ok:
  caller=sys._getframe(1)
  raise Rejected(f'{caller.f_code.co_name}:{caller.f_lineno}')
def raw(p):
 req(p.is_file() and not p.is_symlink() and p.resolve()==p.absolute() and p.stat().st_size>0);return p.read_bytes()
def read(p):return k.strict(raw(p))
def hashfile(p):return k.digest(raw(p))
def eq(x,y):return k.canonical(x)==k.canonical(y)
def finite(v):return type(v) in (int,float) and math.isfinite(v)
def hash64(v):return type(v)is str and HEX.fullmatch(v)
def physical_evidence(physical,actual):
 req(type(physical)is dict and eq(physical['frames'],540) and physical['actual_seek_draw_state'] is actual and hash64(physical['sha256']) and eq(physical['fixed_projection'],[360,640,38]) and eq(physical['previous_freeze_interval'],[6.25,425/60]))
 req(type(physical['contactSamples'])is int and physical['contactSamples']>700 and physical['artistic_QA']=='pending')
 req(all(finite(physical[n]) and 0<=physical[n]<1e-8 for n in ('maxRollingSlipSpeed','maxContactGroundError','maxPlantedSlipSpeed','maxPairAABBPenetration')))
 req(finite(physical['bus_world_displacement']) and physical['bus_world_displacement']>2 and finite(physical['passenger_world_displacement']) and physical['passenger_world_displacement']>.45)
def state_evidence(r,q):
 req(type(q)is dict and set(q)=={'samples','state_unique','reverse_seeks','state_sha256','geometry','pixel_qa','firstRow','firstCross','physical','physics_gate_reports',*BIND})
 req(all(type(q[n])is int and q[n]==540 for n in ('samples','state_unique','reverse_seeks')) and q['geometry'] is True and q['pixel_qa'] is False and hash64(q['state_sha256']) and eq(q['physics_gate_reports'],3))
 req((q['firstRow'],q['firstCross']) in [([0,1,2,8,9],[]),([8,9],[0,1,2,3])])
 req(all(hash64(r[field]) and q[key]==r[field] for key,field in BIND.items()));physical_evidence(q['physical'],False)
def browser_evidence(r,q,seek,physical,gate,motion_sha):
 req(type(q)is dict and set(q)=={'schema','samples','hashes','seek_exact','native_states','compiled_sha256','motion_sha256','render_executado','publicacao',*BIND})
 req(q['schema']=='nz-isometric-native-check/1' and eq(q['samples'],SAMPLES) and q['seek_exact'] is True and eq(q['native_states'],540) and q['render_executado'] is q['publicacao'] is False)
 hs=q['hashes'];req(type(hs)is list and len(hs)==len(set(hs))==10 and all(hash64(v) for v in hs))
 req(all(hash64(r[field]) and q[key]==r[field] for key,field in BIND.items()) and q['compiled_sha256']==r['sha256_scene_compilada'])
 req(type(seek)is list and len(seek)==9)
 for t,v in zip(TIMES,seek):req(type(v)is dict and finite(v['t']) and abs(v['t']-t)<1e-9 and v['same'] is True)
 physical_evidence(physical,True);req(hash64(motion_sha) and physical['sha256']==q['motion_sha256']==motion_sha)
 req(type(gate)is dict and gate['artistic_QA']=='pending' and type(gate['reports'])is list and len(gate['reports'])==3)
 for name,z in zip(('truck','walking','bus_and_pedestrians'),gate['reports']):
  req(z['name']==name and z['status']=='objective_checks_passed' and z['issues']==[] and z['publication'] is False and z['artistic_QA']=='pending')
 return {'samples':540,'seek_pass':10,'original_seek_pass':9,'physical_samples':540,'physics_gate_reports':3,'raw_evidence_sha256':k.digest(k.canonical([q,seek,physical,gate])),'motion_sha256':motion_sha,'bus_world_displacement':physical['bus_world_displacement'],'passenger_world_displacement':physical['passenger_world_displacement'],'contactSamples':physical['contactSamples'],**{a:q[a] for a in BIND},'compiled_sha256':q['compiled_sha256']}
def trusted_dir(d):req(d.is_dir() and not d.is_symlink() and d.resolve()==d.absolute())
def bound(r,root,phase):
 import nz_geo_gateway as gw
 from nz_geo_edicao import write_edit_kit
 d=root/k.STAGE;out=root/'gateway-out';pin=root/'engines/reel/isometric-gateway/pinned';inbox=root/'geo/gateway/inbox'
 for p in (root,d,out,pin,inbox,out/'edicao'):trusted_dir(p)
 env=k.decode(raw(d/'envelope.json'));expected,files=k.derive(env,pin)
 extra=set() if phase=='state' else STATE if phase=='browser' else STATE|{'check_nativo_browser'}
 req(set(r)==set(expected)|k.META|extra)
 req(all(eq(r.get(n),v) for n,v in expected.items() if phase=='state' or n not in ('estado','check_nativo')))
 req(r['estado']==(k.READY if phase=='state' else 'state_checked_local' if phase=='browser' else 'checked') and r['check_nativo'] is (phase=='render'))
 if phase!='state':req(r['kit_lock']=='PASS' and r['kit_checkout'] is (phase=='render'));state_evidence(r,r['check_nativo_estados'])
 req(type(r['git_commit'])is str and re.fullmatch('[0-9a-f]{40}',r['git_commit']) and r['git_commit']==os.environ.get('GITHUB_SHA')==subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip())
 p=inbox/(env['pedido']['id']+'.json');rr=raw(p);req(hash64(r['request_sha256']) and k.digest(rr)==r['request_sha256'])
 hist=[]
 for f in sorted(inbox.glob('*.json')):
  if f==p:continue
  try:b=raw(f) if f.stat().st_size<=272*1024 else None
  except (OSError,ValueError):b=None
  hist.append((f.stem,b))
 previous,invalid=gw.parse_history(hist)
 req(eq(r['history_entries'],len(previous)) and eq(r['invalid_history_entries'],invalid))
 resolved=gw.resolve_request(rr,previous)
 req(eq(resolved,env) and gw.history_gate(env,previous)==r['sha256_peca_canonica'])
 req(type(r['edicao'])is dict and set(r['edicao'])=={'peca.json','montagem.json','parecer.json'} and set(p.name for p in (out/'edicao').iterdir())==set(r['edicao']))
 with tempfile.TemporaryDirectory() as t:
  # Gateway originally serializes the resolved request in its insertion order.
  # The stage envelope has canonical key order; only use it for canonical equivalence.
  q=dict(r);write_edit_kit(t,resolved,q);req(eq(q['edicao'],r['edicao']))
  for n,h in q['edicao'].items():req(hashfile(out/'edicao'/n)==h and raw(out/'edicao'/n)==raw(Path(t)/'edicao'/n))
 req(set(p.name for p in d.iterdir())==({str(Path(n).parts[0]) for n in files} if phase=='state' else {str(Path(n).parts[0]) for n in files}|{'out','node_modules'}))
 trusted_dir(d/'upstream');trusted_dir(d/'upstream/kit');req(set(str(p.relative_to(d)) for p in (d/'upstream').rglob('*'))=={n for n in k.stage_names(files) if n.startswith('upstream/')})
 for n,b in files.items():req(raw(d/n)==b)
 if phase!='state':
  trusted_dir(d/'out');trusted_dir(d/'node_modules')
 return d,pin
def write(r,root):
 p=root/'gateway-out/receipt.json';raw(p);tmp=p.with_name('receipt.pending');req(not tmp.exists() and not tmp.is_symlink());tmp.write_bytes(k.canonical(r));tmp.replace(p)
def state(r,root):
 d,p=bound(r,root,'state');q=k.check_local(d,r,p);state_evidence(r,q['check_nativo_estados'])
 r.update(estado='state_checked_local',kit_lock='PASS',kit_checkout=False,check_nativo_estados=q['check_nativo_estados']);write(r,root)
def read_browser_evidence(r,o):
 return browser_evidence(r,read(o/'native-check.json'),read(o/'determinism-check.json'),read(o/'motion-physical-check.json'),read(o/'physics-check.json'),hashfile(o/'motion-check.json'))
def browser(r,root):
 import nz_geo_unified as uni
 d,_=bound(r,root,'browser');o=d/'out';req(not (o/'frames').exists() and not list(o.glob('*.mp4')))
 q=read_browser_evidence(r,o)
 r.update(estado='state_checked',kit_checkout=True,check_nativo_browser=q)
 r=uni.browser_checked(r);write(r,root)
 for n in ['native-check.json','determinism-check.json','motion-physical-check.json','physics-check.json','motion-check.json']:shutil.copyfile(o/n,root/'gateway-out'/('isometric-check-'+n))
def pre_render(r,root):
 import nz_geo_unified as uni
 uni.require_render(r);d,_=bound(r,root,'render');o=d/'out';req(not (o/'frames').exists() and not list(o.glob('*.mp4')))
 req(eq(read_browser_evidence(r,o),r['check_nativo_browser']))
def decoded(p):
 s=raw(p).decode();tb=re.findall(r'^#tb 0: ([1-9]\d*/[1-9]\d*)\s*$',s,re.M);req(len(tb)==1 and '#dimensions 0: 720x1280' in s)
 u=Fraction(tb[0]);hs=[]
 for line in s.splitlines():
  if not line or line.startswith('#'):continue
  a=[v.strip() for v in line.split(',')];req(len(a)==6 and re.fullmatch('[a-f0-9]{32}',a[5]) and all(re.fullmatch(r'\d+',v) for v in a[:5]));v=list(map(int,a[:5]));i=len(hs);req(v[0]==0 and v[1]*u==v[2]*u==Fraction(i,60) and v[3]*u==Fraction(1,60) and v[4]>0);hs.append(a[5])
 req(len(hs)==len(set(hs))==540)
def finish(r,root):
 import nz_geo_unified as uni
 uni.require_render(r);d,_=bound(r,root,'render');o=d/'out'
 q=read(o/'native-check.json');req(eq(read_browser_evidence(r,o),r['check_nativo_browser']))
 native=read(o/'frames.json');fd=o/'frames';trusted_dir(fd);req(sorted(p.name for p in fd.iterdir())==[f'f{i:04d}.png' for i in range(540)])
 hs=[hashfile(fd/f'f{i:04d}.png') for i in range(540)];req(eq([native['count'],native['unique'],native['adjacentDuplicates']],[540,540,0]) and native['sha256']==hs and len(set(hs))==540)
 req(q['hashes']==[hs[i] for i in SAMPLES])
 for t,v in zip(TIMES,read(o/'determinism.json')):req(abs(v['t']-t)<1e-9 and v['same'] is True)
 req(len(read(o/'determinism.json'))==9)
 motion_sha=hashfile(o/'motion.json');req(motion_sha==q['motion_sha256'])
 phy=read(o/'motion-physical-receipt.json');physical_evidence(phy,True);req(phy['sha256']==motion_sha)
 gate=read(o/'physics-receipt.json');req(len(gate['reports'])==3 and all(z['status']=='objective_checks_passed' and z['issues']==[] and z['publication'] is False for z in gate['reports']))
 req(not re.search(r'freeze_(?:start|end|duration):|black_(?:start|end|duration):',raw(o/'quality.log').decode()))
 req(not re.search(r'freeze_(?:start|end|duration):|black_(?:start|end|duration):',raw(o/'strict-quality.log').decode()))
 decoded(o/'decoded.md5')
 v=read(o/'ffprobe.json');req(len(v['streams'])==1);s=v['streams'][0]
 req(s['codec_type']=='video' and (s['width'],s['height'],s['r_frame_rate'],s['avg_frame_rate'],int(s['nb_frames']))==(720,1280,'60/1','60/1',540) and s['color_space']==s['color_transfer']==s['color_primaries']=='bt709' and s['pix_fmt']=='yuv420p' and abs(float(v['format']['duration'])-9)<.03)
 pts=[float(a['best_effort_timestamp_time']) for a in read(o/'pts.json')['frames']]
 req(len(pts)==540 and all(math.isfinite(a) and abs(a-i/60)<.0001 for i,a in enumerate(pts)))
 mv=o/'review.mp4';mh=hashfile(mv);req(mv.stat().st_size<=20_000_000)
 out=root/'gateway-out'
 for n in ['review.mp4','contact.jpg','frames.json','determinism.json','motion.json','motion-physical-receipt.json','physics-receipt.json','quality.log','strict-quality.log','decoded.md5','ffprobe.json','pts.json']:
  raw(o/n);req(not (out/n).exists() and not (out/n).is_symlink());shutil.copyfile(o/n,out/n)
 r.update(estado='rendered',qa_tecnico='PASS',render_executado=True,can_export=False,review_mp4_sha256=hashfile(out/'review.mp4'),native_unique=540,decoded_unique=540,physics_draw_state_sha256=motion_sha);req(r['review_mp4_sha256']==mh);write(r,root)
def main():
 a=argparse.ArgumentParser();a.add_argument('op',choices=['state','browser','pre-render','finish']);x=a.parse_args()
 req(os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('RUNNER_ENVIRONMENT')=='github-hosted' and os.environ.get('RUNNER_OS')=='Linux' and os.environ.get('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render' and Path(os.environ['GITHUB_WORKSPACE']).resolve()==ROOT)
 {'state':state,'browser':browser,'pre-render':pre_render,'finish':finish}[x.op](read(ROOT/'gateway-out/receipt.json'),ROOT)
if __name__=='__main__':
 try:main()
 except Rejected as e:raise SystemExit('Isometric office rejected (gate '+str(e)+')')
 except (ValueError,TypeError,KeyError,IndexError,OSError,subprocess.SubprocessError) as e:raise SystemExit('Isometric office rejected ('+type(e).__name__+')')
