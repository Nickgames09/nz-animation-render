"""Actual free-runner only: exact native, converted and decoded SVG Graph evidence."""
import hashlib,json,math,re,statistics,subprocess
from pathlib import Path
import prepare as p
N=p.N;FPS=p.FPS
def run(*a):return subprocess.check_output(a)
def hexhash(v):return type(v)is str and re.fullmatch('[0-9a-f]{64}',v) is not None
def num(v):return type(v) in (int,float) and math.isfinite(v)
def framehashes(b):
 a=[s.rsplit(',',1)[-1].strip() for s in b.decode().splitlines() if s and not s.startswith('#')]
 p.need(len(a)==len(set(a))==N and all(re.fullmatch('[0-9a-f]{32}',x) for x in a),'actual converted/decoded unique');return a
def roi_metrics(raw):
 size=300*214;p.need(len(raw)==N*size)
 rows=[raw[i*size:(i+1)*size] for i in range(N)];hs=[p.sha(x) for x in rows]
 p.need(len(set(hs))==N,'actual data-region unique')
 def delta(i,j):return sum(abs(x-y) for x,y in zip(rows[i],rows[j]))/size
 adj=[delta(i,i-1) for i in range(1,N)];lag=[delta(i,i-30) for i in range(30,N)]
 p.need(min(adj)>0 and min(lag)>=.2,'actual chart data ROI motion')
 return dict(unique=N,pairs=N-1,lag_samples=N-30,minAdjacent=min(adj),minLag30=min(lag),medianLag30=statistics.median(lag),roi_sha256=p.sha(raw))
def geometry(rows):
 g=p.geometry(p.APPROVED['profile']);p.need(type(rows)is list and len(rows)==N)
 points=g['points'];expected=[*points[0]]
 for i,c in enumerate(g['controls']):expected.extend([*c[0],*c[1],*points[i+1]])
 prev=None;steps=[];minv=math.inf;maxgap=maxdash=0
 for i,s in enumerate(rows):
  p.need(s['f']==i and s['paused'] is True and all(num(s[k]) for k in ('t','duration','p','totalLength','dash','v')))
  p.need(abs(s['t']-i/FPS)<=1e-6 and s['duration']==5 and abs(s['p']-p.progress(i))<=1e-6 and 800<s['totalLength']<1600)
  actual=[float(x) for x in re.findall(r'-?\d+(?:\.\d+)?',s['path'])];p.need(len(actual)==len(expected) and all(abs(a-b)<1e-6 for a,b in zip(actual,expected)),'actual native cubic path')
  p.need(len(s['points'])==len(points) and all(len(q)==2 and all(num(x) and abs(x-y)<=1e-6 for x,y in zip(q,v)) for q,v in zip(s['points'],points)))
  x,y=s['point'];tx,ty=s['tip'];p.need(all(num(v) for v in (x,y,tx,ty)) and 119.99<=x<=940.01 and 769.99<=y<=1330.01)
  gap=math.hypot(x-tx,y-ty);dash=abs(s['dash']-s['totalLength']*(1-s['p']));p.need(gap<1e-8 and dash<1e-5);maxgap=max(maxgap,gap);maxdash=max(maxdash,dash)
  a,b,c,d=s['drop'];p.need(all(num(v) for v in (a,b,c,d)) and abs(a-x)<1e-8 and abs(c-x)<1e-8 and abs(b-min(1330,y+22))<1e-8 and d==1330)
  v=min(220,max(0,(1330-y)/560*220)) if i else 0;p.need(0<=s['v']<=220 and abs(s['v']-v)<1e-8)
  shown=float(s['shown'].replace(',',''));expected_shown=220 if i==N-1 else math.floor(v*10+.5)/10;p.need(abs(shown-expected_shown)<1e-9)
  x0,y0,x1,y1=s['numBounds'];p.need(70<=x0<x1<=1000 and 300<=y0<y1<700 and all(num(v) and 120<=v<=940 for v in s['axes']))
  if prev:
   step=math.hypot(x-prev['point'][0],y-prev['point'][1]);p.need(1<step<8 and x>prev['point'][0] and y<prev['point'][1] and s['v']>prev['v'] and s['p']>prev['p'] and s['path']==prev['path'] and s['totalLength']==prev['totalLength'])
   steps.append(step);minv=min(minv,s['v']-prev['v'])
  prev=s
 p.need(rows[0]['p']==0 and rows[-1]['p']==1 and float(rows[-1]['shown'])==220 and len(steps)==299)
 return dict(samples=N,minStep=min(steps),maxStep=max(steps),minValueStep=minv,maxTipGap=maxgap,maxDashError=maxdash)
