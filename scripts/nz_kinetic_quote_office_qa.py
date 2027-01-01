"""Runner-only state -> native browser -> render QA for the original kinetic quote path."""
import argparse,hashlib,json,math,os,re,shutil,subprocess,tempfile
from fractions import Fraction
from pathlib import Path
import nz_kinetic_quote_fixture as k
ROOT=Path(__file__).resolve().parents[1]
EXPECTED=[0,95,96,191,287,288,383,479,575]
WINDOWS=[(j*96+i,j*96+i+30) for j in range(6) for i in (0,24,48,65)]
BIND={'source_sha256':'sha256_fonte_adaptada','brief_sha256':'sha256_brief_canonica','renderer_sha256':'sha256_renderer_adaptado','origin_sha256':'sha256_peca_canonica'}
HEX=re.compile(r'[0-9a-f]{64}\Z')
STATES={'kit_lock','kit_checkout','check_nativo_estados'}
BROWSER={'check_nativo_browser'}
MOVIE='NZ-Um-Plano-Kinetic-Quote-Cloud.mp4'
def require(ok,msg='Kinetic Quote office QA rejected'):
 if not ok:raise ValueError(msg)
def raw(p):
 require(p.is_file() and not p.is_symlink() and p.resolve()==p.absolute() and p.stat().st_size>0,'Regular nonempty bound QA file')
 return p.read_bytes()
def read(p):return k.strict(raw(p))
def sha(p):return k.digest(raw(p))
def finite(x):return type(x) in (int,float) and math.isfinite(x)
def integer(x):return type(x)is int
def eq(a,b):return k.canonical(a)==k.canonical(b)
def bounded_hash(x):return type(x)is str and HEX.fullmatch(x) is not None
def state_evidence(r,s):
 require(type(s)is dict and set(s)=={'samples','state_unique','reverse_seeks','reverseSeeking','maxStep','maxRotationStep','geometry','pixel_qa',*BIND})
 require(all(integer(s.get(i)) and s[i]==576 for i in ['samples','state_unique','reverse_seeks']))
 require(s['reverseSeeking'] is s['geometry'] is True and s['pixel_qa'] is False)
 require(finite(s['maxStep']) and 0<s['maxStep']<3 and finite(s['maxRotationStep']) and 0<=s['maxRotationStep']<.004)
 require(all(bounded_hash(r.get(field)) and s[key]==r[field] for key,field in BIND.items()))
def browser_evidence(r,q,brief):
 require(type(q)is dict and set(q)=={'schema','boundary','sha256','reverseSeeking','metrics','windows','full_render','publicacao','qa_artistico','assembled_sha256',*BIND})
 require(q['schema']=='nz-kinetic-quote-native-check/1' and eq(q['boundary'],EXPECTED) and q['reverseSeeking'] is True and q['full_render'] is q['publicacao'] is False and q['qa_artistico']=='PENDENTE')
 hs=q['sha256'];require(type(hs)is list and len(hs)==len(set(hs))==9 and all(bounded_hash(x) for x in hs))
 require(all(bounded_hash(r.get(field)) and q[key]==r[field] for key,field in BIND.items()) and q['assembled_sha256']==r['sha256_assembled'])
 expected=[(p[i],p[i+2]) for p in brief['parts'] for i in range(2)]
 require(type(q['metrics'])is list and len(q['metrics'])==12 and len(expected)==12)
 for v,(label,target) in zip(q['metrics'],expected):
  require(type(v)is dict and set(v)=={'label','target','size','width','ascent','descent'})
  require(v['label']==label and eq(v['target'],target))
  require(all(finite(v[n]) for n in ('size','width','ascent','descent')))
  require(36<=v['size']<310 and abs(v['width']-target)<1 and 15<v['ascent']<=310 and 0<=v['descent']<=310)
 require(type(q['windows'])is list and len(q['windows'])==24)
 for v,(a,b) in zip(q['windows'],WINDOWS):
  require(type(v)is dict and set(v)=={'start','end','ratio','yellowDelta'} and eq([v['start'],v['end']],[a,b]))
  require(finite(v['ratio']) and .004<v['ratio']<=1 and integer(v['yellowDelta']) and 0<v['yellowDelta']<=180*164)
 return {'samples':9,'seek_pass':9,'glyph_metrics':12,'roi_windows':24,'min_ratio':min(v['ratio'] for v in q['windows']),'min_yellow_delta':min(v['yellowDelta'] for v in q['windows']),**{key:q[key] for key in BIND},'assembled_sha256':q['assembled_sha256'],'raw_evidence_sha256':k.digest(k.canonical(q))}
