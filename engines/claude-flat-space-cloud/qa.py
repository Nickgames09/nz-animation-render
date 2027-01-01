#!/usr/bin/env python3
import json,pathlib,hashlib,subprocess,math
p=pathlib.Path('out');v=p/'NZ-Orbita-Dupla-Flat-Space-Cloud.mp4'
s=json.loads((p/'ffprobe.json').read_text())['streams'];assert len(s)==1 and s[0]['codec_type']=='video';s=s[0]
assert (s['width'],s['height'],s['r_frame_rate'],s['avg_frame_rate'],s['nb_frames'],s['color_space'],s['color_transfer'],s['color_primaries'],s['pix_fmt'])==(720,1280,'60/1','60/1','540','bt709','bt709','bt709','yuv420p')
pts=[float(x['best_effort_timestamp_time']) for x in json.loads((p/'pts.json').read_text())['frames']]
assert len(pts)==540 and all(abs(t-i/60)<.0001 for i,t in enumerate(pts))
md=[l.split(',')[-1].strip() for l in (p/'decoded.md5').read_text().splitlines() if l and not l.startswith('#')];assert len(md)==len(set(md))==540
f=json.loads((p/'frames.json').read_text());assert f['nativeUnique']==f['nativeFrames']==len(list((p/'frames').glob('f*.jpg')))==540
assert abs(float(s['duration'])-9)<.001 and v.stat().st_size<=int(4.5*1024*1024)
log=(p/'quality.log').read_text();assert 'freeze_start' not in log and 'black_start' not in log
# Real decoded subject-specific fixed ROI; color masks ignore violet twinkling background.
required=sorted({f for a in range(0,539,30) for f in (a,min(a+45,539)) if min(a+45,539)-a>=30})
select='select='+'+'.join(f'eq(n\\,{f})' for f in required)
raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(v),'-an','-vf',select,'-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'])
stride=720*1280*3;assert len(raw)==stride*len(required)
offsets={f:i*stride for i,f in enumerate(required)}
x,y,w,h=65,270,590,610
# 17 windows, cache only sampled compact masks. RGB mask as in native preflight.
cache={};maxerr=[0.,0.];minarea=[float('inf'),float('inf')]
def mask(f):
 if f in cache:return cache[f]
 m=[bytearray(w*h),bytearray(w*h)];sums=[[0,0,0],[0,0,0]];offset=offsets[f]
 for j in range(h):
  for i in range(w):
   k=offset+3*((j+y)*720+i+x);r,g,b=raw[k:k+3]
   idx=0 if g>r+8 and b>r+12 and g>90 and b>100 and r<210 else 1 if r>g+18 and g>b+10 and r>130 and g>80 else -1
   if idx>=0:
    m[idx][j*w+i]=1;sums[idx][0]+=i+x;sums[idx][1]+=j+y;sums[idx][2]+=1
 a=-math.pi/2+4*math.pi/9*f/60;qx=540+270*math.cos(a);qy=855+210*math.sin(a)
 targets=[(1080-qx,1710-qy),(qx,qy)]
 for idx,(sx,sy,n) in enumerate(sums):
  assert n>1000,(f,idx,n)
  minarea[idx]=min(minarea[idx],n);maxerr[idx]=max(maxerr[idx],math.hypot(sx/n-targets[idx][0]*2/3,sy/n-targets[idx][1]*2/3))
 cache[f]=m;return m
windows=[]
for f0 in range(0,539,30):
 f1=min(f0+45,539)
 if f1-f0<30:break
 a,b=mask(f0),mask(f1);ratios=[sum(x!=y for x,y in zip(a[i],b[i]))/(w*h) for i in range(2)]
 windows.append({'start':f0,'end':f1,'ratios':ratios})
assert len(windows)==17 and all(all(v>.004 for v in z['ratios']) for z in windows) and max(maxerr)<90
(p/'roi.json').write_text(json.dumps({'roi':[x,y,w,h],'windows':windows,'minMaskChangedRatios':[min(z['ratios'][i] for z in windows) for i in range(2)],'maxCentroidError':maxerr,'minArea':minarea},indent=2))
(p/'receipt.json').write_text(json.dumps({'schema':'nz-flat-space-cloud/1','source':'artemnovitckii/claude-animation-skills@e225238a715e5533c0c8f1579eb159a2b849760a','native_template_blob':'44e16d6c9c4991175d8351c6706b434eaabd400d','helper':'planet() and defs, SVG serialized to Canvas; no GSAP timeline claim','recovered_scene_sha256':'2c9a025a2fb8a5e04a83231c332b0609ee3ac7feac94db503efb10f886efcbf4','native_frames':540,'decoded_unique':540,'encoded_fps':60,'duration':9,'bt709':True,'audio':False,'sha256':hashlib.sha256(v.read_bytes()).hexdigest(),'art_approved':False,'publication':False},indent=2))
