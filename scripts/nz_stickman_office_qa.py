"""Runner-only final decoded QA; preserve historical full physical-motion gates and stricter office limits."""
import argparse,json,hashlib,subprocess,re,statistics,os
from pathlib import Path
from nz_stickman_fixture import native_evidence,require
def run(*args):return subprocess.check_output(args)
def metric(raw,step):
 size=180*320;require(len(raw)==size*540);d=[]
 for i in range(step,540,step):
  a=raw[(i-step)*size:i*size-(step-1)*size];b=raw[i*size:(i+1)*size]
  d.append(sum(abs(x-y) for x,y in zip(a,b))/size)
 tail=d[-(60//step):];win=[v for j,v in enumerate(d) if 305<=(j+1)*step<=350]
 return dict(pairs=len(d),median_luma_delta=statistics.median(d),near_fraction_lt_0_25=sum(v<.25 for v in d)/len(d),tail_1s_median=statistics.median(tail),tail_1s_near_fraction=sum(v<.25 for v in tail)/len(tail),pour_window_median=statistics.median(win),pour_window_near_fraction=sum(v<.25 for v in win)/len(win))
def motion_gate(m):
 require(m['median_luma_delta']>=.25 and m['near_fraction_lt_0_25']<=.70 and m['tail_1s_median']>=.30 and m['tail_1s_near_fraction']<=.70 and m['pour_window_median']>=.25 and m['pour_window_near_fraction']<=.70)
def main(v,o):
 require(all(os.environ.get(k)==x for k,x in [('GITHUB_ACTIONS','true'),('RUNNER_ENVIRONMENT','github-hosted'),('RUNNER_OS','Linux'),('GITHUB_REPOSITORY','Nickgames09/nz-animation-render')]))
 r=json.loads((o/'receipt.json').read_bytes());from nz_geo_unified import require_render
 require_render(r);native_evidence(r);require(r['frames']==540 and r['estado']=='checked' and r['operacao']=='render')
 require(v.is_file() and not v.is_symlink() and 0<v.stat().st_size<=5000000 and not (o/'review.mp4').exists())
 s=json.loads(run('ffprobe','-v','error','-show_streams','-show_format','-show_frames','-of','json',str(v)))
 require(len(s['streams'])==1);st=s['streams'][0];require(st['codec_type']=='video' and (st['width'],st['height'])==(720,1280) and st['r_frame_rate']==st['avg_frame_rate']=='60/1' and int(st['nb_frames'])==540)
 require(st['color_range']=='tv' and all(st.get(k)=='bt709' for k in ('color_space','color_primaries','color_transfer')))
 pts=[float(f['best_effort_timestamp_time']) for f in s['frames'] if f['media_type']=='video'];require(len(pts)==540);err=max(abs(t-i/60) for i,t in enumerate(pts));require(err<=1e-6 and abs(float(s['format']['duration'])-9)<.002)
 def hashes(text):
  a=[l.rsplit(',',1)[-1].strip() for l in text.splitlines() if l and not l.startswith('#')];require(len(a)==len(set(a))==540 and all(re.fullmatch(r'[0-9a-f]{32}',h) for h in a));return a
 hashes(run('ffmpeg','-v','error','-i',str(v),'-map','0:v','-f','framemd5','-').decode());hashes((o/'stickman-source-decoded.md5').read_text())
 for n in ('stickman-source-gate','stickman-historical-gate'):
  require(not re.search('freeze_start|black_start',(o/(n+'.log')).read_text()))
 for n,f in [('full','freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.1:pic_th=0.98'),('scaled','scale=180:320,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.1:pic_th=0.98')]:
  p=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-xerror','-i',str(v),'-vf',f,'-an','-f','null','-'],capture_output=True,text=True)
  (o/('stickman-'+n+'-gate.log')).write_text(p.stderr);require(p.returncode==0 and not re.search('freeze_start|black_start',p.stderr))
 raw=run('ffmpeg','-v','error','-i',str(v),'-vf','scale=180:320:flags=area,format=gray','-f','rawvideo','-');adj=metric(raw,1);matched=metric(raw,2);motion_gate(matched)
 ids=[y*180+x for y in range(60,240) for x in range(6,174)]
 z=[bytes(raw[i*180*320+j] for j in ids) for i in range(540)];lag=[sum(abs(x-y) for x,y in zip(z[i-30],z[i]))/len(z[i]) for i in range(30,540)];require(len(lag)==510 and min(lag)>.05)
 qa=dict(width=720,height=1280,frames=540,unique=540,fps=60,pts_maxerror=err,color='BT709 TV',alerts=[],bytes=v.stat().st_size,sha256=hashlib.sha256(v.read_bytes()).hexdigest(),motion_adjacent_60=adj,motion_matched_30=matched,roi_lag_min=min(lag),source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'])
 subprocess.run(['ffmpeg','-v','error','-i',str(v),'-vf','fps=2,scale=180:320,tile=6x3','-frames:v','1',str(o/'folha.jpg')],check=True)
 (o/'qa.json').write_text(json.dumps(qa,indent=2)+'\n');v.rename(o/'review.mp4')
 r.update(estado='rendered',qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False,render_executado=True,review_mp4_sha256=qa['sha256'],audio='mudo',master=False);(o/'receipt.json').write_text(json.dumps(r,indent=2)+'\n')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--candidate',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args();main(a.candidate,a.out)
