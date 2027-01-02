"""Isolated native VOX native paper Three mechanical calibration; never a production route."""
import argparse,hashlib,json,math,os,re,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];REL=Path('engines/vox-native-neutral');ENGINE=ROOT/REL
OUT=ROOT/'vox-native-out';QOUT=ROOT/'vox-proof-out';N=480;FPS=60
BASE='b2db22558bc6463b3c68cc39b0d05b5fe2c3ffff';PIN='e225238a715e5533c0c8f1579eb159a2b849760a'
BRANCH='test/dot-vox-native-neutral-proof-20270102';INBOX='geo/gateway/inbox/unit-vox-native-neutral-proof-20270102.json'
APPROVED=dict(schema=1,id='unit-vox-native-neutral-proof-20270102',motor='vox',modo='prova',destino='github-public-review',operacao='render',profile='paper-hinges-v1',fps=60,duration=8)
SOURCES=('LICENSE-MIT.txt','package.json','package-lock.json','native-core.mjs','index.html','motion.mjs','scene.mjs','render.mjs','test-motion.mjs')
ALLOWED=tuple(str(REL/k) for k in SOURCES)+('scripts/nz_vox_native_neutral.py','scripts/nz_vox_native_neutral_encode.py','scripts/test_vox_native_neutral.py','.github/workflows/nz-vox-native-neutral-isolated-proof.yml')
BROAD=('.github/workflows/nz-geo-gateway.yml','.github/workflows/nz-geo-gateway-unified.yml','scripts/nz_bar_race_qa.py','scripts/nz_geo_gateway.py','scripts/nz_geo_unified.py','geo/gateway/envelope.schema.json')
def need(v,m='isolated proof rejected'):
 if not v:raise ValueError(m)
