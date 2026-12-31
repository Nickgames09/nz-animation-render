"""Measure visible distinct colored spheres from actual RGB pixels, using planned subject neighborhoods to isolate them."""
import sys,subprocess,math,json
from pathlib import Path
video,planfile,output=sys.argv[1:4];plan=json.loads(Path(planfile).read_text());W,H=360,640;N=W*H
proc=subprocess.Popen(['ffmpeg','-v','error','-i',video,'-vf','scale=360:640:flags=area,format=rgb24','-f','rawvideo','-'],stdout=subprocess.PIPE)
masks=[];occup=[[],[]];centroid_err=[[],[]]
for f,pair in enumerate(plan):
 im=proc.stdout.read(N*3)
 if len(im)!=N*3:raise ValueError('missing decoded frame '+str(f))
 frames=[]
 for j,s in enumerate(pair):
  cx,cy,r=s['x']/2,s['y']/2,s['r']/2;rad=r+4
  q=set();sx=sy=0
  for y in range(max(0,math.floor(cy-rad)),min(H,math.ceil(cy+rad)+1)):
   for x in range(max(0,math.floor(cx-rad)),min(W,math.ceil(cx+rad)+1)):
    if (x-cx)**2+(y-cy)**2>rad**2:continue
    k=y*W+x;R,G,B=im[3*k:3*k+3]
    ok=(B-R>12 and G-R>8) if j==0 else (R-G>12 and R-B>18)
    if ok:q.add(k);sx+=x;sy+=y
  fraction=len(q)/(math.pi*r*r)
  err=math.hypot(sx/max(1,len(q))-cx,sy/max(1,len(q))-cy)/max(r,1)
  occup[j].append(fraction);centroid_err[j].append(err);frames.append(q)
 masks.append(frames)
if proc.stdout.read(1):raise ValueError('extra decoded bytes')
if proc.wait()!=0:raise ValueError('ffmpeg failed')
assert len(masks)==540
def motion(a,b):
 vals=[len(masks[a][j]^masks[b][j])/N for j in range(2)]
 return vals+[sum(vals)]
starts=sorted(set(list(range(0,540-48,12))+[540-49,82,180,377,478]))
windows=[]
for i in starts:
 end=min(i+48,539);a=[motion(i,j)for j in range(i+1,end+1)]
 windows.append({'start':i/60,'end':end/60,'max_blue':max(x[0] for x in a),'max_orange':max(x[1] for x in a),'max_combined':max(x[2] for x in a)})
r={'actual_pixels':True,'scale':[W,H],'min_visible_disc_fraction':[min(a) for a in occup],'max_centroid_error_in_radii':[max(a) for a in centroid_err],
 'min_window_blue':min(a['max_blue'] for a in windows),'min_window_orange':min(a['max_orange'] for a in windows),'min_window_combined':min(a['max_combined'] for a in windows),'windows':windows,
 'artistic_QA':'pending','limits':'Independent visual mask check supplements, never replaces full-frame freeze/black gate'}
# Genuine visible colored object in all frames; at least one actual silhouette moves substantially each sampled .8s window.
r['pass']=min(r['min_visible_disc_fraction'])>.32 and max(r['max_centroid_error_in_radii'])<.42 and min(r['min_window_blue'],r['min_window_orange'])>.0009 and r['min_window_combined']>.0075
Path(output).write_text(json.dumps(r,indent=2)+'\n');print({k:v for k,v in r.items() if k!='windows'});raise SystemExit(0 if r['pass'] else 1)
