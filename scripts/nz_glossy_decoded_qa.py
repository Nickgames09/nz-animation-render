"""Decoded source-color verification for independently measured opaque depth controls."""
import re,math
def require(ok):
 if not ok:raise ValueError('Decoded Glossy control rejected')
def verify_controls(raw,rows,hashes,frames=540,per_group=8):
 require(type(frames) is int and frames>0 and type(per_group) is int and per_group>0 and type(raw) is bytes and len(raw)==frames*180*320*3)
 require(type(hashes) is list and len(hashes)==frames and len(set(hashes))==frames and all(type(h) is str and re.fullmatch(r'[0-9a-f]{64}',h) for h in hashes))
 require(type(rows) is list and len(rows)==per_group*2)
 groups=[set(),set()];errors=[]
 for r in rows:
  i,x,y,front,back=(r[k] for k in ('i','x','y','front','back'))
  require(all(type(v) is int for v in (i,x,y,front,back)) and 0<=i<frames and 4<=x<=715 and 4<=y<=1275 and (front,back) in ((1,0),(0,2)))
  require(r.get('meshFront')==front and r.get('meshBack')==back and type(r.get('margin')) in (int,float) and math.isfinite(r['margin']) and .14<=r['margin']<=1)
  require(r.get('baselineHash')==r.get('restoredHash')==hashes[i])
  a,b,c=(r[k] for k in ('before','hidden','after'));require(type(a) is type(b) is type(c) is list and len(a)==len(b)==len(c)==100 and a==c)
  require(all(type(z) is int and 0<=z<=255 for k in (a,b,c) for z in k) and all(z==255 for k in (a,b,c) for z in k[3::4]))
  diffs=[max(abs(a[j+k]-b[j+k]) for k in range(3)) for j in range(0,100,4)]
  peak=max(diffs);pixels=sum(v>=8 for v in diffs);require(type(r.get('peak')) is int and r['peak']==peak and type(r.get('pixels')) is int and r['pixels']==pixels and peak>=8 and pixels>=12)
  means=[sum(a[j::4])/25 for j in range(3)];require(type(r.get('mean')) is list and len(r['mean'])==3 and all(type(v) in (int,float) and math.isfinite(v) and abs(v-m)<1e-6 for v,m in zip(r['mean'],means)))
  at=((i*320+y//4)*180+x//4)*3;rgb=raw[at:at+3];err=max(abs(v-m) for v,m in zip(rgb,means));require(err<=60);errors.append(err)
  g=groups[0 if front==1 else 1];require(i not in g);g.add(i)
 require([len(g) for g in groups]==[per_group,per_group])
 return {'decoded_control_checks':len(errors),'decoded_control_groups':[len(g) for g in groups],'decoded_max_rgb_error':max(errors)}
