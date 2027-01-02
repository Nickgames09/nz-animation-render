"""Isolated native Dan Koe Canvas2D mechanical calibration; never a production route."""
import argparse,hashlib,json,math,os,re,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];REL=Path('engines/dan-koe-neutral-native');ENGINE=ROOT/REL
OUT=ROOT/'dan-koe-native-out';QOUT=ROOT/'dan-koe-proof-out';N=330;FPS=60
BASE='9929b57fc29ad29037a8983e19e4cdab7edcf6ff';PIN='e225238a715e5533c0c8f1579eb159a2b849760a'
BRANCH='test/dot-dan-koe-neutral-v2-proof-20270102';INBOX='geo/gateway/inbox/unit-dan-koe-neutral-v2-proof-20270102.json'
APPROVED=dict(schema=1,id='unit-dan-koe-neutral-v2-proof-20270102',motor='dan-koe',modo='prova',destino='github-public-review',operacao='render',profile='branch-contact-v1',fps=60,duration=5.5)
SOURCES=('LICENSE-MIT.txt','package.json','package-lock.json','index.html','motion.mjs','scene.mjs','render.mjs','test-motion.mjs')
ALLOWED=tuple(str(REL/k) for k in SOURCES)+('scripts/nz_dan_koe_neutral.py','scripts/nz_dan_koe_neutral_encode.py','scripts/test_dan_koe_neutral.py','.github/workflows/nz-dan-koe-neutral-isolated-proof.yml')
V2_CHANGED=(str(REL/'motion.mjs'),str(REL/'test-motion.mjs'),'scripts/nz_dan_koe_neutral.py','scripts/test_dan_koe_neutral.py','.github/workflows/nz-dan-koe-neutral-isolated-proof.yml')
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
 need(d[str(REL/'motion.mjs')]=='b0159be0cda713173c5b82d3d4cdf8e3b0748584a53b0608b6c5c013b6a014e1','exact audited native branching adaptation')
 need(d[str(REL/'LICENSE-MIT.txt')]=='657b29541a91fe86079cfab018559d1c0bf6595ec30a5383f877f034928b21f7','MIT source notice')
 need(blob((ENGINE/'package.json').read_bytes())=='baff2aaf783c9781f01fc330210eba260af616d9' and blob((ENGINE/'package-lock.json').read_bytes())=='0f5504a0218bc70074cc3972368cebf1f3eb6447','exact historical lock')
 return d
def flags(r):need(r.get('proof_only') is True and r.get('gateway_ready') is False and r.get('can_export') is False and r.get('publicacao') is False,'proof-only flags')
def source_receipt(q):
 request(canonical(q));return dict(motor='dan-koe',style='Dan Koe Canvas2D',state='source_only',proof_revision='v2-overlapping-branch-growth',proof_only=True,gateway_ready=False,can_export=False,publicacao=False,render_executado=False,qa_tecnico='PENDENTE',qa_artistico='PENDENTE',audio='mudo',fps=FPS,frames=N,duration=5.5,source_pin=PIN,base=BASE,request_sha256=sha(canonical(q)),historical_template_sha256='853e26e2c560c045dc6007858b97b5e8c691e279f587e25bccc1bc406ea139c6',historical_template_blob='abc27a528acc303648305ea723af20491e327393',native_renderer='Canvas2D direct CDP per-time draw',source_hashes=source_hashes())
