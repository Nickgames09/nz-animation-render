"""Runner-only native evidence gate for the historical UI Launch Canvas route."""
import argparse,json,math,os,re,shutil,subprocess,tempfile,sys
from pathlib import Path
from fractions import Fraction
import nz_ui_launch_fixture as k
ROOT=Path(__file__).resolve().parents[1]
SAMPLES=[round(i*539/9) for i in range(10)]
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
def state_evidence(r,q):
 req(type(q)is dict and set(q)=={'samples','state_unique','reverse_seeks','state_sha256','historical_physics','geometry','pixel_qa','maxPointerStep','sequence','reverse','dragContacts','sliderContacts','buttonContacts',*BIND})
 req(all(type(q[n])is int and q[n]==540 for n in ('samples','state_unique','reverse_seeks')) and eq(q['historical_physics'],5) and q['geometry'] is True and q['pixel_qa'] is False and hash64(q['state_sha256']))
 req(finite(q['maxPointerStep']) and 0<q['maxPointerStep']<48 and (q['sequence'],q['reverse']) in [('drag-adjust-assemble',False),('adjust-drag-assemble',True)])
 req(type(q['reverse'])is bool and all(type(q[n])is int and q[n]>0 for n in ('dragContacts','sliderContacts','buttonContacts')))
 req(all(hash64(r[field]) and q[key]==r[field] for key,field in BIND.items()))
def browser_evidence(r,q,seek):
 req(type(q)is dict and set(q)=={'schema','mode','samples','seek_exact','indices','sha256','lag','min','render_executado','compiled_sha256','publicacao',*BIND})
 req(q['schema']=='nz-ui-launch-native-check/1' and q['mode']=='check-only' and eq(q['samples'],10) and q['seek_exact'] is True and eq(q['indices'],SAMPLES) and q['render_executado'] is q['publicacao'] is False)
 hs=q['sha256'];req(type(hs)is list and len(hs)==len(set(hs))==10 and all(hash64(v) for v in hs))
 req(all(hash64(r[field]) and q[key]==r[field] for key,field in BIND.items()) and q['compiled_sha256']==r['sha256_scene_compilada'])
 req(type(seek)is list and len(seek)==10)
 for i,v in zip(SAMPLES,seek):
  req(type(v)is dict and eq(v['f'],i) and v['same'] is v['stateEqual'] is True)
  l=v['luma'];req(all(finite(l[n]) for n in ('mean','min','max','bright')) and 20<=l['mean']<=255 and 0<=l['min']<=l['max']<=255 and l['max']-l['min']>=60 and .15<=l['bright']<=1)
  st=v['state'];req(finite(st['z']) and abs(st['z']-i/60)<1e-9 and all(finite(st[n]) for n in ('x','y','slider','adjust','drag','tileX','tileY','p')))
  req(90<=st['x']<=620 and 650<=st['y']<=1150 and 195<=st['tileX']<=500 and 705-1e-8<=st['tileY']<=825+1e-8 and all(0<=st[n]<=1 for n in ('slider','adjust','drag','p')))
  req(st['sequence'] in ('drag-adjust-assemble','adjust-drag-assemble') and st['sequence']==r['check_nativo_estados']['sequence'])
  req(all(type(st[n])is bool for n in ('isDown','run','done','dropped','adjusted')))
  if st['action']=='drag':req(st['isDown'] and not st['dropped'] and abs(st['x']-st['tileX'])<1e-8 and abs(st['y']-st['tileY'])<1e-8)
  elif st['action']=='adjust':req(st['isDown'] and abs(st['x']-(128+464*st['slider']))<1e-8 and st['y']==690)
  elif st['action']=='assemble':req(st['isDown'] and st['dropped'] and st['adjusted'] and st['x']==360 and st['y']==985)
  else:req(st['action']=='none' and not st['isDown'])
  req(not st['run'] or st['dropped'] and st['adjusted'] and st['z']>=6.08)
  req(not st['done'] or st['run'] and st['p']>=1 and st['z']>=8.98)
 lag=q['lag'];req(type(lag)is list and len(lag)==34)
 for i,v in zip(range(30,540,15),lag):req(eq(v['f'],i) and finite(v['mad']) and 1<=v['mad']<=255)
 req(finite(q['min']) and q['min']==min(v['mad'] for v in lag))
 return {'samples':10,'seek_pass':10,'physical_samples':34,'physics_min':q['min'],'raw_evidence_sha256':k.digest(k.canonical([q,seek])),**{a:q[a] for a in BIND},'compiled_sha256':q['compiled_sha256']}
def trusted_dir(d):req(d.is_dir() and not d.is_symlink() and d.resolve()==d.absolute())
def bound(r,root,phase):
 import nz_geo_gateway as gw
 from nz_geo_edicao import write_edit_kit
 d=root/k.STAGE;out=root/'gateway-out';pin=root/'engines/reel/ui-launch-gateway/pinned';inbox=root/'geo/gateway/inbox'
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
 req(set(p.name for p in d.iterdir())==(set(files) if phase=='state' else set(files)|{'out','node_modules'}))
 for n,b in files.items():req(raw(d/n)==b)
 if phase!='state':
  trusted_dir(d/'out');trusted_dir(d/'node_modules')
 return d,pin
def write(r,root):
 p=root/'gateway-out/receipt.json';raw(p);tmp=p.with_name('receipt.pending');req(not tmp.exists() and not tmp.is_symlink());tmp.write_bytes(k.canonical(r));tmp.replace(p)
def state(r,root):
 d,p=bound(r,root,'state');q=k.check_local(d,r,p);state_evidence(r,q['check_nativo_estados'])
 r.update(estado='state_checked_local',kit_lock='PASS',kit_checkout=False,check_nativo_estados=q['check_nativo_estados']);write(r,root)
