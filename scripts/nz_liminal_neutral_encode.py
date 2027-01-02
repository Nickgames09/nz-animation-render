"""Strict future runner-only media gate. Source proof alone is not authorization."""
import hashlib,json,os,re,subprocess,statistics
from pathlib import Path
import nz_liminal_neutral as n
def execv(*a):return subprocess.check_output(a)
def framehashes(b):
 x=[s.rsplit(',',1)[-1].strip() for s in b.decode().splitlines() if s and not s.startswith('#')]
 n.need(len(x)==len(set(x))==540 and all(re.fullmatch('[0-9a-f]{32}',h) for h in x),'decoded duplicate')
 return x
def gate(args,filter,name):
 cmd=['ffmpeg','-hide_banner','-nostdin','-xerror',*args,'-frames:v','540','-vf',filter+',freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10:pic_th=0.98','-an','-f','null','-']
 q=subprocess.run(cmd,capture_output=True,text=True);(n.OUT/(name+'.log')).write_text(q.stderr);n.need(q.returncode==0 and not re.search('freeze_start|black_start',q.stderr),'strict freeze/black '+name)
def main():
 identity=n.runner_identity();n.finish()
 from nz_geo_unified import require_render
 require_render(json.loads((n.ROOT/'gateway-out/receipt.json').read_bytes()))
 r=json.loads((n.OUT/'receipt.json').read_bytes());n.need(r['identity']==identity and r['state']=='native_checked_no_export' and r['publicacao'] is False and r['can_export'] is False)
 n.need(n.native_evidence(r['native'])==r['source_frame_list_sha256'])
 src=['-framerate','60','-i',str(n.NATIVE/'frames/f%04d.jpg')]
 vf='scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE'
 for k,f in [('full',vf),('scaled',vf+',scale=180:320:flags=area'),('roi',vf+',crop=560:720:80:250,scale=140:180:flags=area')]:gate(src,f,'source-'+k)
 md=execv('ffmpeg','-v','error','-nostdin','-xerror',*src,'-frames:v','540','-vf',vf,'-an','-fps_mode','passthrough','-f','framemd5','-');framehashes(md);(n.OUT/'source-decoded.md5').write_bytes(md)
 # Source and candidate encoding are derived exactly once from the same captured frames.
 work=n.ROOT/'liminal-encode-work';work.mkdir();candidate=None
 for crf in (18,20,22,24,26):
  v=work/f'candidate-{crf}.mp4'
  subprocess.run(['ffmpeg','-v','error','-nostdin','-xerror','-n',*src,'-frames:v','540','-vf',vf,'-an','-c:v','libx264','-preset','veryfast','-crf',str(crf),'-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart+write_colr',str(v)],check=True)
  n.need(v.is_file() and not v.is_symlink() and v.stat().st_size>0)
  if v.stat().st_size<=5000000:candidate=v;break
 n.need(candidate is not None,'mobile size limit')
 a=['-i',str(candidate)]
 for k,f in [('full','null'),('scaled','scale=180:320:flags=area'),('roi','crop=560:720:80:250,scale=140:180:flags=area')]:gate(a,f,'decoded-'+k)
 md=execv('ffmpeg','-v','error','-nostdin','-xerror',*a,'-map','0:v','-an','-f','framemd5','-');framehashes(md);(n.OUT/'review-decoded.md5').write_bytes(md)
 p=json.loads(execv('ffprobe','-v','error','-show_streams','-show_format','-show_frames','-of','json',str(candidate)));n.need(len(p['streams'])==1)
 s=p['streams'][0];n.need(s['codec_name']=='h264' and s['codec_type']=='video' and (s['width'],s['height'])==(720,1280) and s['r_frame_rate']==s['avg_frame_rate']=='60/1' and int(s['nb_frames'])==540 and s['color_range']=='tv' and all(s.get(k)=='bt709' for k in ('color_space','color_transfer','color_primaries')))
 pts=[float(f['best_effort_timestamp_time']) for f in p['frames'] if f['media_type']=='video'];n.need(len(pts)==540 and max(abs(t-i/60) for i,t in enumerate(pts))<=1e-6 and abs(float(p['format']['duration'])-9)<.002)
 motion={}
 for name,f,size in [('full','scale=180:320:flags=area',180*320),('roi','crop=560:720:80:250,scale=140:180:flags=area',140*180)]:
  raw=execv('ffmpeg','-v','error',*a,'-vf',f+',format=gray','-an','-f','rawvideo','-');n.need(len(raw)==size*540)
  d=[sum(abs(x-y) for x,y in zip(raw[(i-1)*size:i*size],raw[i*size:(i+1)*size]))/size for i in range(1,540)]
  n.need(all(x>0 for x in d),'projected motion '+name);motion[name]={'pairs':len(d),'minimum':min(d),'median':statistics.median(d)}
 # One visual sheet for review, never technical artistic approval.
 subprocess.run(['ffmpeg','-v','error',*a,'-vf','fps=2,scale=180:320,tile=6x3','-frames:v','1',str(n.OUT/'folha.jpg')],check=True)
 final=n.OUT/'review.mp4';n.need(not final.exists());candidate.rename(final)
 r.update(state='isolated_proof_review_ready',qa_tecnico='PASS_ISOLATED_PROOF_ONLY',render_executado=True,qa_artistico='PENDENTE',can_export=False,publicacao=False,decoded_unique=540,strict_gates=['source-full','source-scaled','source-roi','decoded-full','decoded-scaled','decoded-roi'],motion=motion,color='BT709 TV',video_sha256=n.sha(final.read_bytes()),bytes=final.stat().st_size)
 # Do not include 540 frame hashes redundantly in review receipt.
 (n.OUT/'receipt.json').write_bytes(n.canonical(r))
if __name__=='__main__':main()
