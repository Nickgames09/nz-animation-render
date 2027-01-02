"""Glitch Cut office state/browser/finish; only entrypoint on GitHub hosted Linux."""
import argparse,hashlib,json,math,os,re,shutil
from pathlib import Path
from fractions import Fraction
import nz_glitch_cut_fixture as a
ROOT=Path(__file__).resolve().parents[1]
PIN=ROOT/'engines/reel/glitch-cut-gateway/pinned'
OUT=ROOT/'gateway-out'
def require(ok,msg='Glitch Cut office QA rejected'):
 if not ok:raise ValueError(msg)
def raw(p):
 require(p.is_file() and not p.is_symlink() and p.resolve()==p.absolute(),'Not regular file');return p.read_bytes()
def read(p):return json.loads(raw(p),object_pairs_hook=a.unique,parse_constant=a.const)
def sha(p):return a.digest(raw(p))
def bound(r,root=ROOT,pin=PIN,sha_env=None):
 st=root/a.STAGE;out=root/'gateway-out';require(st.is_dir() and not st.is_symlink())
 env=a.decode(raw(st/'envelope.json'));expected,files=a.derive(env,pin)
 mutable={'estado','qa_tecnico','render_executado'}
 require(all(r.get(k)==v for k,v in expected.items() if k not in mutable))
 # Exact allowed gateway and progression metadata; no arbitrary fields.
 meta={'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'}
 progression={'kit_lock','kit_checkout','check_nativo_estados','check_nativo_browser','check_nativo'}
 extras=set(r)-set(expected)
 require(meta<=extras and extras<=meta|progression)
 require(type(r['git_commit'])is str and re.fullmatch(r'[a-f0-9]{40}',r['git_commit']) and r['git_commit']==(os.environ.get('GITHUB_SHA') if sha_env is None else sha_env))
 req=root/'geo/gateway/inbox'/(env['pedido']['id']+'.json');require(sha(req)==r['request_sha256'])
 require(all(type(r[k])is int and r[k]>=0 for k in ('history_entries','invalid_history_entries')))
 edit=out/'edicao';require(edit.is_dir() and not edit.is_symlink())
 require(type(r['edicao'])is dict and set(r['edicao'])=={'peca.json','montagem.json','parecer.json'} and {p.name for p in edit.iterdir()}==set(r['edicao']))
 for name,h in r['edicao'].items():require(sha(edit/name)==h)
 require(a.digest(a.canonical(read(edit/'peca.json')))==r['sha256_peca_canonica'])
 # Reverify expected staged files; allow only runner-created out and node_modules (not request paths).
 for n,b in files.items():require(raw(st/n)==b,'Stage changed')
 expected_dirs={x for n in files for x in Path(n).parents if x!=Path('.')}
 def inspect(d):
  for f in d.iterdir():
   rel=f.relative_to(st)
   require(not f.is_symlink())
   if rel in (Path('node_modules'),Path('work')/a.MOTOR/'out'):
    require(f.is_dir());continue
   if rel.as_posix() in files:require(f.is_file());continue
   require(f.is_dir() and rel in expected_dirs,'Unexpected stage entry');inspect(f)
 inspect(st)
 return expected,env
def state_close(left,right):
 if type(left)is bool:return type(right)is bool and left==right
 if type(left)is dict:return type(right)is dict and set(left)==set(right) and all(state_close(left[k],right[k]) for k in left)
 if type(left)is list:return type(right)is list and len(left)==len(right) and all(state_close(x,y) for x,y in zip(left,right))
 return type(left) in (int,float) and type(right) in (int,float) and math.isfinite(left) and math.isfinite(right) and abs(left-right)<1e-8
def browser_evidence(r,q,c_raw,pre_render=False):
 rawobj=json.loads(c_raw,object_pairs_hook=a.unique,parse_constant=a.const)
 require(rawobj['seek']==q,'Detached seeks')
 # mode is expected to be check-only for BOTH operation types before full render.
 expect=dict(r,operacao='render' if pre_render else 'check')
 ev=a.validate_native_check(c_raw,expect)
 if 'check_nativo_estados' in r:
  local=r['check_nativo_estados']['seek_states'];require(type(local)is list and len(local)==10)
  for state,row in zip(local,q):
   require(state['f']==row['f'] and set(state['state'])==set(row['state']))
   require(state_close(state['state'],row['state']))
 return dict(samples=10,seek_pass=10,roi_samples=35,physical_min=ev['physical_min'],final_min=ev['final_min'],flash_samples=18,flash_fraction_max=ev['flash_fraction_max'],flash_mean_max=ev['flash_mean_max'],
   source_sha256=rawobj['source_sha256'],brief_sha256=rawobj['brief_sha256'],renderer_sha256=rawobj['renderer_sha256'],
   origin_sha256=r['sha256_peca_canonica'],raw_evidence_sha256=a.digest(c_raw))
def write(r):
 (OUT/'receipt.json').write_bytes(a.canonical(r))
def stage_check(r):
 bound(r);local=a.check_local(ROOT/a.STAGE,r,PIN);write(dict(r,**{k:local[k] for k in ('estado','kit_lock','kit_checkout','check_nativo_estados','check_nativo')}))
def browser(r):
 import nz_geo_unified as u
 require(r['estado']=='state_checked_local' and r.get('kit_checkout') is False)
 bound(r);d=ROOT/a.STAGE/'work'/a.MOTOR/'out'
 ev=browser_evidence(r,read(d/'qa.json'),raw(d/'native-check.json'))
 require(not (d/'frames').exists() and not list(d.glob('*.mp4')))
 r.update(estado='state_checked',kit_checkout=True,check_nativo_browser=ev)
 r=u.browser_checked(r);write(r)
 for n in ('qa.json','native-check.json'):shutil.copyfile(d/n,OUT/('glitch-cut-check-'+n))
