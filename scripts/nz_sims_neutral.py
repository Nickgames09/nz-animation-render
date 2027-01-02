"""Standalone exact Sims neutral physical proof runner. No gateway or live activation."""
import argparse,hashlib,json,math,os,re,shutil,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
REL=Path('engines/sims-neutral-native');ENGINE=ROOT/REL;OUT=ROOT/'sims-native-out';QOUT=ROOT/'sims-proof-out'
BASE='21adc21954b0122b6969dd3412134e9fe07e89a2'
PIN='e225238a715e5533c0c8f1579eb159a2b849760a'
BRANCH='test/dot-sims-neutral-v3-proof-20270102';INBOX='geo/gateway/inbox/unit-sims-neutral-v3-proof-20270102.json'
APPROVED=dict(schema=1,id='unit-sims-neutral-v3-proof-20270102',motor='sims',modo='prova',destino='github-public-review',operacao='render',profile='anchored-gesture-v1',fps=30,duration=9)
CORE_SHA='b209bd6777556c630c122e7b467c530280557f51244d3190a5b67c1376c99602'
LICENSE_SHA='657b29541a91fe86079cfab018559d1c0bf6595ec30a5383f877f034928b21f7'
SOURCES=('LICENSE-MIT.txt','package.json','package-lock.json','index.html','rig-core.mjs','motion.mjs','scene.mjs','render.mjs','test-motion.mjs','verify-native.mjs')
ALLOWED=tuple(str(REL/k) for k in SOURCES)+('scripts/nz_sims_neutral.py','scripts/nz_sims_neutral_encode.py','scripts/test_sims_neutral.py','.github/workflows/nz-sims-neutral-isolated-proof.yml')
V3_CHANGED=(str(REL/'motion.mjs'),str(REL/'test-motion.mjs'),'scripts/nz_sims_neutral.py','.github/workflows/nz-sims-neutral-isolated-proof.yml')
BROAD=('.github/workflows/nz-geo-gateway.yml','.github/workflows/nz-geo-gateway-unified.yml','scripts/nz_bar_race_qa.py','scripts/nz_geo_gateway.py','scripts/nz_geo_unified.py','geo/gateway/envelope.schema.json')
def need(x,m='isolated proof rejected'):
 if not x:raise ValueError(m)
