"""Actual runner-only native frame conversion, strict export and proof-only binding."""
import json,re,subprocess
from pathlib import Path
import nz_dan_koe_neutral as n
N=n.N;FPS=n.FPS
def run(*a):return subprocess.check_output(a)
def framehashes(b):
 hs=[s.rsplit(',',1)[-1].strip() for s in b.decode().splitlines() if s and not s.startswith('#')]
 n.need(len(hs)==len(set(hs))==N and all(re.fullmatch('[0-9a-f]{32}',s) for s in hs),'actual converted/decoded unique');return hs
def gate(args,vf,name,freeze=.5,black=.15):
 q=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-xerror',*args,'-frames:v',str(N),'-vf',vf+f',freezedetect=n=-50dB:d={freeze},blackdetect=d={black}:pix_th=0.10:pic_th=0.98','-an','-f','null','-'],capture_output=True,text=True)
 (n.QOUT/(name+'.log')).write_text(q.stderr);n.need(q.returncode==0 and not re.search('freeze_start|black_start',q.stderr),'freeze/black '+name)
def files_evidence(d):
 out={}
 for filename,key in [('source-full-converted.md5','source_full_converted_sha256'),('source-converted.md5','source_converted_sha256'),('decoded.md5','decoded_frame_md5_sha256'),('review.mp4','video_sha256'),('folha.jpg','sheet_sha256')]:
  f=d/filename;n.need(f.is_file() and not f.is_symlink() and f.stat().st_size>0)
  b=f.read_bytes()
  if filename.endswith('.md5'):framehashes(b)
  out[key]=n.sha(b)
 out['bytes']=(d/'review.mp4').stat().st_size
 return out
def validate_final(d,r):
 q=json.loads((d/'receipt.json').read_bytes());n.flags(q);n.need(q==r and q['state']=='isolated_proof_review_ready' and q['render_executado'] is True)
 n.need(all(q.get(k)==v for k,v in files_evidence(d).items()),'source/decoded/video/sheet binding')
def main():
 i=n.identity();n.finish();r=json.loads((n.QOUT/'receipt.json').read_bytes());n.flags(r)
 n.need(r['identity']==i and r['state']=='native_checked_no_export' and r['native_sha256']==n.sha((n.OUT/'native.json').read_bytes()))
 def conversion(w,h):return f'scale={w}:{h}:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE'
 full=conversion(1080,1920);vf=conversion(720,1280);roi='crop=668:800:26:240,scale=250:300:flags=area';native_roi='crop=1000:1200:40:360,scale=250:300:flags=area';scaled='scale=180:320:flags=area'
 src=['-framerate','60','-i',str(n.OUT/'frames/f%04d.jpg')]
 # Both true native 1080 and exact review 720 conversions must be unique before CRF.
 for name,f in [('full',full),('scaled',full+','+scaled),('roi',full+','+native_roi)]:gate(src,f,'native-source-'+name)
 md=run('ffmpeg','-v','error','-nostdin','-xerror',*src,'-frames:v',str(N),'-vf',full,'-an','-fps_mode','passthrough','-f','framemd5','-');framehashes(md);(n.QOUT/'source-full-converted.md5').write_bytes(md)
 # Exact review conversion before CRF, unchanged historical gate AND stronger full/scaled/ROI source.
 for name,f in [('full',vf),('scaled',vf+','+scaled),('roi',vf+','+roi)]:gate(src,f,'source-'+name)
 gate(src,vf,'source-historical',freeze=.8,black=.25)
 md=run('ffmpeg','-v','error','-nostdin','-xerror',*src,'-frames:v',str(N),'-vf',vf,'-an','-fps_mode','passthrough','-f','framemd5','-');framehashes(md);(n.QOUT/'source-converted.md5').write_bytes(md)
 def metrics(args,f):
  raw=run('ffmpeg','-v','error','-nostdin','-xerror',*args,'-frames:v',str(N),'-vf',f+',format=gray','-an','-f','rawvideo','-')
  q=n.roi_metrics(raw);q['roi_sha256']=n.sha(raw);return q
 nm=metrics(src,full+','+native_roi);sm=metrics(src,vf+','+roi)
 work=n.ROOT/'dan-koe-encode-work';work.mkdir();candidate=None
 for crf in (18,20,22,24,26):
  f=work/f'candidate-{crf}.mp4'
  subprocess.run(['ffmpeg','-v','error','-nostdin','-xerror','-n',*src,'-frames:v',str(N),'-vf',vf,'-an','-c:v','libx264','-preset','veryfast','-crf',str(crf),'-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart+write_colr',str(f)],check=True)
  n.need(f.is_file() and f.stat().st_size>0)
  with (n.QOUT/'encode-size.log').open('a') as log:log.write(f'{crf} {f.stat().st_size}\n')
  if f.stat().st_size<=5000000:candidate=f;break
 n.need(candidate is not None,'mobile review size')
 args=['-i',str(candidate)]
 gate(args,'null','decoded-historical',freeze=.8,black=.25)
 for name,f in [('full','null'),('scaled',scaled),('roi',roi)]:gate(args,f,'decoded-'+name)
 md=run('ffmpeg','-v','error','-nostdin','-xerror',*args,'-map','0:v','-an','-f','framemd5','-');framehashes(md);(n.QOUT/'decoded.md5').write_bytes(md)
 dm=metrics(args,roi)
 p=json.loads(run('ffprobe','-v','error','-show_streams','-show_format','-show_frames','-of','json',str(candidate)));n.need(len(p['streams'])==1);s=p['streams'][0]
 n.need(s['codec_name']=='h264' and s['codec_type']=='video' and (s['width'],s['height'])==(720,1280) and s['r_frame_rate']==s['avg_frame_rate']=='60/1' and int(s['nb_frames'])==N and s['color_range']=='tv' and all(s.get(k)=='bt709' for k in ('color_space','color_transfer','color_primaries')))
 pts=[float(f['best_effort_timestamp_time']) for f in p['frames'] if f['media_type']=='video'];n.need(len(pts)==N and max(abs(t-j/FPS) for j,t in enumerate(pts))<=1e-6 and abs(float(p['format']['duration'])-5.5)<.002)
 subprocess.run(['ffmpeg','-v','error',*args,'-vf','fps=2,scale=180:320,tile=6x2','-frames:v','1',str(n.QOUT/'folha.jpg')],check=True)
 f=n.QOUT/'review.mp4';n.need(not f.exists());candidate.rename(f)
 r.update(state='isolated_proof_review_ready',qa_tecnico='PASS_ISOLATED_PROOF_ONLY',qa_artistico='PENDENTE',render_executado=True,publicacao=False,gateway_ready=False,can_export=False,proof_only=True,source_full_converted_unique=N,source_converted_unique=N,decoded_unique=N,width=720,height=1280,color='BT709 TV',strict_gates=['native-source-full','native-source-scaled','native-source-roi','source-full','source-scaled','source-roi','source-historical','decoded-full','decoded-scaled','decoded-roi','decoded-historical'],motion_native_source=nm,motion_source=sm,motion_decoded=dm,pts_exact=True,**files_evidence(n.QOUT))
 n.receipt_write(r);validate_final(n.QOUT,r)
if __name__=='__main__':main()
