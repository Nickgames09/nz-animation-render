"""Distinct exact animation-skills native 3D map route proof; not Reel Canvas2D."""
from pathlib import Path
import argparse,json,hashlib,os,subprocess,re,zipfile,math
ROOT=Path(__file__).resolve().parents[1]
MOTOR='map-route';FRAMES=270;FPS=30;PIN='e225238a715e5533c0c8f1579eb159a2b849760a'
BRANCH='refs/heads/test/dot-animation-map-route-standalone-v2-20270102';ID='unit-animation-map-route-v2-20270102'
REQUEST=Path('geo/proofs/standalone')/(ID+'.json')
REQUEST_SHA='1814f14899f6284397db45bdeeaea0af8f82227542f3e8a2fd07d705ece441bd';REQUEST_BLOB='26ce956e723c9a61ae0e63815715c0295870d747'
HISTORICAL='bb6f8c8ee5e490eab8fbae023dbab30a5188418a';RUN=52982910145;ARTIFACT=18337353041
REL=Path('engines/standalone/animation-map-route-calibration');PROFILES=('ida','volta')
UPSTREAM={'LICENSE':'657b29541a91fe86079cfab018559d1c0bf6595ec30a5383f877f034928b21f7','skills/map-route/template.html':'a86f7faa7eeb82e201fb242c89c32822e72b28a8a59de548d20cda70db34bdc7','skills/map-route/SKILL.md':'4d87472c022889d1a39384ef5629bbb5fa21f35ff0776bd5435eb5980bd0a335','skills/map-route/build.py':'2de4db4c146cae9a16767ba64cf7498e9fc38339ff88f169a0223469d2c1301a','kit/package.json':'8026d2375799b135e87453f6b4e61564b389f9b9cca1cb5d33ec64cf2fb620c6','kit/package-lock.json':'1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f'}
SRC_HASHES={'plan-check.mjs': 'b3859a161d655d63e6e0f053b5de4a8d7b94f8c7be04cec465a07d8fdfa5a5be', 'scene.html': 'b3da9a21d21767b19d287d26e6a50714e4952ab4809c581ed6c9e5ab0d3bcae2', 'package.json': '8026d2375799b135e87453f6b4e61564b389f9b9cca1cb5d33ec64cf2fb620c6', 'geometry.mjs': '48f626f82598dad290ad639f73043a66a149da82382679c7580c693c72d8269b', 'timeline.mjs': 'bfba90f29b76bb5c10f95b116b80eedbe88db6067e36f726b37055f044e61e68', 'native-route.mjs': '5d194994a98a3a02f308978b8e644d1be9adcc105ac8b2453be39aea08a75353', 'LICENSE-MIT.txt': '657b29541a91fe86079cfab018559d1c0bf6595ec30a5383f877f034928b21f7', 'browser-check.mjs': '82275e3dd5948ad2df9a1c5ecb58cfac4f29821e012ffbb089c096442e4776da', 'package-lock.json': '1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f', 'geometry-check.mjs': '03013efa1f95ea5b3bcc3ec8b784d7cd6f579c9ccd39d714372023ba84661fab', 'scene.mjs': 'cccf36dfd19b35868921a005c9004a263e34a4fadcbdf8e502f9163dcfc2bdcb'}
def require(ok):
 if not ok:raise ValueError('Standalone animation-skills Map Route rejected')
