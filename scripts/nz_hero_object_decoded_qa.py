"""Dedicated runner-only Hero Object export gate. No source recapture."""
import hashlib,json,math,statistics,subprocess,re,os,sys
from nz_hero_object_fixture import canonical,decode
from pathlib import Path
from nz_geo_unified import require_render
def require(v):
 if not v:raise ValueError('Hero Object strict decoded QA blocked')
PROOF_ID='unit-hero-object-native-v4-20270102'
PROOF_REF='refs/heads/test/dot-hero-object-native-v4-20270102'
RAW_SHA='bc2f7ee014f986ba2aa9af324b74d90464578bba1fe611473d8d9f2b7ef47dca'
ORIGIN_SHA='a36de3649095c965187e4e8a1e1037008379b514f66eadc40554d33e7ac75dc1'
def sha(b):return hashlib.sha256(b).hexdigest()
def raw(p):
 require(p.is_file() and not p.is_symlink() and p.resolve()==p.absolute())
 return p.read_bytes()
def verify_proof(r,o,root):
 require(os.getenv('GITHUB_REF')==PROOF_REF and os.getenv('GITHUB_RUN_ATTEMPT')=='1')
 head=subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()
 require(bool(re.fullmatch(r'[a-f0-9]{40}',head)) and r.get('git_commit')==os.getenv('GITHUB_SHA')==head)
 path=root/'geo/gateway/inbox'/f'{PROOF_ID}.json';b=raw(path);x=decode(b,PROOF_ID)
 require(sha(b)==r.get('request_sha256')==RAW_SHA and sha(canonical(x))==r.get('sha256_envelope_canonico')==RAW_SHA)
 require(x['pedido']['id']==x['pedido']['peca']==r.get('id')==r.get('peca')==PROOF_ID and x['pedido']['motor']==r.get('motor')=='reel-skills-hero-object-doc' and x['operacao']==r.get('operacao')=='render')
 require(x['peca']['parametros']==r.get('parametros_normalizados')=={'ciclo':'avance-curto'})
 require(sha(canonical(x['peca']))==x['origem_sha256']==r.get('origem_sha256_declarado')==r.get('sha256_peca_canonica')==ORIGIN_SHA)
 require(r.get('publicacao') is False and r.get('qa_artistico')=='PENDENTE' and r.get('audio')=='mudo' and r.get('master') is False and r.get('render_executado') is False)
 b=r['check_nativo_browser'];src=root/'hero-object-frames'
 require(src.is_dir() and not src.is_symlink() and src.resolve()==src.absolute())
 frames=sorted(src.glob('f*.jpg'));require([p.name for p in frames]==[f'f{i:04d}.jpg' for i in range(480)])
 hashes=[sha(raw(p)) for p in frames];require(len(set(hashes))==480)
 require(raw(o/'native-hashes.txt')==('\n'.join(hashes)+'\n').encode() and sha('\n'.join(hashes).encode())==b['source_frame_list_sha256'])
 return head
def verify_source_gates(o):
 md=raw(o/'hero-source-decoded.md5')
 hashes=[l.rsplit(',',1)[-1].strip() for l in md.decode().splitlines() if l and not l.startswith('#')]
 require(len(hashes)==len(set(hashes))==480 and all(re.fullmatch(r'[a-f0-9]{32}',h) for h in hashes))
 result={'source_decoded_unique':480,'source_decoded_md5_sha256':sha(md)}
 for label in ('full','scaled'):
  log=raw(o/f'hero-source-{label}.log')
  require(bool(log) and not re.search(rb'freeze_start|black_start',log))
  result[f'source_{label}_gate_sha256']=sha(log)
 return result