def canonical(x):return (json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False)+'\n').encode()
def sha(b):return hashlib.sha256(b).hexdigest()
def blob(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def pairs(x):
 q={}
 for k,v in x:need(k not in q,'duplicate key');q[k]=v
 return q
def request(raw):
 need(type(raw)is bytes and 0<len(raw)<=4096);x=json.loads(raw,object_pairs_hook=pairs,parse_constant=lambda _:need(False));need(canonical(x)==canonical(APPROVED),'exact neutral request only');return x
def source_hashes():
 d={}
 for k in ALLOWED:
  p=ROOT/k;need(p.is_file() and not p.is_symlink(),'source path');d[k]=sha(p.read_bytes())
 need(d[str(REL/'rig-core.mjs')]==CORE_SHA and d[str(REL/'LICENSE-MIT.txt')]==LICENSE_SHA,'exact historical rig extraction')
 need(blob((ENGINE/'package.json').read_bytes())=='baff2aaf783c9781f01fc330210eba260af616d9' and blob((ENGINE/'package-lock.json').read_bytes())=='0f5504a0218bc70074cc3972368cebf1f3eb6447','historical exact lock')
 return d
def source_receipt(x):
 request(canonical(x));return dict(motor='sims',state='source_only',proof_revision='v3-alternating-load-transfer',proof_only=True,gateway_ready=False,can_export=False,publicacao=False,render_executado=False,qa_tecnico='PENDENTE',qa_artistico='PENDENTE',audio='mudo',fps=30,frames=270,duration=9,source_pin=PIN,base=BASE,request_sha256=sha(canonical(x)),historical_template_sha256='b30a1bac1753f22e8b3393d197475cba625d6ca1ca5aef7d5c53b9f47aeef5bc',historical_prefix_sha256='f2efad09a1ee4ca56ca93ceeabaed56e803b90fc2ca8549cfd70509a5f657c16',historical_renderer_blob='9d6bd5a6341311831a661a855fa1da2e4adc17cc',source_hashes=source_hashes())
def git(*a):return subprocess.check_output(['git','-C',str(ROOT),*a],text=True).strip()
def runner_identity():
 e={'GITHUB_ACTIONS':'true','RUNNER_ENVIRONMENT':'github-hosted','RUNNER_OS':'Linux','GITHUB_REPOSITORY':'Nickgames09/nz-animation-render','GITHUB_REF':'refs/heads/'+BRANCH,'GITHUB_JOB':'proof','GITHUB_RUN_ATTEMPT':'1','GITHUB_EVENT_NAME':'push'}
 need(all(os.getenv(k)==v for k,v in e.items()),'official isolated hosted proof only')
 head=git('rev-parse','HEAD');need(head==os.getenv('GITHUB_SHA'));parents=git('rev-list','--parents','-n','1','HEAD').split();need(len(parents)==2 and parents[1]==os.getenv('PREVIOUS'),'one request commit')
 need(git('rev-parse','HEAD~2')==BASE,'exact Sims V2 pretrigger base');need(git('diff-tree','--no-commit-id','--name-status','-r','HEAD')=='A\t'+INBOX,'sole added request')
 need(set(git('diff','--name-status','--no-renames',BASE,'HEAD^').splitlines())=={'M\t'+k for k in V3_CHANGED},'only exact isolated V3 correction files')
 for k in BROAD:need(git('rev-parse',BASE+':'+k)==git('rev-parse','HEAD:'+k),'broad control changed')
 f=ROOT/INBOX;need(f.is_file() and not f.is_symlink());raw=f.read_bytes();need(raw==canonical(APPROVED));request(raw);need(re.fullmatch('[0-9]+',os.getenv('GITHUB_RUN_ID','')))
 return dict(branch=BRANCH,head=head,parent=parents[1],run=os.getenv('GITHUB_RUN_ID'),raw_sha256=sha(raw))
def records_runtime():
 d=ENGINE/'runtime';need(d.is_dir() and not d.is_symlink());r={}
 for f in d.rglob('*'):
  need(not f.is_symlink(),'runtime symlink')
  if f.is_file():r[str(f.relative_to(d))]=sha(f.read_bytes())
 need(set(r)>= {'index.html','rig-core.mjs','motion.mjs','scene.mjs','vendor/three.module.js'})
 return r
def prepare():
 i=runner_identity();r=source_receipt(APPROVED);r['identity']=i
 # Exact audited lock is already installed by runner npm ci after authorization.
 for pkg,version in [('three','0.169.0'),('playwright','1.49.1')]:
  f=ENGINE/'node_modules'/pkg/'package.json';need(f.is_file() and json.loads(f.read_bytes())['version']==version,'historical pinned package')
 rt=ENGINE/'runtime';rt.mkdir();v=rt/'vendor';v.mkdir()
 for k in ('index.html','rig-core.mjs','motion.mjs','scene.mjs'):shutil.copyfile(ENGINE/k,rt/k)
 for f in sorted((ENGINE/'node_modules/three/build').glob('*.js')):
  need(f.is_file() and not f.is_symlink());shutil.copyfile(f,v/f.name)
 r['runtime_hashes']=records_runtime();QOUT.mkdir();p=QOUT/'receipt.json';p.write_bytes(canonical(r));loaded=json.loads(p.read_bytes());proof_flags(loaded);need(loaded==r,'initial receipt readback')
def num(x):return type(x) in (int,float) and math.isfinite(x)
def hexhash(x):return type(x)is str and re.fullmatch('[0-9a-f]{64}',x) is not None
def native_evidence(n):
 need(type(n)is dict);r=n.get('ready',{});need(r.get('revision')=='169' and r.get('canvas')==[1080,1920] and r.get('fps')==30 and r.get('frames')==270)
 a=n.get('analytic',{});need(a.get('frames')==a.get('unique')==a.get('reverse')==270 and a.get('halfFrames')==539 and a.get('maxFootDrift')==0 and a.get('minLag15',0)>.065 and a.get('maxArmReach',1)<.536 and a.get('maxLegReach',1)<.841)
 lists=[n.get(k,[]) for k in ('hashes','poseHashes','actualHashes')]
 for hs in lists:need(type(hs)is list and len(hs)==270 and all(hexhash(h) for h in hs) and len(set(hs))==270,'actual source/pose geometry unique')
 seeks=n.get('seeks',[]);need(type(seeks)is list and [v.get('frame') for v in seeks]==[269,220,180,150,120,90,60,30,1,0] and n.get('warmup')==20)
 for z in seeks:
  f=z.get('first',{});need(z.get('exact') is True and f==z.get('reverse') and set(f)=={'hash','poseHash','actualHash','gl','output','roi'} and all(hexhash(v) for v in f.values()),'actual exact reverse')
  need(f['hash']==lists[0][z['frame']] and f['poseHash']==lists[1][z['frame']] and f['actualHash']==lists[2][z['frame']],'seek-to-capture binding')
 need(len({v['first']['gl'] for v in seeks})==len({v['first']['roi'] for v in seeks})==10)
 rows=n.get('geometry',[]);ro=n.get('roi',[]);need(type(rows)is list and type(ro)is list and len(rows)==len(ro)==270)
 feet0=None;maxdrift=0
 for i,(m,v) in enumerate(zip(rows,ro)):
  for k in ('maxTarget','maxBone','footError','minHandGap'):need(num(m.get(k)))
  need(0<=m['maxTarget']<1e-6 and 0<=m['maxBone']<1e-6 and 0<=m['footError']<=.004 and m['minHandGap']>=.19)
  feet=m.get('feet',[]);hands=m.get('handPixels',[]);bb=m.get('bb',[])
  need(len(feet)==len(hands)==2 and len(bb)==4 and all(num(k) for k in bb))
  need(bb[0]>=24 and bb[1]>=24 and bb[2]<=1056 and bb[3]<=1896 and bb[3]-bb[1]>=850)
  for f in feet:
   need(len(f.get('world',[]))==3 and all(num(k) for k in f['world']) and num(f.get('contactGap')) and -.001<=f['contactGap']<=.004 and num(f.get('rayY')) and abs(f['rayY'])<1e-8)
  if feet0 is None:feet0=feet
  else:maxdrift=max(maxdrift,*[math.dist(f['world'],q['world']) for f,q in zip(feet,feet0)])
  need(all(len(h)==2 and all(num(k) for k in h) for h in hands))
  need(type(v.get('f'))is int and v['f']==i and hexhash(v.get('sha256')))
  need(v.get('adjacent') is None if i==0 else num(v.get('adjacent')) and v['adjacent']>0)
  if i:need(max(math.dist(x,y) for x,y in zip(hands,rows[i-1]['handPixels']))>10,'actual projected wrist travel throughout frame grid')
  if i<15:need(v.get('lag15') is None)
  else:need(num(v.get('lag15')) and v['lag15']>.15 and max(math.dist(x,y) for x,y in zip(hands,rows[i-15]['handPixels']))>15,'actual subject movement')
 need(maxdrift<1e-6)
 st=n.get('stats',{});need(st.get('frames')==270 and st.get('footRays')==540 and num(st.get('maxFootDrift')) and st['maxFootDrift']<1e-6 and st.get('minLag15Pixels',0)>15 and st.get('minLag15ROI',0)>.15 and st.get('minAdjacent',0)>0)
 return sha('\n'.join(lists[0]).encode())
def proof_flags(r):
 need(r.get('proof_only') is True and r.get('gateway_ready') is False and r.get('can_export') is False and r.get('publicacao') is False,'proof-only receipt flags')
def finish():
 i=runner_identity();p=QOUT/'receipt.json';r=json.loads(p.read_bytes());need(r['identity']==i and r['source_hashes']==source_hashes() and r['runtime_hashes']==records_runtime());proof_flags(r)
 n=json.loads((OUT/'native.json').read_bytes());h=native_evidence(n)
 verified=json.loads(subprocess.check_output(['node',str(ENGINE/'verify-native.mjs'),str(OUT)],text=True));need(verified['states']==verified['geometry']==270 and verified['roi_bytes']==270*148*192 and verified['roi_sha256']==sha((OUT/'roi-gray.bin').read_bytes()),'independent native state and ROI bytes')
 files=sorted((OUT/'frames').iterdir());need([p.name for p in files]==[f'f{i:04d}.jpg' for i in range(270)] and all(p.is_file() and not p.is_symlink() for p in files));need([sha(p.read_bytes()) for p in files]==n['hashes'],'capture bytes')
 q=json.loads((QOUT/'source-geometry.json').read_bytes());need(q.keys()==n['analytic'].keys() and all(abs(q[k]-n['analytic'][k])<=1e-7*max(1,abs(q[k])) for k in q),'exact analytical source')
 r.update(state='native_checked_no_export',source_frame_list_sha256=h,native_sha256=sha((OUT/'native.json').read_bytes()),native_stats=n['stats'],native_revision=n['ready']['revision'],native_gpu=n['ready']['gpu'],native_exact_reverse_seeks=10,native_roi_sha256=verified['roi_sha256'])
 p.write_bytes(canonical(r));loaded=json.loads(p.read_bytes());proof_flags(loaded);need(loaded==r,'native receipt readback')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('op',choices=('identity','prepare','finish','request'));a=p.parse_args()
 if a.op=='request':print(canonical(APPROVED).decode(),end='')
 elif a.op=='identity':print(json.dumps(runner_identity()))
 else:{'prepare':prepare,'finish':finish}[a.op]()
