"""Independent decoded color binding and physical wheel ROI for the replay plate."""
import re,math,statistics
def require(ok):
 if not ok:raise ValueError('Decoded Replay control rejected')
def verify_controls(raw,rows,hashes,frames=540,count=10):
 require(type(frames) is int and frames>0 and type(count) is int and count>0 and type(raw) is bytes and len(raw)==frames*180*320*3)
 require(type(hashes) is list and len(hashes)==frames and len(set(hashes))==frames and all(type(h) is str and re.fullmatch(r'[0-9a-f]{64}',h) for h in hashes))
 require(type(rows) is list and len(rows)==count)
 seen=set();errors=[]
 for r in rows:
  i,x,y=(r[k] for k in ('i','x','y'));require(all(type(v) is int for v in (i,x,y)) and 0<=i<frames and 4<=x<=715 and 4<=y<=1275 and i not in seen);seen.add(i)
  require(r.get('baselineHash')==r.get('restoredHash')==hashes[i])
  a,b,c=(r[k] for k in ('before','hidden','after'));require(type(a) is type(b) is type(c) is list and len(a)==len(b)==len(c)==100 and a==c)
  require(all(type(z) is int and 0<=z<=255 for k in (a,b,c) for z in k) and all(z==255 for k in (a,b,c) for z in k[3::4]))
  diffs=[max(abs(a[j+k]-b[j+k]) for k in range(3)) for j in range(0,100,4)]
  peak=max(diffs);pixels=sum(v>=8 for v in diffs);require(type(r.get('peak')) is int and r['peak']==peak and type(r.get('pixels')) is int and r['pixels']==pixels and peak>=8 and pixels>=12)
  means=[sum(a[j::4])/25 for j in range(3)];require(type(r.get('mean')) is list and len(r['mean'])==3 and all(type(v) in (int,float) and math.isfinite(v) and abs(v-m)<1e-6 for v,m in zip(r['mean'],means)))
  at=((i*320+y//4)*180+x//4)*3;rgb=raw[at:at+3];err=max(abs(v-m) for v,m in zip(rgb,means));require(err<=60);errors.append(err)
 return {'decoded_control_checks':len(errors),'decoded_max_rgb_error':max(errors)}
def perceptual(crops,step):
 deltas=[]
 for i in range(step,len(crops),step):
  a,b=crops[i-step],crops[i];require(len(a)==len(b) and len(a)>0);deltas.append(sum(abs(x-y) for x,y in zip(a,b))/len(a))
 require(deltas)
 return {'pairs':len(deltas),'median_luma_delta':statistics.median(deltas),'near_fraction_lt_0_25':sum(v<.25 for v in deltas)/len(deltas)}
def verify_roi(raw,centers,frames=540):
 require(type(raw) is bytes and len(raw)==frames*180*320 and type(centers) is list and len(centers)==frames)
 n=180*320;crops=[]
 for i,q in enumerate(centers):
  require(type(q) is dict and type(q.get('i')) is int and q['i']==i)
  c=q.get('center');require(type(c) is list and len(c)==2 and all(type(v) is int for v in c) and 24<=c[0]<=696 and 240<=c[1]<=960)
  x=max(0,min(136,c[0]//4-22));y=max(0,min(276,c[1]//4-22))
  crops.append(b''.join(raw[i*n+k*180+x:i*n+k*180+x+44] for k in range(y,y+44)))
 changed=st=mx=0
 for i in range(1,frames):
  if crops[i]!=crops[i-1]:changed+=1;st=0
  else:st+=1;mx=max(mx,st)
 require(changed>=530 and mx<=12)
 matched=perceptual(crops,2);require(matched['median_luma_delta']>=.25 and matched['near_fraction_lt_0_25']<=.70)
 endpoint=[sum(abs(a-b) for a,b in zip(crops[i],crops[i-30]))/len(crops[i]) for i in range(30,frames)]
 require(min(endpoint)>.05 and statistics.median(endpoint)>.3)
 return {'moving_pairs':changed,'pairs':frames-1,'max_static_frames':mx,'matched_30_roi':matched,'physical_endpoint_min':min(endpoint),'physical_endpoint_median':statistics.median(endpoint)}