def browser(r,root):
 import nz_geo_unified as uni
 d,_=bound(r,root,'browser');o=d/'out';req(not (o/'frames').exists() and not list(o.glob('*.mp4')))
 q=browser_evidence(r,read(o/'native-check.json'),read(o/'qa.json'))
 r.update(estado='state_checked',kit_checkout=True,check_nativo_browser=q)
 r=uni.browser_checked(r);write(r,root)
 for n in ['native-check.json','qa.json']:shutil.copyfile(o/n,root/'gateway-out'/('ui-launch-check-'+n))
 # Preserve exact native seek evidence across historical render's qa.json rewrite.
 shutil.copyfile(o/'qa.json',o/'qa-check-only.json')
def pre_render(r,root):
 import nz_geo_unified as uni
 uni.require_render(r);d,_=bound(r,root,'render');o=d/'out'
 req(not (o/'frames').exists() and not list(o.glob('*.mp4')))
 req(eq(browser_evidence(r,read(o/'native-check.json'),read(o/'qa-check-only.json')),r['check_nativo_browser']))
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
 q=read(o/'native-check.json');req(eq(browser_evidence(r,q,read(o/'qa-check-only.json')),r['check_nativo_browser']))
 spec=read(d/'spec.json');native=read(o/'frames.json');fd=o/'frames';trusted_dir(fd);req(sorted(p.name for p in fd.iterdir())==[f'f{i:04d}.jpg' for i in range(540)])
 hs=[hashfile(fd/f'f{i:04d}.jpg') for i in range(540)];req(native['style_id']==k.MOTOR and native['source_blob']==spec['source_blob'] and eq([native['native'],native['unique'],native['adjacentDuplicates'],native['fps'],native['duration']],[540,540,0,60,9]) and native['hashes']==hs and len(set(hs))==540)
 req(q['sha256']==[hs[i] for i in SAMPLES]);req(eq(browser_evidence(r,q,read(o/'qa.json')),r['check_nativo_browser']))
 old=read(o/'receipt.json');req(old['source_blob']==spec['source_blob'] and old['source_hashes']==spec['hashes'] and old['source_sha256']==spec['source_sha256'] and old['style_id']==k.MOTOR)
 req(eq([old['native'],old['unique_native'],old['frames'],old['fps'],old['duration']],[540,540,540,60,9.0]) and old['proof_only'] is True and old['gateway_ready'] is old['publication'] is False and finite(old['motion']['roi_lag_min']) and old['motion']['roi_lag_min']>=1)
 for name in ['source','master','review']:
  req(not re.search(r'freeze_(?:start|end|duration):|black_(?:start|end|duration):',raw(o/(name+'-quality.log')).decode()));decoded(o/(name+'-decoded.md5'))
 for name in ['master','review']:
  h=hashfile(o/(name+'.mp4'));rep=old[name];req(rep['sha256']==h and rep['bytes']==(o/(name+'.mp4')).stat().st_size and eq(rep['unique_decoded'],540) and rep['pts_valid'] is True)
  meta=read(o/(name+'-probe.json'));req(len(meta['streams'])==1);v=meta['streams'][0]
  req(v['codec_type']=='video' and (v['width'],v['height'],v['r_frame_rate'],v['avg_frame_rate'],int(v['nb_frames']))==(720,1280,'60/1','60/1',540) and v['color_space']==v['color_transfer']==v['color_primaries']=='bt709' and v['color_range']=='tv' and v['pix_fmt']=='yuv420p' and abs(float(meta['format']['duration'])-9)<.002)
  pts=[float(v['best_effort_timestamp_time']) for v in read(o/(name+'-pts.json'))['frames']];req(len(pts)==540 and all(math.isfinite(v) and abs(v-i/60)<.000002 for i,v in enumerate(pts)))
 req((o/'review.mp4').stat().st_size<=5242880)
 out=root/'gateway-out'
 for n in ['review.mp4','master.mp4','sheet.jpg','frames.json','source-quality.log','master-quality.log','review-quality.log','source-decoded.md5','master-decoded.md5','review-decoded.md5','master-probe.json','review-probe.json','master-pts.json','review-pts.json']:
  raw(o/n);req(not (out/n).exists() and not (out/n).is_symlink());shutil.copyfile(o/n,out/n)
 shutil.copyfile(o/'receipt.json',out/'ui-launch-native-receipt.json')
 r.update(estado='rendered',qa_tecnico='PASS',render_executado=True,can_export=False,master_mp4_sha256=hashfile(out/'master.mp4'),review_mp4_sha256=hashfile(out/'review.mp4'),source_decoded_unique=540,roi_lag_min=old['motion']['roi_lag_min']);write(r,root)
def main():
 a=argparse.ArgumentParser();a.add_argument('op',choices=['state','browser','pre-render','finish']);x=a.parse_args()
 req(os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('RUNNER_ENVIRONMENT')=='github-hosted' and os.environ.get('RUNNER_OS')=='Linux' and os.environ.get('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render' and Path(os.environ['GITHUB_WORKSPACE']).resolve()==ROOT)
 {'state':state,'browser':browser,'pre-render':pre_render,'finish':finish}[x.op](read(ROOT/'gateway-out/receipt.json'),ROOT)
if __name__=='__main__':
 try:main()
 except Rejected as e:raise SystemExit('UI Launch office rejected (gate '+str(e)+')')
 except (ValueError,TypeError,KeyError,IndexError,OSError,subprocess.SubprocessError) as e:raise SystemExit('UI Launch office rejected ('+type(e).__name__+')')