def git(*a):return subprocess.check_output(['git','-C',str(ROOT),*a],text=True).strip()
def identity():
 e={'GITHUB_ACTIONS':'true','RUNNER_ENVIRONMENT':'github-hosted','RUNNER_OS':'Linux','GITHUB_REPOSITORY':'Nickgames09/nz-animation-render','GITHUB_REF':'refs/heads/'+BRANCH,'GITHUB_JOB':'proof','GITHUB_RUN_ATTEMPT':'1','GITHUB_EVENT_NAME':'push'}
 need(all(os.getenv(k)==v for k,v in e.items()),'official isolated hosted proof only')
 h=git('rev-parse','HEAD');need(h==os.getenv('GITHUB_SHA'));p=git('rev-list','--parents','-n','1','HEAD').split();need(len(p)==2 and p[1]==os.getenv('PREVIOUS'),'one request commit')
 need(git('rev-parse','HEAD~2')==BASE and git('diff-tree','--no-commit-id','--name-status','-r','HEAD')=='A\t'+INBOX)
 need(set(git('diff','--name-status','--no-renames',BASE,'HEAD^').splitlines())=={'M\t'+k for k in V2_CHANGED},'only exact isolated V2 physical correction files')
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
def expected(f,top):
 t=f/FPS;rows=[];d={}
 for b in top:
  k=1-(1-max(0,min(1,(t-(-1.8+b['depth']*.85))/3.9)))**3
  if k<=0:continue
  dep=b['depth'];a=b['angle']+(.09*math.sin((t-dep*.082)*3.4)+.04*math.sin((t-dep*.129)*2.1))*dep*.35
  base=[540,1510] if b['parent'] is None else d[b['parent']]['tip']
  tip=[base[0]+math.cos(a)*b['len']*k,base[1]+math.sin(a)*b['len']*k]
  q=dict(id=b['id'],parent=b['parent'],depth=dep,k=k,a=a,w=max(5,48-dep*7),base=base,tip=tip,len=b['len']*k);rows.append(q);d[b['id']]=q
 return rows
def check_topology(top):
 need(type(top)is list and len(top)==31 and [b['id'] for b in top]==list(range(31)))
 for b in top:
  need(set(b)=={'id','parent','depth','len','angle'} and type(b['depth'])is int and 0<=b['depth']<=4 and num(b['len']) and num(b['angle']))
  if b['id']==0:need(b['parent'] is None and b['depth']==0 and b['len']==340 and abs(b['angle']+math.pi/2)<1e-9)
  else:
   need(type(b['parent'])is int and 0<=b['parent']<b['id']);p=top[b['parent']];need(p['depth']+1==b['depth'] and .72<=b['len']/p['len']<=.78 and .22<=abs(b['angle']-p['angle'])<=.49)
  kids=[q for q in top if q['parent']==b['id']];need(len(kids)==(0 if b['depth']==4 else 2))
