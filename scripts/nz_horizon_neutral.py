"""Isolated native Horizon mechanical calibration; never a production route."""
import argparse,hashlib,json,math,os,re,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];REL=Path('engines/horizon-neutral-native');ENGINE=ROOT/REL
OUT=ROOT/'horizon-native-out';QOUT=ROOT/'horizon-proof-out';N=468;FPS=60
BASE='b2db22558bc6463b3c68cc39b0d05b5fe2c3ffff';PIN='e225238a715e5533c0c8f1579eb159a2b849760a'
BRANCH='test/dot-horizon-neutral-proof-20270102';INBOX='geo/gateway/inbox/unit-horizon-neutral-proof-20270102.json'
APPROVED=dict(schema=1,id='unit-horizon-neutral-proof-20270102',motor='anthropic',modo='prova',destino='github-public-review',operacao='render',profile='wheel-arc-v1',fps=60,duration=7.8)
SOURCES=('LICENSE-MIT.txt','package.json','package-lock.json','native-core.js','index.html','motion.mjs','scene.mjs','render.mjs','test-motion.mjs')
ALLOWED=tuple(str(REL/k) for k in SOURCES)+('scripts/nz_horizon_neutral.py','scripts/nz_horizon_neutral_encode.py','scripts/test_horizon_neutral.py','.github/workflows/nz-horizon-neutral-isolated-proof.yml')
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
 need(d[str(REL/'native-core.js')]=='7d8aac9be6dc1211d092fe520fcf38b07a93993c8249dd9ddcf9115de398e835','exact audited generic native extraction')
 need(d[str(REL/'LICENSE-MIT.txt')]=='657b29541a91fe86079cfab018559d1c0bf6595ec30a5383f877f034928b21f7','MIT source notice')
 need(blob((ENGINE/'package.json').read_bytes())=='baff2aaf783c9781f01fc330210eba260af616d9' and blob((ENGINE/'package-lock.json').read_bytes())=='0f5504a0218bc70074cc3972368cebf1f3eb6447','exact historical lock')
 return d
def flags(r):need(r.get('proof_only') is True and r.get('gateway_ready') is False and r.get('can_export') is False and r.get('publicacao') is False,'proof-only flags')
def source_receipt(q):
 request(canonical(q));return dict(motor='anthropic',style='Horizon',state='source_only',proof_only=True,gateway_ready=False,can_export=False,publicacao=False,render_executado=False,qa_tecnico='PENDENTE',qa_artistico='PENDENTE',audio='mudo',fps=FPS,frames=N,duration=7.8,source_pin=PIN,base=BASE,request_sha256=sha(canonical(q)),historical_template_sha256='f6b4bdec49e578cd67442b6d831910bd71a8cd2494620af1478e595eade8f53d',historical_prefix_sha256='e0f569216ac1a7f221e0183ab086e2f47393c94f5558d4e7d0e387cca261f429',source_hashes=source_hashes())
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
R=(540**2+77**2)/(2*77);RW=180;CX=540;CY=960+R;A0=math.asin((232-CX)/R);A1=math.asin((848-CX)/R)
def geom(f):
 a=A0+(A1-A0)*f/(N-1);x=CX+R*math.sin(a);y=CY-R*math.cos(a);roll=(a-A0)*R/RW
 return [x,y,a,0],roll,[CX+(R+RW)*math.sin(a),CY-(R+RW)*math.cos(a)],(a-A0)*R
def checks_geometry(rows):
 need(type(rows)is list and len(rows)==N);maxgap=maxslip=0;prev=None
 for f,s in enumerate(rows):
  pos,roll,c,arc=geom(f)
  need(s.get('f')==f and all(num(s.get(k)) for k in ('opaque','gap','transformError','mixerError','roll','arc')))
  for k,target,tol in [('pos',pos,.001),('center',c,.001),('bbox',[-RW,-2*RW,RW,0],1/3+1e-7),('drawMatrix',[3*math.cos(roll),3*math.sin(roll),-3*math.sin(roll),3*math.cos(roll),780,666],1e-6)]:
   v=s.get(k,[]);need(type(v)is list and len(v)==len(target) and all(num(x) and abs(x-y)<=tol for x,y in zip(v,target)),k)
  need(abs(s['roll']-roll)<1e-9 and abs(s['arc']-arc)<1e-8 and s['opaque']>math.pi*(RW*3)**2*.98 and 0<=s['gap']<.001 and 0<=s['transformError']<1e-7 and 0<=s['mixerError']<.001)
  actual_gap=abs(math.hypot(s['center'][0]-CX,s['center'][1]-CY)-(R+RW));need(actual_gap<.001);maxgap=max(maxgap,actual_gap)
  if prev is not None:
   # Actual native mixer theta and measured rotation matrix; unwrap by adjacent angular increment.
   mm=s['drawMatrix'];pp=prev['drawMatrix'];d=math.atan2(mm[1]*pp[0]-mm[0]*pp[1],mm[0]*pp[0]+mm[1]*pp[1]);ds=(s['pos'][2]-prev['pos'][2])*R
   slip=abs(d*RW-ds);need(slip<.001,'actual rolling no slip');maxslip=max(maxslip,slip)
  prev=s
 return dict(frames=N,maxGap=maxgap,maxSlip=maxslip,painted_checks=N)
