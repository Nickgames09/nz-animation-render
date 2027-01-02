"""Exact historical /minecraft engine, independent neutral source-only proof."""
from pathlib import Path
import argparse,json,hashlib,os,subprocess,tempfile,re,zipfile,math
ROOT=Path(__file__).resolve().parents[1]
MOTOR='minecraft';FRAMES=540
BRANCH='refs/heads/test/dot-minecraft-construction-standalone-v2-20270102'
ID='unit-minecraft-construction-v2-20270102';REQUEST=Path('geo/proofs/standalone')/(ID+'.json')
REQUEST_SHA='7c8e6d4ab4eaad06ee0000cf27ffffb6b7f24d9a93345166dbdde13271f077e0';REQUEST_BLOB='9c13a7504acb111b2387bb7943d6468caaf89a2e'
HISTORICAL='4d7e0e095a4300b06d2c76610d37764c706b3fa4';RUN=52982166700;ARTIFACT=18337890083
ORIGINAL='c6767f7c6c2d738b70e788ae3c0609ab400b9427';ORIGINAL_RUN=52980872898
PIN='e225238a715e5533c0c8f1579eb159a2b849760a'
REL=Path('engines/standalone/minecraft-construction');PRESETS=('faixa','espelho')
UPSTREAM={'LICENSE':'657b29541a91fe86079cfab018559d1c0bf6595ec30a5383f877f034928b21f7','skills/minecraft/template.html':'3bfde1afadf41af8f4fab3add8a2dd4f3e97e390aa6abc55d654c8618f4a6d3b','skills/minecraft/SKILL.md':'a7a908eb02d505d30ceaf553438cd0c3603254fe71817424c4f94c25ac7a306c','kit/package.json':'8026d2375799b135e87453f6b4e61564b389f9b9cca1cb5d33ec64cf2fb620c6','kit/package-lock.json':'1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f'}
SRC_HASHES={'plan-check.mjs': 'e00b381ddadac6bd4790608a9745e0dc73708972f0ee6bb3a0bd475a9f129cdd', 'scene.html': 'f80c24d437c5f871046f9348e34dc88e9dd7345a1f01647e1eb1b0d65e1c09ea', 'package.json': '8026d2375799b135e87453f6b4e61564b389f9b9cca1cb5d33ec64cf2fb620c6', 'geometry.mjs': '49337088aef76d9d88b94ca068ef4498b5f3bcaa5036f66ee25248ac90f3fbac', 'timeline.mjs': '6762cbabe1759fc46f7c197e916ee1279add2339b8010afd898ee9a28532b5ca', 'native-texture.mjs': '75fabdc36ae2144810c7117e35ada8caad2a43d2dcbfb4ba23f235a33187a018', 'LICENSE-MIT.txt': '657b29541a91fe86079cfab018559d1c0bf6595ec30a5383f877f034928b21f7', 'browser-check.mjs': '6e46c9046511dda3eb620475022a614e69a3e95cec520aaf8cd23227450e06e1', 'package-lock.json': '1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f', 'geometry-check.mjs': '0265e3ede91324b27887d83474b90f4f9784953858a80d95f3080e3f0720daef', 'scene.mjs': '2ede17a3472688955d2c03559e09e6a2cb25c9e2fc464f34ad4c5f52dacdde14', 'control-ray-check.mjs': '1ec3d15fd678aa0616d106276d17dd43e1ea3ea1805e296676f998249bc7ae53'}
DROP_SHA='c976d5644753013172d14c326c0509913a3a22f1dc74dcdf4e34f702f9281175'
def require(ok):
 if not ok:raise ValueError('Standalone Minecraft construction rejected')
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
 p=x['data'];require(type(p) is dict and set(p)=={'style','kind','profile','fps','frames'} and p['style']==MOTOR and p['kind']=='neutral-voxel-construction' and type(p['profile']) is str and p['profile'] in PRESETS and type(p['fps']) is int and p['fps']==60 and type(p['frames']) is int and p['frames']==540 and x['data_sha256']==sha(canonical(p)));return x