def geometry(rows,top):
 check_topology(top);need(type(rows)is list and len(rows)==N);contacts=painted=0;maxgap=maxerr=0;old={}
 def orient(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
 for f,g in enumerate(rows):
  t=expected(f,top);r=g['rows'];need(g['f']==f and g['root']==[540,1510] and num(g['rootPixel']) and 0<=g['rootPixel']<100 and len(r)==len(t))
  current={}
  for a,b in zip(r,t):
   need(a['id']==b['id'] and a['parent']==b['parent'] and a['depth']==b['depth'])
   for k in ('k','a','w','len'):need(num(a[k]) and abs(a[k]-b[k])<1e-7)
   for k in ('base','tip'):need(len(a[k])==2 and all(num(x) and abs(x-y)<1e-6 for x,y in zip(a[k],b[k])))
   p=g['root'] if a['parent'] is None else current[a['parent']]['tip'];gap=math.dist(a['base'],p);err=abs(math.dist(a['base'],a['tip'])-a['len']);maxgap=max(maxgap,gap);maxerr=max(maxerr,err)
   need(gap<1e-6 and err<1e-6 and min(a['base'][0],a['tip'][0],1080-a['base'][0],1080-a['tip'][0],a['base'][1],a['tip'][1],1920-a['base'][1],1920-a['tip'][1])>30)
   need(len(a['samples'])==3 and all(num(x) and 0<=x<100 for x in a['samples']),'actual painted stroke contact and midpoint')
   painted+=3;contacts+=a['parent'] is not None;current[a['id']]=a
  if old:need(max(math.dist(a['tip'],old[i]['tip']) for i,a in current.items() if i in old)>.12,'actual visible branch displacement')
  for j,a in enumerate(r):
   for b in r[j+1:]:
    if a['parent']==b['id'] or b['parent']==a['id'] or a['parent']==b['parent']:continue
    need(not(orient(a['base'],a['tip'],b['base'])*orient(a['base'],a['tip'],b['tip'])<-1e-8 and orient(b['base'],b['tip'],a['base'])*orient(b['base'],b['tip'],a['tip'])<-1e-8),'actual segment crossing')
  old=current
 need(len(old)==31 and contacts==8004)
 return dict(frames=N,parent_contacts=contacts,painted_checks=painted,maxGap=maxgap,maxLengthError=maxerr,crossings=0)
def roi_metrics(raw,size=75000):
 need(len(raw)==N*size,'actual ROI bytes');rows=[raw[i*size:(i+1)*size] for i in range(N)]
 def delta(i,j):return sum(abs(x-y) for x,y in zip(rows[i],rows[j]))/size
 adjacent=[delta(i,i-1) for i in range(1,N)];lag=[delta(i,i-30) for i in range(30,N)]
 need(min(adjacent)>0 and min(lag)>.2 and min(sum(v<100 for v in row) for row in rows)>4 and min(sum(v>50 for v in row) for row in rows)>0,'actual physical branch ROI and foreground')
 return dict(hashes=[sha(x) for x in rows],pairs=N-1,minAdjacent=min(adjacent),lagPairs=N-30,minLag30=min(lag))
def verify_roi(raw,claim):
 q=roi_metrics(raw);need(set(q)==set(claim) and q['hashes']==claim['hashes'] and q['pairs']==claim['pairs'] and q['lagPairs']==claim['lagPairs'] and all(abs(q[k]-claim[k])<1e-8 for k in ('minAdjacent','minLag30')),'native ROI evidence');return q
def finish():
 i=identity();r=json.loads((QOUT/'receipt.json').read_bytes());flags(r);need(r['identity']==i and r['source_hashes']==source_hashes() and r['state'] in ('source_only','native_checked_no_export'))
 raw=(OUT/'native.json').read_bytes();q=json.loads(raw);ready=q['ready'];need(ready['canvas']==[1080,1920] and ready['fps']==FPS and ready['frames']==N and ready['renderer']=='native Canvas2D' and q['warmup']==8)
 a=json.loads((QOUT/'source-geometry.json').read_bytes());need(a.keys()==q['analytic'].keys() and q['analytic']==ready['analytic'] and all(abs(a[k]-q['analytic'][k])<=1e-7*max(1,abs(a[k])) for k in a) and a['unique']==a['frames']==a['reverse']==N and a['halfFrames']==659 and a['crossings']==0)
 g=geometry(q['geometry'],ready['topology'])
 files=sorted((OUT/'frames').iterdir());need([f.name for f in files]==[f'f{i:04d}.jpg' for i in range(N)] and all(f.is_file() and not f.is_symlink() for f in files))
 hs=[sha(f.read_bytes()) for f in files];need(hs==q['frames'] and len(set(hs))==N,'native source list')
 roi=verify_roi((OUT/'roi.bin').read_bytes(),q['roi']);seeks=q['seeks'];need([s['f'] for s in seeks]==[329,290,240,200,160,120,80,40,1,0])
 for s in seeks:
  f=s['f'];z=s['first'];need(z==s['reverse'] and set(z)=={'jpg','geom','rgba','roi'} and all(hexhash(x) for x in z.values()) and z['jpg']==hs[f] and z['roi']==roi['hashes'][f],'native reverse source binding')
 need(len({s['first']['rgba'] for s in seeks})==10)
 r.update(state='native_checked_no_export',native_sha256=sha(raw),source_frame_list_sha256=sha('\n'.join(hs).encode()),actual_geometry=g,native_exact_reverse=10,native_unique=N,native_roi_sha256=sha((OUT/'roi.bin').read_bytes()),native_roi_min_lag30=roi['minLag30'],native_roi_min_adjacent=roi['minAdjacent'])
 receipt_write(r)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('op',choices=('request','identity','prepare','finish'));a=p.parse_args()
 if a.op=='request':print(canonical(APPROVED).decode(),end='')
 elif a.op=='identity':print(json.dumps(identity()))
 else:{'prepare':prepare,'finish':finish}[a.op]()
