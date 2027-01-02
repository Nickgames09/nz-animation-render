"""Actual colored jaw silhouettes in projected native box hulls, before effects and decoded."""
import hashlib,json,math,pathlib,re,sys,statistics
N=540;W=360;H=640;PIX=W*H;STRIDE=PIX*3
def check(v,k):
 if not v:raise ValueError(k)
def sha(b):return hashlib.sha256(b).hexdigest()
def frame_bytes(directory,native):
 paths=[directory/f'f{i:04d}.png' for i in range(N)];check(set(directory.glob('f*.png'))==set(paths),'frame_names')
 hs=native['hashes'];check(len(hs)==len(set(hs))==N and all(re.fullmatch('[a-f0-9]{64}',s) for s in hs),'frame_hashes')
 for p,h in zip(paths,hs):check(p.is_file() and not p.is_symlink() and sha(p.read_bytes())==h,'frame_bytes')
 h=sha(('\n'.join(hs)+'\n').encode());check(h==native['frame_list_sha256'],'frame_list');return h
def unique_md5(path):
 hs=[l.split(',')[-1].strip() for l in path.read_text().splitlines() if l and not l.startswith('#')]
 check(len(hs)==len(set(hs))==N and all(re.fullmatch('[a-f0-9]{32}',s) for s in hs),'converted_decoded_unique');return sha(('\n'.join(hs)+'\n').encode())
def geometry(n):
 p=n['projected'];raw=n['projected_canonical'].encode();check(sha(raw)==n['projected_sha256'] and json.loads(raw)==p and len(p)==N,'projection_binding')
 for pair in p:
  check(len(pair)==2,'two_jaws')
  for item in pair:
   q=item['poly'];b=item['roi'];check(4<=len(q)<=8 and all(len(v)==2 and all(math.isfinite(x) for x in v) for v in q),'hull_shape')
   check(14<b[0]<b[2]<706 and 50<b[1]<b[3]<1230 and b[2]-b[0]>100 and b[3]-b[1]>90,'hull_bounds')
 phys=n['physical'];raw=n['physical_canonical'].encode();check(sha(raw)==n['physical_sha256'] and json.loads(raw)==phys and len(phys)==N,'physical_binding')
 for q in phys:check(len(q['contact'])==2 and all(abs(x)<1e-6 for x in q['contact']) and min(q['margins'])>=.25-1e-6 and q['separation']>.20-1e-6,'physical_support')
 return p
def polygon_metrics(poly):
 a=0;cx=cy=0
 for p,q in zip(poly,poly[1:]+poly[:1]):
  k=p[0]*q[1]-q[0]*p[1];a+=k;cx+=(p[0]+q[0])*k;cy+=(p[1]+q[1])*k
 check(abs(a)>1e-9,'polygon_area');return abs(a)/2,(cx/(3*a),cy/(3*a))
def assert_metrics(r):
 check(min(r['min_visible_fraction'])>.32 and max(r['max_centroid_error_radii'])<.42 and min(r['min_window_blue'],r['min_window_orange'])>.0009 and r['min_window_combined']>.0075 and r['moving_pairs_30f']==510,'actual_physical_roi_motion')