def trusted_dir(p):require(p.is_dir() and not p.is_symlink() and p.resolve()==p.absolute(),'Unsafe directory')
def receipt_bound(r,env,expected,phase):
 require(type(r)is dict and k.META<=set(r),'Metadata missing')
 extra=STATES|BROWSER if phase=='finish' else STATES if phase=='browser' else set()
 require(set(r)==set(expected)|k.META|extra,'Unexpected gateway metadata')
 change={'estado','check_nativo'} if phase!='state' else set()
 require(all(eq(r.get(i),v) for i,v in expected.items() if i not in change))
 require(type(r['git_commit'])is str and re.fullmatch('[0-9a-f]{40}',r['git_commit']) is not None and isinstance(r['request_sha256'],str) and HEX.fullmatch(r['request_sha256']) is not None)
 require(all(integer(r[n]) and r[n]>=0 for n in ('history_entries','invalid_history_entries')))
 edits=r['edicao'];require(type(edits)is dict and set(edits)=={'peca.json','montagem.json','parecer.json'} and all(bounded_hash(h) for h in edits.values()))
 require(r['estado']==(k.READY if phase=='state' else 'state_checked_local' if phase=='browser' else 'checked') and r['check_nativo'] is (phase=='finish'))
 if phase!='state':
  require(r['kit_lock']=='PASS' and r['kit_checkout'] is (phase=='finish'));state_evidence(r,r['check_nativo_estados'])
def bound_files(r,root,phase):
 import nz_geo_gateway as gw
 from nz_geo_edicao import write_edit_kit
 root=root.absolute();trusted_dir(root)
 stage=root/k.STAGE;out=root/'gateway-out';pin=root/'engines/reel/kinetic-quote-gateway/pinned';inbox=root/'geo/gateway/inbox'
 for d in [stage,out,pin,inbox,out/'edicao']:trusted_dir(d)
 env=k.decode(raw(stage/'envelope.json'));expected,files=k.derive(env,pin);receipt_bound(r,env,expected,phase)
 require(r['git_commit']==os.environ.get('GITHUB_SHA')==subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip())
 request=inbox/(env['pedido']['id']+'.json');rr=raw(request);require(k.digest(rr)==r['request_sha256'])
 history=[]
 for p in sorted(inbox.glob('*.json')):
  if p==request:continue
  try:b=raw(p) if p.stat().st_size<=272*1024 else None
  except (OSError,ValueError):b=None
  history.append((p.stem,b))
 previous,invalid=gw.parse_history(history)
 require(r['history_entries']==len(previous) and r['invalid_history_entries']==invalid)
 require(eq(gw.resolve_request(rr,previous),env));require(gw.history_gate(env,previous)==r['sha256_peca_canonica'])
 edit=out/'edicao';require(set(p.name for p in edit.iterdir())==set(r['edicao']))
 with tempfile.TemporaryDirectory() as tmp:
  new=dict(r);write_edit_kit(tmp,env,new)
  require(eq(new['edicao'],r['edicao']))
  for name,h in new['edicao'].items():require(sha(edit/name)==h and raw(edit/name)==raw(Path(tmp)/'edicao'/name))
 require(set(p.name for p in stage.iterdir())==(set(files) if phase=='state' else set(files)|{'node_modules','out'}))
 for name,data in files.items():require(raw(stage/name)==data,'Staged source changed')
 if phase!='state':
  trusted_dir(stage/'node_modules');trusted_dir(stage/'out')
 return env,expected,files
def write(r,root):
 p=root/'gateway-out/receipt.json';raw(p);temp=p.with_name('receipt.pending');require(not temp.exists() and not temp.is_symlink());temp.write_bytes(k.canonical(r));temp.replace(p)
