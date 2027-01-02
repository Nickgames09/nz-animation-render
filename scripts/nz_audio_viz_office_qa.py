"""Runner-only original fixed data-region motion QA; silent, no audio stream."""
import argparse,json,hashlib,subprocess,re,statistics,os
from pathlib import Path
from nz_audio_viz_fixture import require,native_evidence
def run(*args):return subprocess.check_output(args)
def metric(b,n,step,start=0,end=360):
 vals=[sum(abs(x-y) for x,y in zip(b[(i-step)*n:(i-step+1)*n],b[i*n:(i+1)*n]))/n for i in range(start+step,end,step)]
 return dict(pairs=len(vals),median_luma_delta=statistics.median(vals),near_fraction_lt_0_25=sum(x<.25 for x in vals)/len(vals))
def motion_gate(x):require(x['median_luma_delta']>=.25 and x['near_fraction_lt_0_25']<=.7)
def main(v,o):
 require(all(os.environ.get(k)==x for k,x in [('GITHUB_ACTIONS','true'),('RUNNER_ENVIRONMENT','github-hosted'),('RUNNER_OS','Linux'),('GITHUB_REPOSITORY','Nickgames09/nz-animation-render')]))
 r=json.loads((o/'receipt.json').read_bytes());from nz_geo_unified import require_render
 require_render(r);native_evidence(r);require(r['frames']==360 and r['estado']=='checked' and r['operacao']=='render')
 require(v.is_file() and not v.is_symlink() and 0<v.stat().st_size<=5000000 and not (o/'review.mp4').exists())
 p=json.loads(run('ffprobe','-v','error','-show_streams','-show_format','-show_frames','-of','json',str(v)))
 require(len(p['streams'])==1);s=p['streams'][0];require(s['codec_type']=='video' and (s['width'],s['height'])==(720,1280) and s['r_frame_rate']==s['avg_frame_rate']=='60/1' and int(s['nb_frames'])==360)
 require(s['color_range']=='tv' and all(s.get(k)=='bt709' for k in ('color_space','color_primaries','color_transfer')))
 pts=[float(f['best_effort_timestamp_time']) for f in p['frames'] if f['media_type']=='video'];require(len(pts)==360);err=max(abs(t-i/60) for i,t in enumerate(pts));require(err<=1e-6 and abs(float(p['format']['duration'])-6)<.002)
 def hashes(text):
  a=[l.rsplit(',',1)[-1].strip() for l in text.splitlines() if l and not l.startswith('#')];require(len(a)==len(set(a))==360 and all(re.fullmatch(r'[0-9a-f]{32}',h) for h in a));return a
 hashes(run('ffmpeg','-v','error','-i',str(v),'-map','0:v','-f','framemd5','-').decode());hashes((o/'audio-viz-source-decoded.md5').read_text())
 for n in ('audio-viz-source-gate','audio-viz-historical-gate'):require(not re.search('freeze_start|black_start',(o/(n+'.log')).read_text()))
 for n,f in [('full','freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.1:pic_th=0.98'),('scaled','scale=180:320,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.1:pic_th=0.98')]:
  r1=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-xerror','-i',str(v),'-vf',f,'-an','-f','null','-'],capture_output=True,text=True);(o/('audio-viz-'+n+'-gate.log')).write_text(r1.stderr);require(r1.returncode==0 and not re.search('freeze_start|black_start',r1.stderr))
 def raw(f,w,h):
  b=run('ffmpeg','-v','error','-i',str(v),'-vf',f+',format=gray','-f','rawvideo','-');n=w*h;require(len(b)==n*360);return b,n
 b,n=raw('scale=180:320:flags=area',180,320);adj=metric(b,n,1);matched=metric(b,n,2);motion_gate(matched)
 ring,nr=raw('crop=640:590:40:200,scale=160:148:flags=area',160,148);wave,nw=raw('crop=640:150:40:825,scale=160:38:flags=area',160,38)
 rings=metric(ring,nr,2);waves=metric(wave,nw,2);rt=metric(ring,nr,2,300);wt=metric(wave,nw,2,300)
 for x in (rings,waves,rt,wt):motion_gate(x)
 qa=dict(width=720,height=1280,frames=360,unique=360,fps=60,pts_maxerror=err,color='BT709 TV',audio='mudo',alerts=[],bytes=v.stat().st_size,sha256=hashlib.sha256(v.read_bytes()).hexdigest(),motion_adjacent_60=adj,motion_matched_30=matched,ring_roi=rings,wave_roi=waves,ring_tail_roi=rt,wave_tail_roi=wt,analysis_sha256=r['expected_analysis_sha256'],source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'])
 subprocess.run(['ffmpeg','-v','error','-i',str(v),'-vf',"select='not(mod(n,30))',scale=180:320,tile=4x3",'-frames:v','1',str(o/'folha.jpg')],check=True)
 (o/'qa.json').write_text(json.dumps(qa,indent=2)+'\n');v.rename(o/'review.mp4');r.update(estado='rendered',qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False,render_executado=True,review_mp4_sha256=qa['sha256'],audio='mudo',master=False);(o/'receipt.json').write_text(json.dumps(r,indent=2)+'\n')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--candidate',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args();main(a.candidate,a.out)
