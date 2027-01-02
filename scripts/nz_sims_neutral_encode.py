"""Runner-only original 30fps silent encode and strict native/decoded gates."""
import json,subprocess,re,statistics
from pathlib import Path
import nz_sims_neutral as n
N=270;FPS=30
def run(*a):return subprocess.check_output(a)
def framehashes(b):
 hs=[s.rsplit(',',1)[-1].strip() for s in b.decode().splitlines() if s and not s.startswith('#')]
 n.need(len(hs)==len(set(hs))==N and all(re.fullmatch('[0-9a-f]{32}',s) for s in hs),'decoded unique')
 return hs
def gate(args,vf,name,freeze=.5,black=.15):
 q=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-xerror',*args,'-frames:v',str(N),'-vf',vf+f',freezedetect=n=-50dB:d={freeze},blackdetect=d={black}:pix_th=0.10:pic_th=0.98','-an','-f','null','-'],capture_output=True,text=True)
 (n.QOUT/(name+'.log')).write_text(q.stderr);n.need(q.returncode==0 and not re.search('freeze_start|black_start',q.stderr),'freeze/black '+name)
def metrics(raw,frames=N,size=148*192):
 n.need(len(raw)==frames*size and frames>=16,'ROI frame bytes')
 def delta(i,j):return sum(abs(x-y) for x,y in zip(raw[i*size:(i+1)*size],raw[j*size:(j+1)*size]))/size
 adjacent=[delta(i,i-1) for i in range(1,frames)];lag=[delta(i,i-15) for i in range(15,frames)]
 n.need(all(x>0 for x in adjacent) and min(lag)>.15,'physically moving actual decoded ROI')
 return {'pairs':len(adjacent),'moving_pairs':len(adjacent),'min_adjacent':min(adjacent),'median_adjacent':statistics.median(adjacent),'lag15_pairs':len(lag),'min_lag15':min(lag),'median_lag15':statistics.median(lag)}
def converted_review_evidence(d):
 raw=(d/'review-source.md5').read_bytes();framehashes(raw)
 return {'review_source_decoded_unique':N,'review_source_sha256':n.sha(raw)}
def validate_final_receipt(d,r):
 loaded=json.loads((d/'receipt.json').read_bytes());n.proof_flags(loaded)
 n.need(loaded==r and loaded['state']=='isolated_proof_review_ready' and loaded['render_executado'] is True,'final receipt readback')
 n.need(all(loaded.get(k)==v for k,v in converted_review_evidence(d).items()),'review source binding')
 for name,key in [('review.mp4','video_sha256'),('folha.jpg','sheet_sha256')]:
  f=d/name;n.need(f.is_file() and not f.is_symlink() and f.stat().st_size>0 and n.sha(f.read_bytes())==loaded[key],name+' readback')
 n.need((d/'review.mp4').stat().st_size==loaded['bytes'],'video byte size')