def stage_check(r,root):
 _,_,_=bound_files(r,root,'state');local=k.check_local(root/k.STAGE,r,root/'engines/reel/kinetic-quote-gateway/pinned')
 state_evidence(r,local['check_nativo_estados']);r.update(estado='state_checked_local',kit_lock='PASS',kit_checkout=False,check_nativo_estados=local['check_nativo_estados'],check_nativo=False);write(r,root)
def browser_check(r,root):
 import nz_geo_unified as uni
 bound_files(r,root,'browser');d=root/k.STAGE/'out'
 require(set(p.name for p in d.iterdir())=={'native-check.json'})
 q=read(d/'native-check.json');b=browser_evidence(r,q,read(d.parent/'brief.json'))
 r.update(estado='state_checked',kit_checkout=True,check_nativo_browser=b)
 r=uni.browser_checked(r);write(r,root)
 shutil.copyfile(d/'native-check.json',root/'gateway-out/kinetic-quote-check.json')
def decoded(p):
 s=raw(p).decode();tb=re.findall(r'^#tb 0: ([1-9]\d{0,9}/[1-9]\d{0,9})\s*$',s,re.M)
 require(len(tb)==1 and len(re.findall(r'^#dimensions 0: 720x1280\s*$',s,re.M))==1)
 u=Fraction(tb[0]);hs=[]
 for l in s.splitlines():
  if not l or l.startswith('#'):continue
  v=[x.strip() for x in l.split(',')]
  require(len(v)==6 and re.fullmatch('[0-9a-f]{32}',v[-1]) and all(re.fullmatch(r'\d+',a) for a in v[:5]))
  a=list(map(int,v[:5]));i=len(hs);require(a[0]==0 and a[1]*u==a[2]*u==Fraction(i,60) and a[3]*u==Fraction(1,60) and a[4]>0)
  hs.append(v[-1])
 require(len(hs)==len(set(hs))==576);return len(hs)
def render_evidence(r,d):
 n=read(d/'frames.json');fd=d/'frames';trusted_dir(fd)
 require(sorted(x.name for x in fd.iterdir())==[f'f{i:04d}.png' for i in range(576)])
 hs=[sha(fd/f'f{i:04d}.png') for i in range(576)]
 require(eq([n['nativeFrames'],n['nativeUnique']],[576,576]) and len(set(hs))==576 and n['sha256']==hs)
 det=read(d/'determinism.json');require(eq(det['frames'],EXPECTED) and det['reverseSeeking'] is True and det['sha256']==[hs[i] for i in EXPECTED])
 native=read(d/'native-check.json');require(det['sha256']==native['sha256'])
 phy=read(d/'physics.json');require(eq(phy['states'],576) and phy['boundary287To288'] is True and phy['cameraFixed'] is True)
 for key,lim in [('maxStep',3),('maxRotationStep',.004)]:require(finite(phy[key]) and 0<phy[key]<lim and abs(phy[key]-r['check_nativo_estados'][key])<1e-9)
 for label,offset,target in [('starts',0,0),('ends',95,1)]:
  require(type(phy[label])is list and len(phy[label])==6)
  for j,v in enumerate(phy[label]):require(eq([v['frame'],v['beat']],[j*96+offset,j]) and finite(v['fill']) and abs(v['fill']-target)<1e-12)
 require(not re.search(r'freeze_(?:start|end|duration):|black_(?:start|end|duration):',raw(d/'quality.log').decode()))
 require(decoded(d/'decoded.md5')==decoded(d/'source-decoded.md5')==576)
 s=read(d/'ffprobe.json')['streams'];require(len(s)==1);s=s[0]
 require(s['codec_type']=='video' and eq([s['width'],s['height'],s['r_frame_rate'],s['avg_frame_rate'],s['nb_frames'],s['color_space'],s['color_transfer'],s['color_primaries'],s['pix_fmt'],s['color_range']],[720,1280,'60/1','60/1','576','bt709','bt709','bt709','yuv420p','tv']))
 require(abs(float(s['duration'])-9.6)<.001)
 pts=[float(x['best_effort_timestamp_time']) for x in read(d/'pts.json')['frames']]
 require(len(pts)==576 and all(math.isfinite(x) and abs(x-i/60)<.0001 for i,x in enumerate(pts)))
 roi=read(d/'roi.json');require(eq(roi['roi'],[0,56,180,164]) and len(roi['windows'])==24)
 for v,(a,b) in zip(roi['windows'],WINDOWS):
  require(eq([v['start'],v['end']],[a,b]) and finite(v['ratio']) and .004<v['ratio']<=1 and all(integer(v[x]) for x in ('yellowBefore','yellowAfter','yellowDelta')))
  require(0<=v['yellowBefore']<v['yellowAfter']<=180*164 and v['yellowDelta']==v['yellowAfter']-v['yellowBefore'])
 require(roi['minRatio']==min(v['ratio'] for v in roi['windows']) and roi['minYellowDelta']==min(v['yellowDelta'] for v in roi['windows']))
 q=read(d/'receipt.json');movie=d/MOVIE;h=sha(movie);require(0<movie.stat().st_size<=int(4.5*1024*1024))
 require(q['schema']=='nz-kinetic-quote-cloud/1' and q['source']=='satyaxbt/reel-skills@'+r['source_pin'] and q['recovered_scene_sha256']==r['sha256_fonte_historica'] and q['native_kit_blob']=='46bb1c28b030a2e64519baba570974a88b7042e7' and q['native_style_blob']=='406cacb1033e9ae364793a8c4797ae9b1b8ae8f4')
 require(eq([q['native_frames'],q['decoded_unique'],q['encoded_fps'],q['duration']],[576,576,60,9.6]) and q['manual_t_to_k'] is q['bt709'] is True and q['direct_RS_renderAt'] is q['audio'] is q['art_approved'] is q['publication'] is False and q['sha256']==h)
 return {'review_mp4_sha256':h,'source_decoded_unique':576,'export_native_qa_sha256':sha(d/'receipt.json'),'native_frame_list_sha256':k.digest(k.canonical(hs)),'roi_min_ratio':roi['minRatio'],'roi_min_yellow_delta':roi['minYellowDelta']}