def decoded_text(log):
 tb=re.findall(r'^#tb 0: ([1-9]\d{0,9}/[1-9]\d{0,9})\s*$',log,re.M)
 require(len(tb)==1 and len(re.findall(r'^#dimensions 0: 720x1280\s*$',log,re.M))==1)
 unit=Fraction(tb[0]);hs=[]
 for l in log.splitlines():
  if not l or l.startswith('#'):continue
  v=[s.strip() for s in l.split(',')];require(len(v)==6 and re.fullmatch(r'[a-f0-9]{32}',v[-1]) and all(re.fullmatch(r'\d+',x) for x in v[:5]))
  a0,b,c,d,e=map(int,v[:5]);i=len(hs);require(a0==0 and b*unit==c*unit==Fraction(i,60) and d*unit==Fraction(1,60) and e>0);hs.append(v[-1])
 require(len(hs)==len(set(hs))==540);return len(hs)
def finish(r):
 import nz_geo_unified as u
 u.require_render(r);bound(r);d=ROOT/a.STAGE/'work'/a.MOTOR/'out'
 b=browser_evidence(r,read(d/'qa.json'),raw(d/'native-check.json'),True)
 # Previous browser check remains bound to preserved raw evidence.
 old=browser_evidence(r,read(OUT/'glitch-cut-check-qa.json'),raw(OUT/'glitch-cut-check-native-check.json'));require(old==r['check_nativo_browser'])
 n=read(d/'frames.json');frames=d/'frames';require(sorted(x.name for x in frames.iterdir())==[f'f{i:04d}.jpg' for i in range(540)])
 hs=[sha(frames/f'f{i:04d}.jpg') for i in range(540)]
 require(n['style_id']==a.MOTOR and n['native']==n['unique']==540 and n['adjacentDuplicates']==0 and n['hashes']==hs and len(set(hs))==540)
 hist=read(d/'receipt.json');spec=read(d.parent/'spec.json')
 require(hist['style_id']==a.MOTOR and hist['source_blob']==spec['source_blob'] and hist['source_sha256']==spec['source_sha256'] and hist['source_hashes']==spec['hashes'] and hist['native']==hist['unique_native']==hist['frames']==540 and hist['fps']==60 and hist['duration']==9 and hist['proof_only'] is True and hist['gateway_ready'] is False and hist['publication'] is False)
 require(type(hist['motion']['roi_lag_min'])in(int,float) and math.isfinite(hist['motion']['roi_lag_min']) and hist['motion']['roi_lag_min']>=1)
 require(type(hist['motion']['glitch_max_broad_luma_fraction_ge50']) in (int,float) and 0<=hist['motion']['glitch_max_broad_luma_fraction_ge50']<=.08)
 require(type(hist['motion']['glitch_max_average_luma_delta']) in (int,float) and 0<=hist['motion']['glitch_max_average_luma_delta']<=10)
 for name in ('source','master','review'):
  require(decoded_text(raw(d/f'{name}-decoded.md5').decode())==540)
  require(not re.search(r'freeze_(?:start|end|duration):|black_(?:start|end|duration):',raw(d/f'{name}-quality.log').decode()))
 for name in ('master','review'):
  p=d/f'{name}.mp4';meta=read(d/f'{name}-probe.json');require(len(meta['streams'])==1)
  v=meta['streams'][0];require(v['codec_type']=='video' and (v['width'],v['height'],v['r_frame_rate'],v['avg_frame_rate'],int(v['nb_frames']))==(720,1280,'60/1','60/1',540))
  require(v['color_space']==v['color_transfer']==v['color_primaries']=='bt709' and v['color_range']=='tv' and abs(float(meta['format']['duration'])-9)<.002)
  pts=[float(x['best_effort_timestamp_time']) for x in read(d/f'{name}-pts.json')['frames']]
  require(len(pts)==540 and all(math.isfinite(x) and abs(x-i/60)<.000002 for i,x in enumerate(pts)))
  require(hist[name]['sha256']==sha(p) and hist[name]['bytes']==p.stat().st_size and hist[name]['unique_decoded']==540 and hist[name]['pts_valid'] is True)
 require((d/'review.mp4').stat().st_size<=5242880)
 for n in ('master.mp4','review.mp4','sheet.jpg','frames.json','native-check.json','qa.json','source-quality.log','master-quality.log','review-quality.log','source-decoded.md5','master-decoded.md5','review-decoded.md5','master-probe.json','review-probe.json','master-pts.json','review-pts.json'):
  raw(d/n);shutil.copyfile(d/n,OUT/n)
 shutil.copyfile(d/'receipt.json',OUT/'glitch-cut-historical-qa.json')
 r.update(estado='rendered',qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False,render_executado=True,can_export=False,source_decoded_unique=540,master_mp4_sha256=sha(OUT/'master.mp4'),review_mp4_sha256=sha(OUT/'review.mp4'),physics_min=b['physical_min'],final_min=b['final_min'],decoded_roi_min=hist['motion']['roi_lag_min'],decoded_flash_fraction_max=hist['motion']['glitch_max_broad_luma_fraction_ge50'],decoded_flash_mean_max=hist['motion']['glitch_max_average_luma_delta'])
 write(r)
def main():
 p=argparse.ArgumentParser();p.add_argument('operation',choices=('state','browser','finish'));op=p.parse_args().operation
 require(os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('RUNNER_ENVIRONMENT')=='github-hosted' and os.environ.get('RUNNER_OS')=='Linux' and os.environ.get('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render','Runner only')
 {'state':stage_check,'browser':browser,'finish':finish}[op](read(OUT/'receipt.json'))
if __name__=='__main__':main()