def source_files(r):
 files=sorted((p.OUT/'frames').iterdir());p.need([f.name for f in files]==[f'f{i:04d}.png' for i in range(N)] and all(f.is_file() and not f.is_symlink() for f in files))
 hs=[p.sha(f.read_bytes()) for f in files];p.need(hs==r['source_frame_hashes'] and len(set(hs))==N);return hs
def verify_native():
 i=p.identity();r=json.loads((p.QOUT/'receipt.json').read_bytes());p.flags(r)
 p.need(r['identity']==i and r['source_hashes']==p.source_hashes() and r['state'] in ('source_only','native_checked_no_export'))
 for n,h in r['runtime_hashes'].items():p.need((p.WORK/n).is_file() and not (p.WORK/n).is_symlink() and p.sha((p.WORK/n).read_bytes())==h)
 b=(p.OUT/'native.json').read_bytes();n=json.loads(b)
 p.need(n['ready']==dict(version='3.12.5',width=1080,height=1920,fps=60,duration=5,native=True,fontStatus='loaded',fonts=[dict(family='Inter',weight='500',status='loaded'),dict(family='Inter Tight',weight='700',status='loaded')],paused=True))
 p.need(n['frames']==n['source_unique']==n['roi_unique']==N and n['fps']==60 and n['paused_native_gsap'] is True and n['manual'] is False)
 hs=source_files(n);rh=n['roi_frame_hashes'];p.need(type(rh)is list and len(rh)==len(set(rh))==N and all(hexhash(x) for x in rh))
 p.need(n['source_frame_list_sha256']==p.sha('\n'.join(hs).encode()) and n['roi_frame_list_sha256']==p.sha('\n'.join(rh).encode()) and n['clip']==dict(x=80,y=720,width=900,height=640))
 geom=geometry(n['states']);p.need(all(abs(geom[k]-n['geometry'][k])<=1e-7 for k in ('minStep','maxStep','minValueStep','maxTipGap','maxDashError')))
 seeks=n['seeks'];p.need([s['f'] for s in seeks]==[299,260,220,180,150,120,90,60,30,0])
 for s in seeks:
  f=s['f'];q=s['first'];p.need(q==s['reverse'] and set(q)=={'full','roi','state'} and q['full']==hs[f] and q['roi']==rh[f] and all(hexhash(x) for x in q.values()))
 r.update(state='native_checked_no_export',native_sha256=p.sha(b),native_unique=N,native_roi_unique=N,native_exact_reverse=10,source_frame_list_sha256=n['source_frame_list_sha256'],native_roi_list_sha256=n['roi_frame_list_sha256'],native_geometry=geom)
 p.receipt_write(r);return r,n
def gate(args,vf,name):
 q=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-xerror',*args,'-frames:v',str(N),'-vf',vf+',freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10:pic_th=0.98','-an','-f','null','-'],capture_output=True,text=True)
 (p.QOUT/(name+'.log')).write_text(q.stderr);p.need(q.returncode==0 and not re.search('freeze_start|black_start',q.stderr),'freeze/black '+name)
def files_evidence(d):
 out={}
 for filename,key in [('source-converted.md5','source_converted_sha256'),('decoded.md5','decoded_frame_md5_sha256'),('review.mp4','video_sha256'),('folha.jpg','sheet_sha256')]:
  f=d/filename;p.need(f.is_file() and not f.is_symlink() and f.stat().st_size>0);b=f.read_bytes()
  if filename.endswith('.md5'):framehashes(b)
  out[key]=p.sha(b)
 out['bytes']=(d/'review.mp4').stat().st_size;return out