def main():
 identity=n.runner_identity();n.finish()
 r=json.loads((n.QOUT/'receipt.json').read_bytes());n.need(r['identity']==identity and r['state']=='native_checked_no_export' and r['publicacao'] is False and r['can_export'] is False);n.proof_flags(r)
 native=json.loads((n.OUT/'native.json').read_bytes());n.need(n.sha((n.OUT/'native.json').read_bytes())==r['native_sha256'] and n.native_evidence(native)==r['source_frame_list_sha256'],'actual native receipt')
 src=['-framerate','30','-i',str(n.OUT/'frames/f%04d.jpg')]
 def vf(w,h):return f'scale={w}:{h}:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE'
 full=vf(1080,1920);review=vf(720,1280);sroi='crop=888:1152:96:384,scale=148:192:flags=area';rroi='crop=592:768:64:256,scale=148:192:flags=area'
 for k,f in [('full',full),('scaled',full+',scale=180:320:flags=area'),('roi',full+','+sroi)]:gate(src,f,'source-'+k)
 md=run('ffmpeg','-v','error','-nostdin','-xerror',*src,'-frames:v',str(N),'-vf',full,'-an','-fps_mode','passthrough','-f','framemd5','-');framehashes(md);(n.QOUT/'source-decoded.md5').write_bytes(md)
 raw=run('ffmpeg','-v','error','-nostdin','-xerror',*src,'-frames:v',str(N),'-vf',full+','+sroi+',format=gray','-an','-f','rawvideo','-');sm=metrics(raw)
 # Measure the exact 720 conversion used by every CRF candidate BEFORE encoding.
 for k,f in [('full',review),('scaled',review+',scale=180:320:flags=area'),('roi',review+','+rroi)]:gate(src,f,'review-source-'+k)
 md=run('ffmpeg','-v','error','-nostdin','-xerror',*src,'-frames:v',str(N),'-vf',review,'-an','-fps_mode','passthrough','-f','framemd5','-');framehashes(md);(n.QOUT/'review-source.md5').write_bytes(md)
 review_evidence=converted_review_evidence(n.QOUT)
 rm=metrics(run('ffmpeg','-v','error','-nostdin','-xerror',*src,'-frames:v',str(N),'-vf',review+','+rroi+',format=gray','-an','-f','rawvideo','-'))
 work=n.ROOT/'sims-encode-work';work.mkdir();candidate=None
 for crf in (18,20,22,24,26):
  v=work/f'candidate-{crf}.mp4'
  subprocess.run(['ffmpeg','-v','error','-nostdin','-xerror','-n',*src,'-frames:v',str(N),'-vf',review,'-an','-c:v','libx264','-preset','veryfast','-crf',str(crf),'-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart+write_colr',str(v)],check=True)
  n.need(v.is_file() and not v.is_symlink() and v.stat().st_size>0)
  with (n.QOUT/'encode-size.log').open('a') as f:f.write(f'{crf} {v.stat().st_size}\n')
  if v.stat().st_size<=5000000:candidate=v;break
 n.need(candidate is not None,'mobile review limit')
 args=['-i',str(candidate)]
 # Preserve historical .8/.25 gate exactly; also mandatory stronger .5/.15 full/scaled and ROI.
 gate(args,'null','historical-review',freeze=.8,black=.25)
 for k,f in [('full','null'),('scaled','scale=180:320:flags=area'),('roi',rroi)]:gate(args,f,'decoded-'+k)
 md=run('ffmpeg','-v','error','-nostdin','-xerror',*args,'-map','0:v','-an','-f','framemd5','-');framehashes(md);(n.QOUT/'review-decoded.md5').write_bytes(md)
 dm=metrics(run('ffmpeg','-v','error','-nostdin','-xerror',*args,'-vf',rroi+',format=gray','-an','-f','rawvideo','-'))
 p=json.loads(run('ffprobe','-v','error','-show_streams','-show_format','-show_frames','-of','json',str(candidate)));n.need(len(p['streams'])==1);s=p['streams'][0]
 n.need(s['codec_name']=='h264' and s['codec_type']=='video' and (s['width'],s['height'])==(720,1280) and s['r_frame_rate']==s['avg_frame_rate']=='30/1' and int(s['nb_frames'])==N and s['color_range']=='tv' and all(s.get(k)=='bt709' for k in ('color_space','color_transfer','color_primaries')))
 pts=[float(f['best_effort_timestamp_time']) for f in p['frames'] if f['media_type']=='video'];n.need(len(pts)==N and max(abs(t-i/FPS) for i,t in enumerate(pts))<=1e-6 and abs(float(p['format']['duration'])-9)<.002)
 subprocess.run(['ffmpeg','-v','error',*args,'-vf','fps=1,scale=216:384,tile=3x3','-frames:v','1',str(n.QOUT/'folha.jpg')],check=True)
 final=n.QOUT/'review.mp4';n.need(not final.exists());candidate.rename(final)
 r.update(state='isolated_proof_review_ready',qa_tecnico='PASS_ISOLATED_PROOF_ONLY',qa_artistico='PENDENTE',render_executado=True,publicacao=False,proof_only=True,gateway_ready=False,can_export=False,decoded_unique=N,source_decoded_unique=N,width=720,height=1280,color='BT709 TV',strict_gates=['source-full','source-scaled','source-roi','review-source-full','review-source-scaled','review-source-roi','historical-review','decoded-full','decoded-scaled','decoded-roi'],motion_source=sm,motion_review_source=rm,motion_decoded=dm,video_sha256=n.sha(final.read_bytes()),bytes=final.stat().st_size,sheet_sha256=n.sha((n.QOUT/'folha.jpg').read_bytes()))
 r.update(review_evidence);(n.QOUT/'receipt.json').write_bytes(n.canonical(r));validate_final_receipt(n.QOUT,r)
if __name__=='__main__':main()
