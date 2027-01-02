import json,hashlib,re,sys,subprocess
from pathlib import Path
root=Path(sys.argv[1]);frames=root/'frames';p=root/'rear-gait-60fps.mp4';N=240
def call(a):return subprocess.check_output(a,text=True,stderr=subprocess.PIPE)
def hashf(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def md5(args):
 s=call(['ffmpeg','-v','error',*args,'-an','-f','framemd5','-'])
 return [l.split(',')[-1].strip() for l in s.splitlines() if l and not l.startswith('#')]
r=json.loads((root/'receipt.json').read_text());imgs=sorted(frames.glob('*.png'));assert len(imgs)==N and len(set(r['native_frame_hashes']))==N
assert [hashf(p) for p in imgs]==r['native_frame_hashes']
src=md5(['-framerate','60','-i',str(frames/'%04d.png')]);assert len(src)==len(set(src))==N
subprocess.run(['ffmpeg','-v','error','-nostdin','-n','-framerate','60','-i',str(frames/'%04d.png'),'-vf','scale=720:1280:in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv444p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p','-an','-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-fps_mode','passthrough','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',str(p)],check=True)
d=json.loads(call(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(p)]));assert len(d['streams'])==1;s=d['streams'][0];assert s['width']==720 and s['height']==1280 and s['r_frame_rate']==s['avg_frame_rate']=='60/1';assert [s.get(k) for k in ['color_space','color_primaries','color_transfer','color_range']]==['bt709','bt709','bt709','tv']
assert abs(float(d['format']['duration'])-4)<1e-5
pts=[float(x['best_effort_timestamp_time']) for x in json.loads(call(['ffprobe','-v','error','-select_streams','v:0','-show_entries','frame=best_effort_timestamp_time','-show_frames','-of','json',str(p)]))['frames']];assert len(pts)==N and max(abs((b-a)-1/60) for a,b in zip(pts,pts[1:]))<1e-6
dec=md5(['-i',str(p)]);roi=md5(['-i',str(p),'-vf','crop=560:900:80:240']);assert len(dec)==len(set(dec))==N and len(roi)==len(set(roi))==N
quality={}
for name,prefix in [('global',''),('subject_roi','crop=560:900:80:240,')]:
 q=subprocess.run(['ffmpeg','-hide_banner','-i',str(p),'-vf',prefix+'freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10:pic_th=0.98','-an','-f','null','-'],stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,text=True)
 (root/(name+'-quality.log')).write_text(q.stderr);assert q.returncode==0
 quality[name]={'freeze':len(re.findall(r'freeze_start:',q.stderr)),'black':len(re.findall(r'black_start:',q.stderr))}
 assert not any(quality[name].values()),(name,quality[name])
result={'status':'TECHNICAL_PASS_REVIEW_ONLY','native_rgba_unique':len(set(src)),'decoded_unique':len(set(dec)),'roi_unique':len(set(roi)),'duration':4,'fps_native':60,'width':720,'height':1280,'quality':quality,'sha256':hashf(p),'audio':False,'publication':False,'activation':False,'art_approved':False,'nominal_only':'two posterior sideways step-gather paths, 30cm in 2s, scale 1'}
(root/'video-qa.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result))
