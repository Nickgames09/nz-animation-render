#!/usr/bin/env python3
import json,pathlib,hashlib,subprocess
p=pathlib.Path('out');v=p/'NZ-Um-Plano-Kinetic-Quote-Cloud.mp4'
s=json.loads((p/'ffprobe.json').read_text())['streams'];assert len(s)==1 and s[0]['codec_type']=='video';s=s[0]
assert (s['width'],s['height'],s['r_frame_rate'],s['avg_frame_rate'],s['nb_frames'],s['color_space'],s['color_transfer'],s['color_primaries'],s['pix_fmt'])==(720,1280,'60/1','60/1','576','bt709','bt709','bt709','yuv420p')
pts=[float(x['best_effort_timestamp_time']) for x in json.loads((p/'pts.json').read_text())['frames']]
assert len(pts)==576 and all(abs(t-i/60)<.0001 for i,t in enumerate(pts))
md=[l.split(',')[-1].strip() for l in (p/'decoded.md5').read_text().splitlines() if l and not l.startswith('#')];assert len(md)==len(set(md))==576
f=json.loads((p/'frames.json').read_text());assert f['nativeUnique']==f['nativeFrames']==len(list((p/'frames').glob('f*.png')))==576
assert abs(float(s['duration'])-9.6)<.001 and v.stat().st_size<=int(4.5*1024*1024)
log=(p/'quality.log').read_text();assert 'freeze_start' not in log and 'black_start' not in log
# Fixed glyph ROI; exclude title, progress bar, background changes by testing within each beat.
windows_to_test=[(j*96+i,j*96+i+30) for j in range(6) for i in (0,24,48,65)]
required=sorted({f for pair in windows_to_test for f in pair})
select='select='+'+'.join(f'eq(n\\,{f})' for f in required)+',scale=180:320,format=rgb24'
raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(v),'-an','-vf',select,'-fps_mode','passthrough','-f','rawvideo','-'])
stride=180*320*3;assert len(raw)==stride*len(required)
offsets={f:i*stride for i,f in enumerate(required)};x,y,w,h=0,56,180,164
mask_cache={}
def mask(f):
 if f in mask_cache:return mask_cache[f]
 a=bytearray(w*h);off=offsets[f]
 for j in range(h):
  for i in range(w):
   k=off+3*((j+y)*180+i+x);r,g,b=raw[k:k+3]
   a[j*w+i]=2 if r>180 and g>130 and b<100 else 1 if r>180 and g>140 and b>110 else 0
 mask_cache[f]=a
 return a
windows=[]
for f0,f1 in windows_to_test:
 a,b=mask(f0),mask(f1);ratio=sum(v!=u for v,u in zip(a,b))/len(a);ya=a.count(2);yb=b.count(2)
 windows.append({'start':f0,'end':f1,'ratio':ratio,'yellowBefore':ya,'yellowAfter':yb,'yellowDelta':yb-ya})
assert len(windows)==24 and all(z['ratio']>.004 and z['yellowDelta']>0 for z in windows)
(p/'roi.json').write_text(json.dumps({'roi':[x,y,w,h],'windows':windows,'minRatio':min(z['ratio'] for z in windows),'minYellowDelta':min(z['yellowDelta'] for z in windows)},indent=2))
(p/'receipt.json').write_text(json.dumps({'schema':'nz-kinetic-quote-cloud/1','source':'satyaxbt/reel-skills@abb8f8b0849714fe220bf7a8c49b4e00b6e96079','native_kit_blob':'46bb1c28b030a2e64519baba570974a88b7042e7','native_style_blob':'406cacb1033e9ae364793a8c4797ae9b1b8ae8f4','manual_t_to_k':True,'direct_RS_renderAt':False,'recovered_scene_sha256':'30adca59424a5a4f0301e20127755060365f10db57a08d531d6322ce9f34f204','directed_boundary_fix':'epsilon pose / integer beat index manual, source frame287/288 duplicate removed','native_frames':576,'decoded_unique':576,'encoded_fps':60,'duration':9.6,'bt709':True,'audio':False,'sha256':hashlib.sha256(v.read_bytes()).hexdigest(),'art_approved':False,'publication':False},indent=2))
