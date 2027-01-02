"""Exact historical minimalistic-graphics SVG/GSAP independent neutral proof."""
from pathlib import Path
import argparse,json,hashlib,os,subprocess,tempfile,re,zipfile,math
ROOT=Path(__file__).resolve().parents[1]
MOTOR='minimalistic-graphics';FRAMES=360
BRANCH='refs/heads/test/dot-minimalistic-calibration-standalone-20270102'
ID='unit-minimalistic-calibration-20270102';REQUEST=Path('geo/proofs/standalone')/(ID+'.json')
REQUEST_SHA='b6091f40a874944cd1c55f9720bf52b2b2e04518f30f16669fb942aed3584961';REQUEST_BLOB='a88e7cf4c6b93524ca857fbb2731376f46ccb695'
HISTORICAL='8999ce12ecf409a18d71109dddc4636309fa00f7';RUN=52982000819;ARTIFACT=18335539807
GSAP_URL='https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js';GSAP_SHA='28033e449a31ebcc396e5be8b13b63152bf03094288fb5867034321927bce087'
PIN='e225238a715e5533c0c8f1579eb159a2b849760a'
REL=Path('engines/standalone/minimalistic-calibration');PRESETS=('direita','esquerda')
UPSTREAM={'LICENSE':'657b29541a91fe86079cfab018559d1c0bf6595ec30a5383f877f034928b21f7','skills/minimalistic-graphics/template.html':'24edece1fe079f4220683d1be398d61157490275b8c6e1adad9d6a247a62c63c','skills/minimalistic-graphics/SKILL.md':'3575fb5c19edca96c1978bebf86f837b4d29e734e63517faa0aa9653a468f73d','kit/package.json':'8026d2375799b135e87453f6b4e61564b389f9b9cca1cb5d33ec64cf2fb620c6','kit/package-lock.json':'1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f'}
SRC_HASHES={'plan-check.mjs': 'ed93fd3fc31b291089dcc88428408de186492247e23e68b22d9048c297854559', 'scene.html': 'd853fee3a2f046de9134b1c2be4e8f060b174f6bd17a5e56d938947fda6f5ffa', 'package.json': '8026d2375799b135e87453f6b4e61564b389f9b9cca1cb5d33ec64cf2fb620c6', 'timeline.mjs': '6f9d7cf6d475fc3f2fb1c5fd4d49e922b7fa1f6b5a8b02a21ce441e8fafa6d42', 'LICENSE-MIT.txt': '657b29541a91fe86079cfab018559d1c0bf6595ec30a5383f877f034928b21f7', 'browser-check.mjs': '19bbcd15ee0432f75d89b9dae442d02127b85c66e6a67fe4b53efaeb976a831a', 'package-lock.json': '1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f', 'scene.mjs': 'b64e3b2474196447d0f4b335e7494715de8fbf3deb557d7792ebb908c71d796f'}
def require(ok):
 if not ok:raise ValueError('Standalone Minimalistic calibration rejected')
