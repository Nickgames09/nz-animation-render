"""Strict native PAPER pilot output gates; no MP4 delivered on failure."""
import argparse,json,hashlib,re,subprocess
from pathlib import Path
def run(a):return subprocess.check_output(a)
def need(ok):
 if not ok:raise ValueError('PAPER pilot QA blocked')
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--candidate',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args()
 v=a.candidate;o=a.out;receipt=o/'receipt.json';r=json.loads(receipt.read_bytes())
 need(r['estado']=='checked' and r['perfil']=='paper-object-stage-v1' and r['operacao']=='piloto' and r['frames_peca']>=1800 and r['kit_lock']=='PASS')
 n=r['render_interval']['frames'];need(60<=n<=300 and r['state_checks']==r['frames_peca']*2)
 seeks=json.loads((o/'seek.json').read_bytes());need(seeks['frames']==n and seeks['fps']==30 and seeks['source_unique']==n and seeks['unique']==5 and seeks['deterministic'] is True)
 need(v.is_file() and not v.is_symlink() and v.stat().st_size<=5000000)
 ss=json.loads(run(['ffprobe','-v','error','-show_streams','-of','json',str(v)]))['streams'];need(len(ss)==1);s=ss[0]
 need(s['codec_type']=='video' and (s['width'],s['height'])==(720,1280) and s['r_frame_rate']==s['avg_frame_rate']=='30/1' and int(s['nb_frames'])==n)
 need(s['color_range']=='tv' and all(s.get(k)=='bt709' for k in ('color_space','color_primaries','color_transfer')))
 pts=json.loads(run(['ffprobe','-v','error','-select_streams','v','-show_frames','-show_entries','frame=best_effort_timestamp_time','-of','json',str(v)]))['frames'];need(len(pts)==n)
 error=max(abs(float(f['best_effort_timestamp_time'])-i/30) for i,f in enumerate(pts));need(error<=1e-6)
 md5=run(['ffmpeg','-v','error','-i',str(v),'-map','0:v','-f','framemd5','-']).decode()
 hashes=[l.rsplit(',',1)[-1].strip() for l in md5.splitlines() if l and not l.startswith('#')];need(len(hashes)==len(set(hashes))==n)
 filt='scale=180:320,format=yuv420p,split=3[f][a][b];[f]freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10:pic_th=0.98[full];[a]crop=72:208:20:42,freezedetect=n=-50dB:d=0.5[roi_a];[b]crop=60:208:108:42,freezedetect=n=-50dB:d=0.5[roi_b]'
 gate=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(v),'-filter_complex',filt,'-map','[full]','-map','[roi_a]','-map','[roi_b]','-f','null','-'],capture_output=True,text=True)
 (o/'gate.log').write_text(gate.stderr);need(gate.returncode==0 and not re.search(r'freeze_start|black_start',gate.stderr))
 raw=run(['ffmpeg','-v','error','-i',str(v),'-vf','scale=180:320,format=gray','-f','rawvideo','-']);size=180*320;need(len(raw)==n*size)
 roi=[]
 for x0,x1,y0,y1 in [(20,92,42,250),(108,168,42,250)]:
  ids=[y*180+x for y in range(y0,y1) for x in range(x0,x1)];changed=near=0
  for i in range(1,n):
   d=[abs(raw[(i-1)*size+j]-raw[i*size+j]) for j in ids]
   changed+=any(d);near+=sum(d)/len(d)<=.2 and sum(z>5 for z in d)/len(d)<=.005
  need(changed==n-1);roi.append({'changed':changed,'near':near,'pairs':n-1,'crop':[x0,y0,x1,y1]})
 need(f'{n}/{n} frames' in (o/'render.log').read_text())
 qa=dict(frames=n,fps=30,unique=n,source_unique=seeks['source_unique'],pts_maxerror=error,color='BT709 TV',width=720,height=1280,alerts=[],actor_roi=roi,bytes=v.stat().st_size,sha256=hashlib.sha256(v.read_bytes()).hexdigest(),audio='mudo')
 subprocess.run(['ffmpeg','-v','error','-i',str(v),'-vf','fps=2,scale=180:320,tile=4x3','-frames:v','1',str(o/'folha.jpg')],check=True)
 (o/'qa.json').write_text(json.dumps(qa,indent=2)+'\n')
 v.rename(o/'review.mp4')
 r.update(estado='pilot_rendered',qa_tecnico='PASS',qa_artistico='PENDENTE',render_executado=True,review_mp4_sha256=qa['sha256'],publicacao=False,audio='mudo',master=False)
 receipt.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':main()