def pre_render(r,root):
 import nz_geo_unified as uni
 uni.require_render(r);bound_files(r,root,'finish');d=root/k.STAGE/'out'
 require(set(p.name for p in d.iterdir())=={'native-check.json'})
 b=browser_evidence(r,read(d/'native-check.json'),read(d.parent/'brief.json'));require(eq(b,r['check_nativo_browser']))
def finish(r,root):
 import nz_geo_unified as uni
 uni.require_render(r);bound_files(r,root,'finish');d=root/k.STAGE/'out'
 b=browser_evidence(r,read(d/'native-check.json'),read(d.parent/'brief.json'));require(eq(b,r['check_nativo_browser']))
 evidence=render_evidence(r,d);out=root/'gateway-out'
 for a,name in [(MOVIE,'review.mp4'),*[(n,'kinetic-quote-'+n) for n in ['frames.json','determinism.json','physics.json','quality.log','decoded.md5','source-decoded.md5','ffprobe.json','pts.json','roi.json','receipt.json']]]:
  raw(d/a);dest=out/name;require(not dest.exists() and not dest.is_symlink());shutil.copyfile(d/a,dest)
 r.update(estado='rendered',qa_tecnico='PASS',render_executado=True,can_export=False,**evidence)
 require(sha(out/'review.mp4')==evidence['review_mp4_sha256']);write(r,root)
def main():
 a=argparse.ArgumentParser();a.add_argument('operation',choices=['state','browser','pre-render','finish']);x=a.parse_args()
 require(os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('RUNNER_ENVIRONMENT')=='github-hosted' and os.environ.get('RUNNER_OS')=='Linux' and os.environ.get('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render' and Path(os.environ['GITHUB_WORKSPACE']).resolve()==ROOT)
 r=read(ROOT/'gateway-out/receipt.json')
 {'state':stage_check,'browser':browser_check,'pre-render':pre_render,'finish':finish}[x.operation](r,ROOT)
if __name__=='__main__':
 try:main()
 except (ValueError,OSError,TypeError,KeyError,IndexError,subprocess.SubprocessError):raise SystemExit('Kinetic Quote office rejected')