def mask_roi(rgbfile,plan,raw_native=None):
 # Original V2 color criteria, actual hull replaces disc; same physical occupancy/centroid/moving-window thresholds.
 masks=[];occup=[[],[]];centroid_err=[[],[]];raw_hashes=[]
 with rgbfile.open('rb') as f:
  for frame,pair in enumerate(plan):
   im=f.read(STRIDE);check(len(im)==STRIDE,'rgb_frame_count')
   if raw_native is not None:raw_hashes.append(sha(im))
   two=[]
   for j,obj in enumerate(pair):
    poly=[[x/2,y/2] for x,y in obj['poly']];area,(cx,cy)=polygon_metrics(poly);rad=math.sqrt(area/math.pi)
    edges=[(q[0]-p[0],q[1]-p[1],p[0],p[1]) for p,q in zip(poly,poly[1:]+poly[:1])]
    # Convex hull is CCW in projected coordinates. Only pixels inside actual jaw silhouette envelope.
    x0=max(0,math.floor(min(x for x,y in poly)));x1=min(W,math.ceil(max(x for x,y in poly)))
    y0=max(0,math.floor(min(y for x,y in poly)));y1=min(H,math.ceil(max(y for x,y in poly)))
    q=set();sx=sy=0
    for y in range(y0,y1):
     for x in range(x0,x1):
      if any(dx*(y+.5-ay)-dy*(x+.5-ax)<0 for dx,dy,ax,ay in edges):continue
      k=y*W+x;R,G,B=im[3*k:3*k+3]
      if (B-R>12 and G-R>8) if j==0 else (R-G>12 and R-B>18):
       q.add(k);sx+=x+.5;sy+=y+.5
    occup[j].append(len(q)/area);centroid_err[j].append(math.hypot(sx/max(1,len(q))-cx,sy/max(1,len(q))-cy)/max(rad,1));two.append(q)
   masks.append(two)
  check(not f.read(1),'extra_rgb')
 if raw_native is not None:
  check(raw_hashes==raw_native['raw_hashes'] and len(set(raw_hashes))==N,'raw_physical_bytes_unique')
  check(sha(('\n'.join(raw_hashes)+'\n').encode())==raw_native['raw_list_sha256'],'raw_hash_list')
 # Original tested 48-frame (.8s), stride12 windows; both distinct moving colored objects and combined area.
 starts=sorted(set(list(range(0,N-48,12))+[N-49,82,180,377,478]));windows=[]
 for i in starts:
  vals=[[len(masks[i][k]^masks[j][k])/PIX for k in range(2)] for j in range(i+1,min(i+48,N-1)+1)]
  windows.append([max(v[0] for v in vals),max(v[1] for v in vals),max(sum(v) for v in vals)])
 lag=[sum(len(masks[i][k]^masks[i-30][k]) for k in range(2)) for i in range(30,N)]
 r={'scale':[W,H],'actual_pixels':True,'min_visible_fraction':[min(a) for a in occup],'max_centroid_error_radii':[max(a) for a in centroid_err],'min_window_blue':min(v[0] for v in windows),'min_window_orange':min(v[1] for v in windows),'min_window_combined':min(v[2] for v in windows),'moving_pairs_30f':sum(v>0 for v in lag),'windows':len(windows)}
 assert_metrics(r)
 return r
if __name__=='__main__':
 out=pathlib.Path(sys.argv[1]);n=json.loads((out/'native.json').read_text());r=json.loads((out/'receipt.json').read_text());check(n['receipt']==r and n['unique']==n['physical_samples']==N and n['seeks']==9,'native_receipt')
 source=frame_bytes(out/'frames',n);plan=geometry(n)
 if sys.argv[2]=='pre':
  result={'native_frame_list_sha256':source,'raw_frame_list_sha256':n['raw_list_sha256'],'projected_sha256':n['projected_sha256'],'physical_sha256':n['physical_sha256'],'pre_effects_rgb_roi':mask_roi(out/'physical-rgb.raw',plan,n)}
 elif sys.argv[2]=='final':
  pre=json.loads((out/'native-bound.json').read_text());check(pre['native_frame_list_sha256']==source and pre['raw_frame_list_sha256']==n['raw_list_sha256'] and pre['projected_sha256']==n['projected_sha256'] and pre['physical_sha256']==n['physical_sha256'],'pre_binding')
  result={**pre,'converted_frame_list_sha256':unique_md5(out/'converted.md5'),'decoded':{}}
  for f in ['master','review']:result['decoded'][f]={'frame_list_sha256':unique_md5(out/(f+'-decoded.md5')),'physical_roi':mask_roi(out/(f+'-rgb.raw'),plan)}
 else:raise ValueError('mode')
 print(json.dumps(result,indent=2))
