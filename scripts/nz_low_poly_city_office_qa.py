"""Runner-only exact historical perceptual and stronger strict silent export gates."""
import argparse,hashlib,json,os,re,statistics,subprocess
from pathlib import Path
from nz_low_poly_city_fixture import require,native_evidence
def run(*a):return subprocess.check_output(a)
def hashes(s):
 x=[l.rsplit(',',1)[-1].strip() for l in s.splitlines() if l and not l.startswith('#')]
 require(len(x)==len(set(x))==540 and all(re.fullmatch(r'[0-9a-f]{32}',h) for h in x));return x
def metric(raw,n,step):
 d=[sum(abs(a-b) for a,b in zip(raw[(i-step)*n:(i-step+1)*n],raw[i*n:(i+1)*n]))/n for i in range(step,540,step)]
 return dict(pairs=len(d),median_luma_delta=statistics.median(d),near_fraction_lt_0_25=sum(x<.25 for x in d)/len(d))
def motion_gate(q):require(q['median_luma_delta']>=.25 and q['near_fraction_lt_0_25']<=.70)
def main(v,o):
 require(all(os.environ.get(k)==x for k,x in [('GITHUB_ACTIONS','true'),('RUNNER_ENVIRONMENT','github-hosted'),('RUNNER_OS','Linux'),('GITHUB_REPOSITORY','Nickgames09/nz-animation-render')]))
 from nz_geo_unified import require_render
 r=json.loads((o/'receipt.json').read_bytes());require_render(r);native_evidence(r)
 require(v.is_file() and not v.is_symlink() and 0<v.stat().st_size<=5000000 and not (o/'review.mp4').exists())
 p=json.loads(run('ffprobe','-v','error','-show_streams','-show_format','-show_frames','-of','json',str(v)));require(len(p['streams'])==1);s=p['streams'][0]
 require(s['codec_type']=='video' and (s['width'],s['height'])==(720,1280) and s['r_frame_rate']==s['avg_frame_rate']=='60/1' and int(s['nb_frames'])==540)
 require(s['color_range']=='tv' and all(s.get(k)=='bt709' for k in ('color_space','color_primaries','color_transfer')))
 pts=[float(f['best_effort_timestamp_time']) for f in p['frames'] if f['media_type']=='video'];require(len(pts)==540);err=max(abs(t-i/60) for i,t in enumerate(pts));require(err<=1e-6 and abs(float(p['format']['duration'])-9)<.002)
 hashes(run('ffmpeg','-v','error','-i',str(v),'-map','0:v','-f','framemd5','-').decode());hashes((o/'city-source-decoded.md5').read_text())
 require(not re.search('freeze_start|black_start',(o/'city-source-gate.log').read_text()))
 for n,f in [('historical','blackdetect=d=0.15:pix_th=0.1,freezedetect=n=-60dB:d=0.65'),('strict','blackdetect=d=0.15:pix_th=0.1,freezedetect=n=-50dB:d=0.5'),('scaled','scale=180:320,blackdetect=d=0.15:pix_th=0.1:pic_th=0.98,freezedetect=n=-50dB:d=0.5')]:
  q=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-xerror','-i',str(v),'-vf',f,'-an','-f','null','-'],capture_output=True,text=True);(o/('city-'+n+'-gate.log')).write_text(q.stderr);require(q.returncode==0 and not re.search('freeze_start|black_start',q.stderr))
 raw=run('ffmpeg','-v','error','-i',str(v),'-vf','scale=180:320:flags=area,format=gray','-f','rawvideo','-');n=180*320;require(len(raw)==n*540)
 adj=metric(raw,n,1);matched=metric(raw,n,2);(o/'city-decoded-motion.log').write_text(json.dumps(dict(adjacent_60=adj,matched_30=matched),indent=2)+'\n');motion_gate(matched)
 qa=dict(width=720,height=1280,frames=540,unique=540,fps=60,pts_maxerror=err,color='BT709 TV',audio='mudo',alerts=[],bytes=v.stat().st_size,sha256=hashlib.sha256(v.read_bytes()).hexdigest(),motion_adjacent_60=adj,motion_matched_30=matched,native=r['check_nativo_browser']['physical'],source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'])
 subprocess.run(['ffmpeg','-v','error','-i',str(v),'-vf','fps=2,scale=180:320,tile=6x3','-frames:v','1',str(o/'folha.jpg')],check=True)
 (o/'qa.json').write_text(json.dumps(qa,indent=2)+'\n');v.rename(o/'review.mp4');r.update(estado='rendered',qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False,render_executado=True,review_mp4_sha256=qa['sha256'],audio='mudo',master=False);(o/'receipt.json').write_text(json.dumps(r,indent=2)+'\n')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--candidate',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args();main(a.candidate,a.out)