def sha(b):return hashlib.sha256(b).hexdigest()
def canonical(x):return (json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n').encode()
def unique(pairs):
 d={}
 for k,v in pairs:require(k not in d);d[k]=v
 return d
def regular(p):
 require(p.is_file() and not p.is_symlink() and p.resolve()==p.absolute());return p.read_bytes()
def decode(raw):
 require(type(raw) is bytes and 0<len(raw)<4096);x=json.loads(raw,object_pairs_hook=unique,parse_constant=lambda _:require(False))
 require(type(x) is dict and set(x)=={'schema','id','data','data_sha256','publication'} and type(x['schema']) is int and x['schema']==1 and x['id']==ID and x['publication'] is False)
 p=x['data'];require(type(p) is dict and set(p)=={'style','kind','profile','fps','frames'} and p['style']==MOTOR and p['kind']=='neutral-rigid-link-calibration' and type(p['profile']) is str and p['profile'] in PRESETS and type(p['fps']) is int and p['fps']==60 and type(p['frames']) is int and p['frames']==360 and x['data_sha256']==sha(canonical(p)));return x
def run(args):return subprocess.check_output(args)
def runner_scope():
 require(os.getenv('GITHUB_ACTIONS')=='true' and os.getenv('RUNNER_ENVIRONMENT')=='github-hosted' and os.getenv('RUNNER_OS')=='Linux' and os.getenv('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render' and os.getenv('GITHUB_REF')==BRANCH and os.getenv('GITHUB_RUN_ATTEMPT','1')=='1')
def identity():
 runner_scope();raw=regular(REQUEST);x=decode(raw);head=run(['git','rev-parse','HEAD']).decode().strip();require(re.fullmatch('[a-f0-9]{40}',head) and head==os.getenv('GITHUB_SHA') and sha(raw)==REQUEST_SHA and x['data']['profile']=='direita')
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
 native=raw['skills/minimalistic-graphics/template.html'].decode();scene=src['scene.mjs'].decode()
 for anchor in ("const NS = 'http://www.w3.org/2000/svg';","const gsap = window.gsap;","const tl = gsap.timeline({ paused: true });"):require(anchor in native and anchor in scene)
 require('window.__timelines["main"] = tl;' in native and 'window.__timelines.main=tl' in scene and all(v not in scene for v in ('SPEC.steps','mil passos','orbit','sparks')))
 lock=json.loads(src['package-lock.json']);require(lock['packages']['node_modules/playwright']['version']=='1.49.1' and all(v.get('integrity','').startswith('sha512-') for k,v in lock['packages'].items() if k))
def plan_cases():
 cases=json.loads(run(['node',str(ROOT/REL/'plan-check.mjs')]));require(type(cases) is list and len(cases)==2 and {a['profile'] for a in cases}==set(PRESETS))
 for a in cases:require(a['unique']==a['reverse']==360 and a['contacts']==1440 and a['maxError']<1e-7 and a['maxContact']<1e-7 and a['minClear']>140 and 1<a['minStep']<=a['maxStep']<2 and re.fullmatch('[a-f0-9]{64}',a['state_sha256']))
 return cases
def stage_gsap():
 # Historical already-audited runtime fetched only on isolated runner; never redistributed.
 runner_scope();import urllib.request
 with urllib.request.urlopen(GSAP_URL,timeout=30) as f:b=f.read(2000001)
 require(len(b)<2000000 and sha(b)==GSAP_SHA);d=ROOT/REL/'vendor';d.mkdir(exist_ok=False);(d/'gsap.min.js').write_bytes(b)
def prepare(kit,out):
 x,head=identity();src=originals();check_upstream(src,kit=kit);cases=plan_cases()
 require(json.loads(regular(ROOT/REL/'node_modules/playwright/package.json'))['version']=='1.49.1')
 stage_gsap();out.mkdir(exist_ok=False)
 r=dict(schema=1,id=ID,motor=MOTOR,operacao='render',estado='state_checked',frames=360,fps=60,params=x['data'],origin_sha256=x['data_sha256'],request_sha256=REQUEST_SHA,git_commit=head,proof_only=True,gateway_ready=False,publicacao=False,qa_artistico='PENDENTE',audio='mudo',master=False,render_executado=False,source_pin=PIN,historical_commit=HISTORICAL,historical_run=RUN,historical_artifact=ARTIFACT,gsap_sha256=GSAP_SHA,source_hashes=SRC_HASHES,cases=cases,selected=cases[0])
 (out/'receipt.json').write_bytes(canonical(r));return r
def native_evidence(r):
 require(r['id']==ID and r['motor']==MOTOR and r['estado']=='checked' and r['source_pin']==PIN and r['proof_only'] is True and r['gateway_ready'] is False and r['publicacao'] is False and r['master'] is False and r['render_executado'] is False and r['audio']=='mudo' and r['historical_commit']==HISTORICAL and r['source_hashes']==SRC_HASHES and r['gsap_sha256']==GSAP_SHA)
 require(len(r['cases'])==2 and {c['profile'] for c in r['cases']}==set(PRESETS) and r['selected'] in r['cases'] and r['selected']['profile']=='direita')
 for c in r['cases']:require(c['unique']==c['reverse']==360 and c['contacts']==1440 and c['maxError']<1e-7 and c['maxContact']<1e-7 and c['minClear']>140 and 1<c['minStep']<=c['maxStep']<2)
 n=r['native'];require(all(type(n[k]) is int and n[k]==v for k,v in [('frames',360),('unique',360),('physical_unique',360),('exact_rounds',2),('reverse_png',10),('actual_contacts',1440),('controls',10)]))
 require(n['state_sha256']==r['selected']['state_sha256'] and all(type(n[k]) in (int,float) and math.isfinite(n[k]) for k in ('maxError','maxContact','maxJointGap','maxExpectedGap','physical_lag30_min')) and 0<=n['maxError']<1e-7 and 0<=n['maxContact']<1e-7 and 0<=n['maxJointGap']<1e-7 and 0<=n['maxExpectedGap']<1e-7 and type(n['physical_changed']) is int and n['physical_changed']>=350 and n['physical_lag30_min']>.05)
 for k in ('source_frame_list_sha256','physical_frame_list_sha256','controls_sha256'):require(re.fullmatch('[a-f0-9]{64}',n[k]))
 for k in ('source_hashes','origin_sha256','request_sha256','git_commit','gsap_sha256'):require(n[k]==r[k])
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--kit',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args();prepare(a.kit,a.out)
if __name__=='__main__':main()