def main():
 r,n=verify_native();p.flags(r)
 vf='scale=720:1280:out_color_matrix=bt709:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE'
 scaled='scale=180:320:flags=area';roi='crop=600:428:52:480,scale=300:214:flags=area';src=['-framerate','60','-i',str(p.OUT/'frames/f%04d.png')]
 for name,f in [('full',vf),('scaled',vf+','+scaled)]:gate(src,f,'source-'+name)
 md=run('ffmpeg','-v','error','-nostdin','-xerror',*src,'-frames:v',str(N),'-vf',vf,'-an','-fps_mode','passthrough','-f','framemd5','-');framehashes(md);(p.QOUT/'source-converted.md5').write_bytes(md)
 def metrics(args,f):
  raw=run('ffmpeg','-v','error','-nostdin','-xerror',*args,'-frames:v',str(N),'-vf',f+',format=gray','-an','-f','rawvideo','-');return roi_metrics(raw)
 sm=metrics(src,vf+','+roi);work=p.ROOT/'graph-encode-work';work.mkdir();candidate=None
 for crf in (18,20,22,24,26):
  source_files(n);f=work/f'candidate-{crf}.mp4'
  subprocess.run(['ffmpeg','-v','error','-nostdin','-xerror','-n',*src,'-frames:v',str(N),'-vf',vf,'-an','-c:v','libx264','-preset','veryfast','-crf',str(crf),'-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart+write_colr',str(f)],check=True)
  p.need(f.is_file() and not f.is_symlink() and f.stat().st_size>0)
  with (p.QOUT/'encode-size.log').open('a') as log:log.write(f'{crf} {f.stat().st_size}\n')
  if f.stat().st_size<=5000000:candidate=f;break
  f.unlink()
 p.need(candidate is not None,'mobile review size');source_files(n);args=['-i',str(candidate)]
 for name,f in [('full','null'),('scaled',scaled)]:gate(args,f,'decoded-'+name)
 md=run('ffmpeg','-v','error','-nostdin','-xerror',*args,'-map','0:v','-an','-f','framemd5','-');framehashes(md);(p.QOUT/'decoded.md5').write_bytes(md)
 dm=metrics(args,roi)
 info=json.loads(run('ffprobe','-v','error','-show_streams','-show_format','-show_frames','-of','json',str(candidate)));p.need(len(info['streams'])==1);s=info['streams'][0]
 p.need(s['codec_name']=='h264' and s['codec_type']=='video' and (s['width'],s['height'])==(720,1280) and s['r_frame_rate']==s['avg_frame_rate']=='60/1' and int(s['nb_frames'])==N and s['color_range']=='tv' and all(s.get(k)=='bt709' for k in ('color_space','color_transfer','color_primaries')))
 pts=[float(f['best_effort_timestamp_time']) for f in info['frames'] if f['media_type']=='video'];p.need(len(pts)==N and max(abs(t-j/FPS) for j,t in enumerate(pts))<=1e-6 and abs(float(info['format']['duration'])-5)<.002)
 subprocess.run(['ffmpeg','-v','error',*args,'-vf','fps=2,scale=216:384,tile=5x2','-frames:v','1',str(p.QOUT/'folha.jpg')],check=True)
 f=p.QOUT/'review.mp4';p.need(not f.exists());candidate.rename(f)
 r.update(state='isolated_proof_review_ready',qa_tecnico='PASS_ISOLATED_PROOF_ONLY',qa_artistico='PENDENTE',render_executado=True,source_converted_unique=N,decoded_unique=N,width=720,height=1280,color='BT709 TV',strict_gates=['source-full','source-scaled','decoded-full','decoded-scaled'],motion_source=sm,motion_decoded=dm,pts_exact=True,**files_evidence(p.QOUT))
 p.receipt_write(r);q=json.loads((p.QOUT/'receipt.json').read_bytes());p.flags(q);p.need(q==r and all(q[k]==v for k,v in files_evidence(p.QOUT).items()))
if __name__=='__main__':main()