def sha(b):return hashlib.sha256(b).hexdigest()
def canonical(x):return (json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n').encode()
def unique(pairs):
 d={}
 for k,v in pairs:require(k not in d);d[k]=v
 return d
def regular(p):
 require(p.is_file() and not p.is_symlink() and p.resolve()==p.absolute());return p.read_bytes()
def run(args):return subprocess.check_output(args)
def decode(raw):
 require(type(raw) is bytes and 0<len(raw)<4096);x=json.loads(raw,object_pairs_hook=unique,parse_constant=lambda _:require(False))
 require(type(x) is dict and set(x)=={'schema','id','data','data_sha256','publication'} and type(x['schema']) is int and x['schema']==1 and x['id']==ID and x['publication'] is False)
 p=x['data'];require(type(p) is dict and set(p)=={'style','kind','profile','fps','frames'} and p['style']==MOTOR and p['kind']=='neutral-3d-route-contact' and type(p['profile']) is str and p['profile'] in PROFILES and type(p['fps']) is int and p['fps']==FPS and type(p['frames']) is int and p['frames']==FRAMES and x['data_sha256']==sha(canonical(p)));return x
def runner_scope():
 require(os.getenv('GITHUB_ACTIONS')=='true' and os.getenv('RUNNER_ENVIRONMENT')=='github-hosted' and os.getenv('RUNNER_OS')=='Linux' and os.getenv('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render' and os.getenv('GITHUB_REF')==BRANCH and os.getenv('GITHUB_RUN_ATTEMPT','1')=='1')
def identity():
 runner_scope();raw=regular(REQUEST);x=decode(raw);head=run(['git','rev-parse','HEAD']).decode().strip();require(re.fullmatch('[a-f0-9]{40}',head) and head==os.getenv('GITHUB_SHA') and sha(raw)==REQUEST_SHA and x['data']['profile']=='ida')
 require(run(['git','rev-parse','HEAD:'+str(REQUEST)]).decode().strip()==REQUEST_BLOB);prev=run(['git','rev-parse','HEAD^']).decode().strip();require(prev==os.getenv('PREVIOUS') and run(['git','diff','--name-status','--no-renames',prev,head]).decode().strip()=='A\t'+str(REQUEST));return x,head
def originals(root=ROOT):
 out={}
 for n,h in SRC_HASHES.items():
  b=regular(root/REL/n);require(sha(b)==h);out[n]=b
 return out
def check_upstream(src,kit=None,archive=None):
 require(bool(kit)!=bool(archive));raw={}
 if kit:
  require(run(['git','-C',str(kit),'rev-parse','HEAD']).decode().strip()==PIN and {str(p.relative_to(kit)) for p in kit.rglob('*') if p.is_file() and '.git' not in p.relative_to(kit).parts}==set(UPSTREAM))
  raw={n:regular(kit/n) for n in UPSTREAM}
 else:
  with zipfile.ZipFile(archive) as z:raw={n:z.read('source/claude-animation-skills/'+n) for n in UPSTREAM}
 require(all(sha(raw[n])==h for n,h in UPSTREAM.items()) and src['LICENSE-MIT.txt']==raw['LICENSE'] and src['package.json']==raw['kit/package.json'] and src['package-lock.json']==raw['kit/package-lock.json'])
 s=raw['skills/map-route/template.html'].decode()
 def fn(name):
  a=s.index('function '+name+'(');e=s.index('\n}',a)+2;return s[a:e]
 def line(prefix):return next(l for l in s.splitlines() if l.startswith(prefix))
 exact="export function createNative(THREE,scene,camera,WP,r){\nconst W=720,H=1280,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));\n"+fn('roundedPath')+"\nconst RP=roundedPath(WP,r),N=RP.length;\n"+fn('routeRibbon')+"\nconst v3=new THREE.Vector3();\n"+line('function project(')+"\n"+line('const pathAt =')+"\nreturn {RP,N,roundedPath,routeRibbon,project,pathAt};\n}\n"
 require(src['native-route.mjs']==exact.encode())
 lock=json.loads(src['package-lock.json']);require(lock['packages']['node_modules/three']['version']=='0.169.0' and lock['packages']['node_modules/playwright']['version']=='1.49.1' and all(v.get('integrity','').startswith('sha512-') for k,v in lock['packages'].items() if k))
def plan_cases():
 rows=json.loads(run(['node',str(ROOT/REL/'plan-check.mjs')]));require(type(rows) is list and len(rows)==2 and {a['profile'] for a in rows}==set(PROFILES))
 for a in rows:require(a['unique']==a['reverse']==FRAMES and a['path_samples']>600 and a['supportSamples']==FRAMES*9 and a['visibleSamples']==FRAMES and a['minBarycentric']>.3 and .07<a['minStep']<=a['maxStep']<.3 and a['minClear']>.65 and a['trackClear']>.65 and re.fullmatch('[a-f0-9]{64}',a['state_sha256']))
 return rows
def geometry_cases(plan):
 require(json.loads(regular(ROOT/REL/'node_modules/three/package.json'))['version']=='0.169.0' and json.loads(regular(ROOT/REL/'node_modules/playwright/package.json'))['version']=='1.49.1')
 rows=json.loads(run(['node',str(ROOT/REL/'geometry-check.mjs')]));require(type(rows) is list and len(rows)==2 and {a['profile'] for a in rows}==set(PROFILES))
 for g in rows:
  require(g['frames']==FRAMES and g['contacts']==FRAMES*9 and g['rays']==FRAMES and 0<=g['maxGap']<1e-7 and 0<=g['maxCenterError']<1e-7 and g['minClear']>.65 and g['trackClear']>.65 and g['state_sha256']==next(a['state_sha256'] for a in plan if a['profile']==g['profile']))
 return rows
def prepare(kit,out):
 x,head=identity();src=originals();check_upstream(src,kit=kit);cases=plan_cases();geometry=geometry_cases(cases);out.mkdir(exist_ok=False)
 r=dict(schema=1,id=ID,motor=MOTOR,operacao='render',estado='state_checked',frames=FRAMES,fps=FPS,params=x['data'],origin_sha256=x['data_sha256'],request_sha256=REQUEST_SHA,git_commit=head,proof_only=True,gateway_ready=False,publicacao=False,qa_artistico='PENDENTE',audio='mudo',master=False,render_executado=False,source_pin=PIN,historical_commit=HISTORICAL,historical_run=RUN,historical_artifact=ARTIFACT,source_hashes=SRC_HASHES,cases=cases,selected=cases[0],geometry=geometry)
 (out/'receipt.json').write_bytes(canonical(r));return r
def native_evidence(r):
 require(r['id']==ID and r['motor']==MOTOR and r['estado']=='checked' and r['source_pin']==PIN and r['proof_only'] is True and r['gateway_ready'] is False and r['publicacao'] is False and r['master'] is False and r['render_executado'] is False and r['audio']=='mudo' and r['historical_commit']==HISTORICAL and r['source_hashes']==SRC_HASHES)
 require(len(r['cases'])==2 and {c['profile'] for c in r['cases']}==set(PROFILES) and r['selected'] in r['cases'] and r['selected']['profile']=='ida')
 for c in r['cases']:require(c['unique']==c['reverse']==FRAMES and c['path_samples']>600 and c['supportSamples']==FRAMES*9 and .07<c['minStep']<=c['maxStep']<.3 and c['minClear']>.65 and c['trackClear']>.65)
 require(len(r['geometry'])==2 and {c['profile'] for c in r['geometry']}==set(PROFILES))
 for g in r['geometry']:require(g['frames']==FRAMES and g['contacts']==FRAMES*9 and g['rays']==FRAMES and 0<=g['maxGap']<1e-7 and 0<=g['maxCenterError']<1e-7 and g['minClear']>.65 and g['trackClear']>.65 and g['state_sha256']==next(a['state_sha256'] for a in r['cases'] if a['profile']==g['profile']))
 n=r['native'];require(all(type(n[k]) is int and n[k]==v for k,v in [('frames',FRAMES),('unique',FRAMES),('physical_unique',FRAMES),('exact_rounds',2),('reverse_png',9),('actual_contacts',FRAMES*9),('actual_ray_checks',FRAMES),('controls',9)]))
 require(n['state_sha256']==r['selected']['state_sha256'] and all(type(n[k]) in (int,float) and math.isfinite(n[k]) for k in ('maxGap','maxCenterError','minClear','trackClear','physical_lag15_min')) and 0<=n['maxGap']<1e-7 and 0<=n['maxCenterError']<1e-7 and n['minClear']>.65 and n['trackClear']>.65 and type(n['physical_changed']) is int and FRAMES-10<=n['physical_changed']<=FRAMES-1 and n['physical_lag15_min']>.05)
 for k in ('source_frame_list_sha256','physical_frame_list_sha256','controls_sha256'):require(re.fullmatch('[a-f0-9]{64}',n[k]))
 for k in ('source_hashes','origin_sha256','request_sha256','git_commit'):require(n[k]==r[k])
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--kit',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args();prepare(a.kit,a.out)
if __name__=='__main__':main()