def canonical(x):return (json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False)+'\n').encode()
def sha(b):return hashlib.sha256(b).hexdigest()
def blob(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def pairs(x):
 d={}
 for k,v in x:need(k not in d,'duplicate key');d[k]=v
 return d
def request(raw):
 need(type(raw)is bytes and len(raw)<=4096);q=json.loads(raw,object_pairs_hook=pairs,parse_constant=lambda _:need(False));need(canonical(q)==canonical(APPROVED),'exact neutral request only');return q
def source_hashes():
 d={}
 for k in ALLOWED:
  p=ROOT/k;need(p.is_file() and not p.is_symlink(),'source path');d[k]=sha(p.read_bytes())
 need(d[str(REL/'native-core.mjs')]=='ca42c2b87afcdb229428a6548e0309136ce195d764e156b670aba516f95113bf','exact audited generic native extraction')
 need(d[str(REL/'LICENSE-MIT.txt')]=='657b29541a91fe86079cfab018559d1c0bf6595ec30a5383f877f034928b21f7','MIT source notice')
 need(blob((ENGINE/'package.json').read_bytes())=='baff2aaf783c9781f01fc330210eba260af616d9' and blob((ENGINE/'package-lock.json').read_bytes())=='0f5504a0218bc70074cc3972368cebf1f3eb6447','exact historical lock')
 return d
def flags(r):need(r.get('proof_only') is True and r.get('gateway_ready') is False and r.get('can_export') is False and r.get('publicacao') is False,'proof-only flags')
def source_receipt(q):
 request(canonical(q));return dict(motor='vox',style='VOX native paper Three',state='source_only',proof_only=True,gateway_ready=False,can_export=False,publicacao=False,render_executado=False,qa_tecnico='PENDENTE',qa_artistico='PENDENTE',audio='mudo',fps=FPS,frames=N,duration=8,source_pin=PIN,base=BASE,request_sha256=sha(canonical(q)),historical_template_blob='86d25216b8cd679da86117f43a3e4990c5ee4e33',historical_generic_sha256='07da3cb035ed3fe3bb6807e2773f1d2cae57ac255654b5d5d0f2a015a9e3b3ef',source_hashes=source_hashes())
def git(*a):return subprocess.check_output(['git','-C',str(ROOT),*a],text=True).strip()
def identity():
 e={'GITHUB_ACTIONS':'true','RUNNER_ENVIRONMENT':'github-hosted','RUNNER_OS':'Linux','GITHUB_REPOSITORY':'Nickgames09/nz-animation-render','GITHUB_REF':'refs/heads/'+BRANCH,'GITHUB_JOB':'proof','GITHUB_RUN_ATTEMPT':'1','GITHUB_EVENT_NAME':'push'}
 need(all(os.getenv(k)==v for k,v in e.items()),'official isolated hosted proof only')
 h=git('rev-parse','HEAD');need(h==os.getenv('GITHUB_SHA'));p=git('rev-list','--parents','-n','1','HEAD').split();need(len(p)==2 and p[1]==os.getenv('PREVIOUS'),'one request commit')
 need(git('rev-parse','HEAD~2')==BASE and git('diff-tree','--no-commit-id','--name-status','-r','HEAD')=='A\t'+INBOX)
 need(set(git('diff','--name-status','--no-renames',BASE,'HEAD^').splitlines())=={'A\t'+k for k in ALLOWED},'only new technical files')
 for k in BROAD:need(git('rev-parse',BASE+':'+k)==git('rev-parse','HEAD:'+k),'broad controls unchanged')
 f=ROOT/INBOX;need(f.is_file() and not f.is_symlink());raw=f.read_bytes();need(raw==canonical(APPROVED));request(raw);need(re.fullmatch('[0-9]+',os.getenv('GITHUB_RUN_ID','')))
 return dict(branch=BRANCH,head=h,parent=p[1],run=os.getenv('GITHUB_RUN_ID'),raw_sha256=sha(raw))
def receipt_write(r):
 flags(r);p=QOUT/'receipt.json';p.write_bytes(canonical(r));q=json.loads(p.read_bytes());flags(q);need(q==r,'receipt readback')
def prepare():
 i=identity();r=source_receipt(APPROVED);r['identity']=i
 for pkg,version in [('playwright','1.49.1'),('three','0.169.0')]:
  f=ENGINE/'node_modules'/pkg/'package.json';need(f.is_file() and json.loads(f.read_bytes())['version']==version,'exact historical package')
 QOUT.mkdir();receipt_write(r)
def hexhash(x):return type(x)is str and re.fullmatch('[0-9a-f]{64}',x) is not None
def num(x):return type(x) in (int,float) and math.isfinite(x)
ROI=[24,280,672,704];SIZE=ROI[2]*ROI[3]//4;T=.014;THICK=.028;HX=.38;Y=2.15;L=1.75;FOLD=.09;FOLDS=[(0,0),(.6,.09),(1.1,-.09),(L,0)]
def angle(f,sg):return .69+.43*math.sin(2*math.pi*(f/FPS)/3.6+(0 if sg==-1 else math.pi/2))
def world(s,a,x,y,z):return [s*(HX+x*math.cos(a)-z*math.sin(a)),THICK+x*math.sin(a)+z*math.cos(a),-y]
def project(v):
 e=math.radians(62);f=640/math.tan(math.radians(41/2));u=v[1]-.55;w=v[2];q=12-(u*math.sin(e)+w*math.cos(e));return [360+f*v[0]/q,640-f*(u*math.cos(e)-w*math.sin(e))/q]
def expected(f,sg):
 a=angle(f,sg);points=[world(sg,a,x,y,z+o) for x,z in FOLDS for y in [-Y,Y] for o in [0,THICK]]
 return points,project(world(sg,a,L,0,0))
def close(a,b,tol):return type(a)is list and len(a)==len(b) and all(num(x) and abs(x-y)<=tol for x,y in zip(a,b))
def geometry(rows):
 need(type(rows)is list and len(rows)==N);maxgap=maxerr=maxfold=0;minlag=1e9;old=[];rays=desk=0
 for f,g in enumerate(rows):
  need(g.get('f')==f and num(g.get('deskGap')) and abs(g['deskGap'])<1e-6 and num(g.get('sideGap')) and g['sideGap']>.65)
  ps=[];tips=[];need(len(g['m'])==2)
  for sg,m in zip([-1,1],g['m']):
   p,tip=expected(f,sg);ps+=p;tips.append(m['tip'])
   need(m['side']==sg and num(m['angle']) and abs(m['angle']-angle(f,sg))<1e-8 and close(m['tip'],tip,.001),'actual free tip and hinge rotation')
   need(all(num(m.get(k)) for k in ('minY','minX','maxX','maxError','maxLocalFoldError')) and m['minY']>=THICK-1e-6 and 0<=m['maxError']<1e-6 and 0<=m['maxLocalFoldError']<1e-6)
   need(abs(m['minY']-min(x[1] for x in p))<1e-6 and abs(m['minX']-min(x[0] for x in p))<1e-6 and abs(m['maxX']-max(x[0] for x in p))<1e-6)
   need(type(m['vertices'])is int and m['vertices']>20 and len(m['seam'])>=2 and all(num(x) and 0<=x<1e-6 for x in m['seam']) and len(m['creases'])>=4)
   for x,z in m['creases']:
    need(num(x) and num(z) and (abs(x-.6)<1e-6 or abs(x-1.1)<1e-6));fold=FOLD if abs(x-.6)<1e-6 else -FOLD
    need(min(abs(z-(fold-T)),abs(z-(fold+T)))<1e-6,'actual signed crease thickness')
   maxgap=max(maxgap,*m['seam']);maxerr=max(maxerr,m['maxError']);maxfold=max(maxfold,m['maxLocalFoldError'])
  xy=list(map(project,ps));b=[min(x[0] for x in xy),min(x[1] for x in xy),max(x[0] for x in xy),max(x[1] for x in xy)]
  need(close(g['bbox'],b,.001) and b[0]>ROI[0] and b[1]>ROI[1] and b[2]<ROI[0]+ROI[2] and b[3]<ROI[1]+ROI[3],'actual physical ROI')
  need(len(g['rays'])==4 and len(g['deskRays'])==4)
  for r,(sg,z) in zip(g['rays'],[(sg,z) for sg in [-1,1] for z in [-Y*.85,Y*.85]]):need(r['side']==sg and abs(r['z']-z)<1e-8 and num(r['y']) and abs(r['y']-THICK)<1e-6);rays+=1
  for r,(x,z) in zip(g['deskRays'],[(x,z) for x in [-HX/2,HX/2] for z in [-Y*.6,Y*.6]]):need(abs(r['x']-x)<1e-8 and abs(r['z']-z)<1e-8 and num(r['y']) and abs(r['y'])<1e-8);desk+=1
  old.append(tips)
  if f>=30:lag=max(math.dist(a,b) for a,b in zip(tips,old[f-30]));need(lag>30,'actual physical panel-tip motion');minlag=min(minlag,lag)
 return dict(frames=N,hinge_rays=rays,desk_rays=desk,maxGap=maxgap,maxTransformError=maxerr,maxFoldError=maxfold,minLag30=minlag)
def roi_metrics(raw):
 need(len(raw)==N*SIZE,'actual ROI bytes');rows=[raw[i*SIZE:(i+1)*SIZE] for i in range(N)]
 def delta(i,j):return sum(abs(x-y) for x,y in zip(rows[i],rows[j]))/SIZE
 def changed(i,j):return sum(abs(x-y)>12 for x,y in zip(rows[i],rows[j]))/SIZE
 adjacent=[delta(i,i-1) for i in range(1,N)]
 windows=[dict(start=i,end=i+48,changed_ratio=max(changed(i,j) for j in range(i+1,i+49))) for i in sorted(set(list(range(0,N-48,12))+[N-49]))]
 need(min(adjacent)>0 and min(w['changed_ratio'] for w in windows)>=.004,'actual physical ROI historical hard threshold')
 return dict(hashes=[sha(x) for x in rows],pairs=N-1,minAdjacent=min(adjacent),windows=windows,minChanged=min(w['changed_ratio'] for w in windows))
def verify_roi(raw,claim):
 q=roi_metrics(raw);need(set(q)==set(claim) and q['hashes']==claim['hashes'] and q['pairs']==claim['pairs'] and all(abs(q[k]-claim[k])<1e-8 for k in ('minAdjacent','minChanged')) and len(q['windows'])==len(claim['windows']) and all(a['start']==b['start'] and a['end']==b['end'] and abs(a['changed_ratio']-b['changed_ratio'])<1e-8 for a,b in zip(q['windows'],claim['windows'])),'native ROI evidence');return q
def finish():
 i=identity();r=json.loads((QOUT/'receipt.json').read_bytes());flags(r);need(r['identity']==i and r['source_hashes']==source_hashes() and r['state'] in ('source_only','native_checked_no_export'))
 raw=(OUT/'native.json').read_bytes();n=json.loads(raw);ready=n['ready'];need(ready['revision']=='169' and ready['canvas']==[720,1280] and ready['fps']==FPS and ready['frames']==N and ready['roi']==ROI and ready['grain']==0 and n['warmup']==8)
 need(set(ready['gpu'])=={'version','renderer','vendor'} and all(type(s)is str and s and 'disabled' not in s.lower() for s in ready['gpu'].values()))
 a=json.loads((QOUT/'source-geometry.json').read_bytes());need(a.keys()==n['analytic'].keys() and n['analytic']==ready['analytic'] and all(abs(a[k]-n['analytic'][k])<=1e-7*max(1,abs(a[k])) for k in a) and a['unique']==a['frames']==a['reverse']==N and a['halfFrames']==959 and a['maxGap']<1e-9)
 g=geometry(n['geoms'])
 files=sorted((OUT/'frames').iterdir());need([f.name for f in files]==[f'f{i:04d}.png' for i in range(N)] and all(f.is_file() and not f.is_symlink() for f in files))
 hs=[sha(f.read_bytes()) for f in files];need(hs==n['frames'] and len(set(hs))==N,'actual native source list')
 roi=verify_roi((OUT/'roi.bin').read_bytes(),n['roi']);pre=verify_roi((OUT/'pregrain.bin').read_bytes(),n['pregrain'])
 seeks=n['seeks'];need([s['f'] for s in seeks]==[479,420,360,300,240,180,90,0])
 for s in seeks:
  f=s['f'];q=s['first'];need(q==s['reverse'] and set(q)=={'png','geom','gl','output','roi','pregrain'} and all(hexhash(x) for x in q.values()) and q['png']==hs[f] and q['roi']==roi['hashes'][f] and q['pregrain']==pre['hashes'][f],'native reverse source-binding')
 need(len({s['first']['gl'] for s in seeks})==8 and len({s['first']['pregrain'] for s in seeks})==8)
 r.update(state='native_checked_no_export',native_sha256=sha(raw),source_frame_list_sha256=sha('\n'.join(hs).encode()),actual_geometry=g,native_exact_reverse=8,native_unique=N,native_roi_sha256=sha((OUT/'roi.bin').read_bytes()),native_pregrain_sha256=sha((OUT/'pregrain.bin').read_bytes()),native_roi_windows=roi['windows'],native_pregrain_windows=pre['windows'],gpu=ready['gpu'],native_revision=ready['revision'])
 receipt_write(r)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('op',choices=('request','identity','prepare','finish'));a=p.parse_args()
 if a.op=='request':print(canonical(APPROVED).decode(),end='')
 elif a.op=='identity':print(json.dumps(identity()))
 else:{'prepare':prepare,'finish':finish}[a.op]()
