"""Validate fully decoded candidate; move into public review artifact only on PASS."""
import argparse,json,hashlib,re,subprocess,math
from pathlib import Path
def run(args):return subprocess.check_output(args)
def require(ok):
 if not ok:raise ValueError('QA técnico bloqueado')
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--candidate',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);ap.add_argument('--motor',choices=['reel-skills-bar-race','reel-skills-line-graph','reel-skills-timeline-rail','reel-skills-versus','reel-skills-code-live-split'],default='reel-skills-bar-race');a=ap.parse_args()
 v=a.candidate;o=a.out;receipt=o/'receipt.json';r=json.loads(receipt.read_bytes())
 require(r['motor']==a.motor and r['estado']=='checked' and r['operacao']=='render' and r['frames']==576)
 require(v.is_file() and not v.is_symlink() and v.stat().st_size<=5000000)
 ss=json.loads(run(['ffprobe','-v','error','-show_streams','-of','json',str(v)]))['streams']
 require(len(ss)==1);s=ss[0]
 require(s['codec_type']=='video' and (s['width'],s['height'])==(720,1280) and s['r_frame_rate']==s['avg_frame_rate']=='60/1' and int(s['nb_frames'])==576)
 require(s['color_range']=='tv' and all(s.get(k)=='bt709' for k in ('color_space','color_primaries','color_transfer')))
 pts=json.loads(run(['ffprobe','-v','error','-select_streams','v','-show_frames','-show_entries','frame=best_effort_timestamp_time','-of','json',str(v)]))['frames']
 require(len(pts)==576)
 error=max(abs(float(f['best_effort_timestamp_time'])-i/60) for i,f in enumerate(pts));require(error<=1e-6)
 md5=run(['ffmpeg','-v','error','-i',str(v),'-map','0:v','-f','framemd5','-']).decode()
 hashes=[l.rsplit(',',1)[-1].strip() for l in md5.splitlines() if l and not l.startswith('#')]
 require(len(hashes)==len(set(hashes))==576)
 gate=subprocess.run(['ffmpeg','-hide_banner','-i',str(v),'-vf','scale=180:320,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10:pic_th=0.98','-f','null','-'],capture_output=True,text=True)
 (o/'gate.log').write_text(gate.stderr);require(gate.returncode==0 and not re.search(r'freeze_start|black_start',gate.stderr))
 raw=run(['ffmpeg','-v','error','-i',str(v),'-vf','scale=180:320,format=gray','-f','rawvideo','-']);n=180*320;require(len(raw)==576*n)
 near=0
 for i in range(1,576):
  d=[abs(x-y) for x,y in zip(raw[(i-1)*n:i*n],raw[i*n:(i+1)*n])]
  near+=sum(d)/n<=.2 and sum(x>5 for x in d)/n<=.005
 roi=None
 if a.motor=='reel-skills-versus':
  radii=r['check_nativo_estados']['radii'];require(len(radii)==2)
  roi=[]
  for cx,radius in zip((185,538),radii):
   # Inner 75% of each rotating disc, no belt/ground/camera pixels.
   cy=721-radius;ids=[y*180+x for y in range(320) for x in range(180) if ((4*x+2-cx)**2+(4*y+2-cy)**2)<=(.75*radius)**2]
   require(len(ids)>100)
   changed=near_roi=0
   for i in range(1,576):
    a0=(i-1)*n;b0=i*n
    d=[abs(raw[a0+j]-raw[b0+j]) for j in ids]
    changed+=any(d);near_roi+=sum(d)/len(d)<=.2 and sum(z>5 for z in d)/len(d)<=.005
   require(changed==575)
   roi.append(dict(radius=radius,pixels=len(ids),changed=changed,near=near_roi,pairs=575))
 output_roi=None
 if a.motor=='reel-skills-code-live-split':
  # Top drawing panel only: excludes editor, caption and application progress.
  ids=[y*180+x for y in range(35,165) for x in range(9,171)]
  output_roi=[]
  for j in range(6):
   changed=near_roi=0
   for i in range(j*96+1,(j+1)*96):
    a0=(i-1)*n;b0=i*n
    d=[abs(raw[a0+k]-raw[b0+k]) for k in ids]
    changed+=any(d);near_roi+=sum(d)/len(d)<=.2 and sum(z>5 for z in d)/len(d)<=.005
   require(changed>=15)
   output_roi.append(dict(stage=j,pixels=len(ids),changed=changed,near=near_roi,pairs=95))
 qa=dict(width=720,height=1280,frames=576,unique=576,fps=60,pts_maxerror=error,near=near,pairs=575,color='BT709 TV',alerts=[],bytes=v.stat().st_size,sha256=hashlib.sha256(v.read_bytes()).hexdigest(),audio='mudo',wheel_roi=roi,code_output_roi=output_roi)
 subprocess.run(['ffmpeg','-v','error','-i',str(v),'-vf','fps=2,scale=180:320,tile=6x4','-frames:v','1',str(o/'folha.jpg')],check=True)
 (o/'qa.json').write_text(json.dumps(qa,indent=2)+'\n')
 v.rename(o/'review.mp4')
 r.update(estado='rendered',qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False,render_executado=True,review_mp4_sha256=qa['sha256'],audio='mudo',master=False)
 receipt.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':main()
