"""Additional fixed route ROI, excluding title and footer. No replacement for original full-frame gate."""
import json,sys,subprocess,math
from pathlib import Path
video,motion,output=sys.argv[1:4]
m=json.loads(Path(motion).read_text())
assert len(m)==480
b=[x['projectedEnvelope']['token'] for x in m]
x0=max(0,int(math.floor((min(x['minX'] for x in b)*.5+.5)*720))-12)
x1=min(720,int(math.ceil((max(x['maxX'] for x in b)*.5+.5)*720))+12)
y0=max(0,int(math.floor((.5-max(x['maxY'] for x in b)*.5)*1280))-12)
y1=min(1280,int(math.ceil((.5-min(x['minY'] for x in b)*.5)*1280))+12)
x0-=x0%2;y0-=y0%2;x1-=x1%2;y1-=y1%2
w=x1-x0;h=y1-y0;assert w>80 and h>50
N=(w//2)*(h//2)
r=subprocess.run(['ffmpeg','-v','error','-i',video,'-vf',f'crop={w}:{h}:{x0}:{y0},scale={w//2}:{h//2}:flags=area,format=gray','-f','rawvideo','-'],stdout=subprocess.PIPE,check=True).stdout
assert len(r)==480*N
f=[r[i:i+N] for i in range(0,len(r),N)]
starts=sorted(set(list(range(0,480-48,12))+[480-49]));windows=[]
for i in starts:
 end=i+48
 # 12 gray-level hard threshold after area downsampling rejects small film grain and exposure noise.
 v=max(sum(abs(a-b)>12 for a,b in zip(f[i],f[j]))/N for j in range(i+1,end+1))
 windows.append({'start':i/60,'end':end/60,'changed_ratio':v})
q={'actual_pixels':True,'fixed_roi_input_px':[x0,y0,w,h],'threshold_gray_delta':12,'minimum_changed_ratio':.004,'windows':windows,'min_observed':min(w['changed_ratio'] for w in windows),'artistic_QA':'pending'}
q['pass']=q['min_observed']>=q['minimum_changed_ratio'];Path(output).write_text(json.dumps(q,indent=2));print({k:v for k,v in q.items() if k!='windows'});raise SystemExit(0 if q['pass'] else 1)
