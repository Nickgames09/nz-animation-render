#!/usr/bin/env python3
import json,pathlib,hashlib,subprocess
p=pathlib.Path('out');v=p/'NZ-Tres-Blocos-Stick-Figure-Cloud.mp4'
s=json.loads((p/'ffprobe.json').read_text())['streams'];assert len(s)==1 and s[0]['codec_type']=='video';s=s[0]
assert (s['width'],s['height'],s['r_frame_rate'],s['avg_frame_rate'],s['nb_frames'],s['color_space'],s['color_transfer'],s['color_primaries'],s['pix_fmt'])==(720,1280,'60/1','60/1','540','bt709','bt709','bt709','yuv420p')
pts=[float(x['best_effort_timestamp_time']) for x in json.loads((p/'pts.json').read_text())['frames']]
assert len(pts)==540 and all(abs(t-i/60)<.0001 for i,t in enumerate(pts))
md=[l.split(',')[-1].strip() for l in (p/'decoded.md5').read_text().splitlines() if l and not l.startswith('#')];assert len(md)==len(set(md))==540
f=json.loads((p/'frames.json').read_text());assert f['nativeUnique']==f['nativeFrames']==len(list((p/'frames').glob('f*.jpg')))==540
assert abs(float(s['duration'])-9)<.001
assert v.stat().st_size<=int(4.5*1024*1024)
log=(p/'quality.log').read_text();assert 'freeze_start' not in log and 'black_start' not in log
# Real decoded fixed action ROI; no synthetic grain. Native downsample 180x320.
raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(v),'-an','-vf','scale=180:320,format=rgb24','-f','rawvideo','-'])
stride=180*320*3;assert len(raw)==stride*540
x,y,w,h=55,142,84,85
indices=[3*(j*180+i) for j in range(y,y+h) for i in range(x,x+w)]
windows=[]
for f0 in range(0,539,30):
 f1=min(f0+45,539)
 if f1-f0<30: break
 a=f0*stride;b=f1*stride
 ds=[sum(abs(raw[a+k+c]-raw[b+k+c]) for c in range(3))/3 for k in indices]
 windows.append({'start':f0,'end':f1,'ratio':sum(d>12 for d in ds)/len(ds),'mae':sum(ds)/len(ds)})
assert len(windows)==17 and all(z['ratio']>.004 for z in windows)
(p/'roi.json').write_text(json.dumps({'roi':[x,y,w,h],'windows':windows,'minRatio':min(z['ratio'] for z in windows),'minMAE':min(z['mae'] for z in windows)},indent=2))
(p/'receipt.json').write_text(json.dumps({'schema':'nz-stick-figure-cloud/1','source':'artemnovitckii/claude-animation-skills@e225238a715e5533c0c8f1579eb159a2b849760a','source_lib':'8685e53585e3330939aa6d22592b6423cf043b5b','source_chars':'5b82ae1f77f2fb88f5980c88b5de7e3b406297b8','source_main':'75f304dc004454e4525feffdb1d00e1d9294e8ae','story_original_reconstructed_V2':True,'native_frames':540,'decoded_unique':540,'encoded_fps':60,'duration':9,'bt709':True,'audio':False,'sha256':hashlib.sha256(v.read_bytes()).hexdigest(),'art_approved':False,'publication':False},indent=2))