def finish(v,o,r,result,head,run):
 # The actual sheet is generated from the already QA-passing MP4, not the scene.
 sheet=o/'folha.jpg';review=o/'review.mp4';qa=o/'qa.json';receipt=o/'receipt.json';temp=o/'receipt.final.tmp'
 require(all(not p.exists() and not p.is_symlink() for p in (sheet,review,qa,temp)))
 require(sha(raw(v))==result['sha256'] and result.get('source_gates')==verify_source_gates(o))
 run('ffmpeg','-v','error','-i',str(v),'-vf','fps=2,scale=180:320,tile=4x4','-frames:v','1',str(sheet))
 sb=raw(sheet);require(len(sb)>1000 and sb[:2]==b'\xff\xd8' and sb[-2:]==b'\xff\xd9')
 require(sha(raw(v))==result['sha256'])
 result.update(git_commit=head,request_sha256=RAW_SHA,origin_sha256=ORIGIN_SHA,config_sha256=r['config_sha256'],derived_scene_sha256=r['sha256_fonte_adaptada'],native_source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'],sheet_sha256=sha(sb),render_executado=True,master=False)
 qa.write_text(json.dumps(result,indent=2)+'\n')
 v.rename(review);require(sha(raw(review))==result['sha256'])
 rr=dict(r,estado='rendered',qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False,render_executado=True,review_mp4_sha256=result['sha256'],review_sheet_sha256=result['sheet_sha256'],qa_sha256=sha(raw(qa)),source_gates=result['source_gates'],audio='mudo',master=False)
 temp.write_text(json.dumps(rr,ensure_ascii=False,indent=2)+'\n');temp.replace(receipt)
def main(v,o):
 require(os.getenv('GITHUB_ACTIONS')=='true' and os.getenv('RUNNER_ENVIRONMENT')=='github-hosted' and os.getenv('RUNNER_OS')=='Linux' and os.getenv('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render')
 v=v.absolute();o=o.absolute();root=Path.cwd();require(o.is_dir() and not o.is_symlink() and o.resolve()==o.absolute())
 r=json.loads(raw(o/'receipt.json'));require_render(r);require(r['motor']=='reel-skills-hero-object-doc' and r['frames']==480 and v.is_file() and not v.is_symlink() and v.resolve()==v.absolute() and 0<v.stat().st_size<=5000000)
 head=verify_proof(r,o,root)
 source_gates=verify_source_gates(o)
 p=o/'hero-native-projection.json';require(p.is_file() and not p.is_symlink() and hashlib.sha256(p.read_bytes()).hexdigest()==r['check_nativo_browser']['projection_sha256'])
 def run(*a):return subprocess.check_output(a)
 ss=json.loads(run('ffprobe','-v','error','-show_streams','-show_format','-of','json',str(v)));require(len(ss['streams'])==1);s=ss['streams'][0]
 require(s['codec_type']=='video' and (s['width'],s['height'])==(720,1280) and s['r_frame_rate']==s['avg_frame_rate']=='60/1' and int(s['nb_frames'])==480 and abs(float(ss['format']['duration'])-8)<.002)
 require(s['color_range']=='tv' and all(s.get(k)=='bt709' for k in ('color_space','color_transfer','color_primaries')))
 pts=json.loads(run('ffprobe','-v','error','-select_streams','v','-show_frames','-show_entries','frame=best_effort_timestamp_time','-of','json',str(v)))['frames'];require(len(pts)==480)
 e=max(abs(float(f['best_effort_timestamp_time'])-i/60) for i,f in enumerate(pts));require(e<=1e-6)
 hashes=[l.rsplit(',',1)[-1].strip() for l in run('ffmpeg','-v','error','-i',str(v),'-map','0:v','-f','framemd5','-').decode().splitlines() if l and not l.startswith('#')];require(len(hashes)==len(set(hashes))==480)
 for label,flt in [('historical','blackdetect=d=0.15:pix_th=0.1,freezedetect=n=-60dB:d=0.65'),('full','freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10'),('scaled','scale=180:320:flags=area,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10')]:
  q=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(v),'-vf',flt,'-f','null','-'],capture_output=True,text=True);(o/('hero-'+label+'.log')).write_text(q.stderr);require(q.returncode==0 and not re.search(r'freeze_start|black_start',q.stderr))
 decoded_gray=run('ffmpeg','-v','error','-i',str(v),'-vf','scale=180:320:flags=area,format=gray','-f','rawvideo','-');n=180*320;require(len(decoded_gray)==480*n)
 crops=[b''.join(decoded_gray[i*n+y*180+8:i*n+y*180+172] for y in range(52,250)) for i in range(480)];changed=st=mx=0
 for i in range(1,480):
  if crops[i]!=crops[i-1]:changed+=1;st=0
  else:st+=1;mx=max(mx,st)
 require(changed>=470 and mx<=12)
 lag=[sum(abs(a-b) for a,b in zip(crops[i],crops[i-30]))/len(crops[i]) for i in range(30,480)];require(min(lag)>.05 and statistics.median(lag)>.3)
 result=dict(source_gates=source_gates,motor=r['motor'],native_frames=480,decoded_unique=480,fps=60,duration=8,bt709=True,video_only=True,black_or_freeze=False,pts_error=e,roi_changed=changed,roi_max_stall=mx,roi_min_lag30=min(lag),roi_median_lag30=statistics.median(lag),sha256=hashlib.sha256(v.read_bytes()).hexdigest(),qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False)
 finish(v,o,r,result,head,run)
if __name__=='__main__':main(Path(sys.argv[1]),Path(sys.argv[2]))