def roi_metrics(raw):
 size=27000;need(len(raw)==N*size,'actual ROI bytes')
 rows=[raw[i*size:(i+1)*size] for i in range(N)]
 def delta(i,j):return sum(abs(x-y) for x,y in zip(rows[i],rows[j]))/size
 adjacent=[delta(i,i-1) for i in range(1,N)];tail=[dict(start=i,end=i+30,mae=delta(i,i+30)) for i in [330,345,360,375,390,405,420,435,437]]
 need(min(adjacent)>0 and min(v['mae'] for v in tail)>=1.2,'fixed actual physical ROI gate')
 return dict(hashes=[sha(x) for x in rows],pairs=N-1,minAdjacent=min(adjacent),tail=tail)
def verify_roi(raw,claim):
 q=roi_metrics(raw);need(set(q)==set(claim) and q['hashes']==claim['hashes'] and q['pairs']==claim['pairs'] and abs(q['minAdjacent']-claim['minAdjacent'])<1e-8 and all(a['start']==b['start'] and a['end']==b['end'] and abs(a['mae']-b['mae'])<1e-8 for a,b in zip(q['tail'],claim['tail'])) and len(claim['tail'])==9,'native ROI evidence');return q
def finish():
 i=identity();r=json.loads((QOUT/'receipt.json').read_bytes());flags(r);need(r['identity']==i and r['source_hashes']==source_hashes() and r['state'] in ('source_only','native_checked_no_export'))
 raw=(OUT/'native.json').read_bytes();n=json.loads(raw);ready=n['ready'];need(ready['canvas']==[720,1280] and ready['fps']==FPS and ready['frames']==N and ready['grain']==0 and n['warmup']==8)
 need(set(ready['gpu'])=={'version','renderer','vendor'} and all(type(s)is str and s and 'disabled' not in s.lower() for s in ready['gpu'].values()))
 a=json.loads((QOUT/'source-geometry.json').read_bytes());need(a.keys()==n['analytic'].keys() and n['analytic']==ready['analytic'] and all(abs(a[k]-n['analytic'][k])<=1e-7*max(1,abs(a[k])) for k in a) and a['unique']==a['frames']==a['reverse']==N and a['halfFrames']==935 and a['maxSlip']<1e-9 and a['maxGap']<1e-9)
 g=checks_geometry(n['geoms'])
 files=sorted((OUT/'frames').iterdir());need([f.name for f in files]==[f'f{i:04d}.jpg' for i in range(N)] and all(f.is_file() and not f.is_symlink() for f in files))
 hs=[sha(f.read_bytes()) for f in files];need(hs==n['frames'] and len(set(hs))==N,'actual source list')
 roi=verify_roi((OUT/'roi.bin').read_bytes(),n['roi']);pre=verify_roi((OUT/'prefilm.bin').read_bytes(),n['prefilm'])
 seeks=n['seeks'];need([s['f'] for s in seeks]==[467,400,330,270,180,90,30,0])
 for s in seeks:
  f=s['f'];q=s['first'];need(q==s['reverse'] and set(q)=={'jpg','geom','gl','output','roi','prefilm'} and all(hexhash(x) for x in q.values()) and q['jpg']==hs[f] and q['roi']==roi['hashes'][f] and q['prefilm']==pre['hashes'][f],'native reverse source-binding')
 need(len({s['first']['gl'] for s in seeks})==8 and len({s['first']['prefilm'] for s in seeks})==8)
 r.update(state='native_checked_no_export',native_sha256=sha(raw),source_frame_list_sha256=sha('\n'.join(hs).encode()),actual_geometry=g,native_exact_reverse=8,native_unique=N,native_roi_sha256=sha((OUT/'roi.bin').read_bytes()),native_prefilm_sha256=sha((OUT/'prefilm.bin').read_bytes()),native_roi_tail=roi['tail'],native_prefilm_tail=pre['tail'],gpu=ready['gpu'])
 receipt_write(r)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('op',choices=('request','identity','prepare','finish'));a=p.parse_args()
 if a.op=='request':print(canonical(APPROVED).decode(),end='')
 elif a.op=='identity':print(json.dumps(identity()))
 else:{'prepare':prepare,'finish':finish}[a.op]()