def run(args):return subprocess.check_output(args)
def runner_scope():
 require(os.getenv('GITHUB_ACTIONS')=='true' and os.getenv('RUNNER_ENVIRONMENT')=='github-hosted' and os.getenv('RUNNER_OS')=='Linux' and os.getenv('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render' and os.getenv('GITHUB_REF')==BRANCH and os.getenv('GITHUB_RUN_ATTEMPT','1')=='1')
def identity():
 runner_scope();raw=regular(REQUEST);x=decode(raw);head=run(['git','rev-parse','HEAD']).decode().strip();require(re.fullmatch('[a-f0-9]{40}',head) and head==os.getenv('GITHUB_SHA') and sha(raw)==REQUEST_SHA and x['data']['profile']=='faixa')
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
 s=raw['skills/minecraft/template.html'].decode()
 a=s.index('function makeTex(');e=s.index('\n}',a)+2;require(src['native-texture.mjs']==("import * as THREE from 'three';\n"+s[a:e]+"\nexport {makeTex};\n").encode())
 a=s.index('function blockMatrix(');e=s.index('\n}',a)+2;require(sha(s[a:e].encode())==DROP_SHA and b'b.h0*(1-p*p)' in src['timeline.mjs'])
 lock=json.loads(src['package-lock.json']);require(lock['packages']['node_modules/three']['version']=='0.169.0' and lock['packages']['node_modules/playwright']['version']=='1.49.1' and all(v.get('integrity','').startswith('sha512-') for k,v in lock['packages'].items() if k))
def plan_cases():
 cases=json.loads(run(['node',str(ROOT/REL/'plan-check.mjs')]));require(type(cases) is list and len(cases)==2 and {a['profile'] for a in cases}==set(PRESETS))
 for a in cases:require(a['frames']==a['unique']==a['reverse']==540 and a['blocks']==a['settled']==24 and a['contacts']>6000 and a['comparisons']>55000 and a['maxOverlap']==0 and a['minX']>=20 and a['maxX']<=700 and a['minY']>=100 and a['maxY']<=1100 and re.fullmatch('[a-f0-9]{64}',a['state_sha256']))
 return cases
def geometry_cases():
 require(json.loads(regular(ROOT/REL/'node_modules/three/package.json'))['version']=='0.169.0' and json.loads(regular(ROOT/REL/'node_modules/playwright/package.json'))['version']=='1.49.1')
 cases=json.loads(run(['node',str(ROOT/REL/'geometry-check.mjs')]));require(len(cases)==2 and {a['profile'] for a in cases}==set(PRESETS))
 for g in cases:require(g['frames']==540 and g['contacts']>6000 and g['pairs']>55000 and g['maxGap']<1e-7 and g['maxOverlap']<1e-9 and g['minX']>=20 and g['maxX']<=700 and g['minY']>=100 and g['maxY']<=1100)
 return cases
def optical_plan():
 rows=json.loads(run(['node',str(ROOT/REL/'control-ray-check.mjs')]))
 require(type(rows) is list and [r['i'] for r in rows]==[0,36,96,156,216,276,336,396,468,539] and [r['selected'] for r in rows]==[0,1,4,7,10,12,15,18,21,23] and all(r['count']==r['contrasted']==9 for r in rows))
 return rows
def prepare(kit,out):
 x,head=identity();src=originals();check_upstream(src,kit=kit);cases=plan_cases();geometry=geometry_cases();optics=optical_plan();out.mkdir(exist_ok=False)
 r=dict(schema=1,id=ID,motor=MOTOR,operacao='render',estado='state_checked',frames=540,fps=60,params=x['data'],origin_sha256=x['data_sha256'],request_sha256=REQUEST_SHA,git_commit=head,proof_only=True,gateway_ready=False,publicacao=False,qa_artistico='PENDENTE',audio='mudo',master=False,render_executado=False,source_pin=PIN,historical_commit=HISTORICAL,historical_run=RUN,historical_artifact=ARTIFACT,original_commit=ORIGINAL,original_run=ORIGINAL_RUN,source_hashes=SRC_HASHES,cases=cases,selected=cases[0],geometry=geometry,optical_plan=optics)
 (out/'receipt.json').write_bytes(canonical(r));return r
def native_evidence(r):
 require(r['id']==ID and r['motor']==MOTOR and r['estado']=='checked' and r['source_pin']==PIN and r['proof_only'] is True and r['gateway_ready'] is False and r['publicacao'] is False and r['master'] is False and r['render_executado'] is False and r['audio']=='mudo' and r['historical_commit']==HISTORICAL and r['source_hashes']==SRC_HASHES)
 require(len(r['cases'])==2 and {c['profile'] for c in r['cases']}==set(PRESETS) and r['selected'] in r['cases'] and r['selected']['profile']=='faixa')
 for c in r['cases']:require(c['frames']==c['unique']==c['reverse']==540 and c['blocks']==c['settled']==24 and c['contacts']>6000 and c['comparisons']>55000 and c['maxOverlap']==0)
 require(len(r['geometry'])==2 and {c['profile'] for c in r['geometry']}==set(PRESETS))
 for g in r['geometry']:require(g['frames']==540 and g['contacts']>6000 and g['pairs']>55000 and 0<=g['maxGap']<1e-7 and 0<=g['maxOverlap']<1e-9 and g['minX']>=20 and g['maxX']<=700 and g['minY']>=100 and g['maxY']<=1100)
 require(r['optical_plan']==optical_plan())
 n=r['native'];require(all(type(n[k]) is int and n[k]==v for k,v in [('frames',540),('unique',540),('physical_unique',540),('exact_rounds',2),('reverse_rgba',10),('historical_offgrid_seek',4),('actual_ray_checks',540),('controls',10),('material_footprints',10),('settled',24)]))
 require(n['state_sha256']==r['selected']['state_sha256'] and 0<=n['maxGap']<1e-7 and 0<=n['maxOverlap']<1e-9 and n['contacts']>6000 and n['physical_changed']>=530 and n['physical_lag30_min']>.05)
 for k in ('source_frame_list_sha256','physical_frame_list_sha256','controls_sha256'):require(re.fullmatch('[a-f0-9]{64}',n[k]))
 for k in ('source_hashes','origin_sha256','request_sha256','git_commit'):require(n[k]==r[k])
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--kit',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args();prepare(a.kit,a.out)
if __name__=='__main__':main()
