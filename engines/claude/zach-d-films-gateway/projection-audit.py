"""Local analytic hull mask proxy from exact native state/box/camera, not actual pixels."""
import json,sys,math
states=json.load(sys.stdin);W,H=360,640;N=W*H
norm=lambda a:[x/math.hypot(*a) for x in a];sub=lambda a,b:[x-y for x,y in zip(a,b)];dot=lambda a,b:sum(x*y for x,y in zip(a,b));cross=lambda a,b:[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def hull(p):
 a=sorted(p);lo=[];hi=[];c=lambda o,a,b:(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
 for q in a:
  while len(lo)>1 and c(lo[-2],lo[-1],q)<=0:lo.pop()
  lo.append(q)
 for q in a[::-1]:
  while len(hi)>1 and c(hi[-2],hi[-1],q)<=0:hi.pop()
  hi.append(q)
 return lo[:-1]+hi[:-1]
for name,rows in states.items():
 masks=[];mins=[1000,1000];bounds=[1e9,1e9,-1e9,-1e9]
 for q in rows:
  eye=q['camera'];fw=norm(sub(q['look'],eye));right=norm(cross(fw,[0,1,0]));up=cross(right,fw);tan=math.tan(math.radians(q['fov'])/2)
  def proj(p):
   v=sub(p,eye);z=dot(v,fw);return [W/2+dot(v,right)/z/tan*H/2,H/2-dot(v,up)/z/tan*H/2]
  m=[]
  for c in q['centers']:
   p=hull([proj([c[0]+x,c[1]+y,c[2]+z])for x in [-.45,.45] for y in [-.84,.84] for z in [-.81,.81]])
   b=[min(a[0] for a in p),min(a[1] for a in p),max(a[0] for a in p),max(a[1] for a in p)];mins=[min(mins[0],2*(b[2]-b[0])),min(mins[1],2*(b[3]-b[1]))];bounds=[min(bounds[0],2*b[0]),min(bounds[1],2*b[1]),max(bounds[2],2*b[2]),max(bounds[3],2*b[3])]
   q=set()
   for y in range(max(0,math.floor(b[1])),min(H,math.ceil(b[3]))):
    py=y+.5;hits=[]
    for a,z in zip(p,p[1:]+p[:1]):
     if (a[1]<=py<z[1]) or (z[1]<=py<a[1]):hits.append(a[0]+(py-a[1])*(z[0]-a[0])/(z[1]-a[1]))
    if len(hits)>=2:
     lo=max(0,math.ceil(min(hits)-.5));hi=min(W-1,math.floor(max(hits)-.5));q.update(range(y*W+lo,y*W+hi+1))
   m.append(q)
  masks.append(m)
 starts=sorted(set(list(range(0,540-48,12))+[540-49,82,180,377,478]));windows=[]
 for i in starts:
  v=[[len(masks[i][k]^masks[j][k])/N for k in range(2)] for j in range(i+1,min(i+48,539)+1)];windows.append([max(a[0]for a in v),max(a[1]for a in v),max(sum(a)for a in v)])
 vals=[min(a[k]for a in windows)for k in range(3)];assert mins[0]>100 and mins[1]>90 and min(vals[:2])>.0009 and vals[2]>.0075
 print(json.dumps({'perfil':name,'projected_min_width_height':mins,'projected_bounds':bounds,'min_window_blue_orange_combined':vals,'actual_pixels':False}))
