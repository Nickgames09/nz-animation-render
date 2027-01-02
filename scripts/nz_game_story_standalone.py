"""Standalone exact native Game Story Shorts proof. Not a general gateway route."""
from pathlib import Path
import argparse,json,hashlib,os,subprocess,tempfile,re,zipfile,math
from nz_bar_race_fixture import ROOT,PIN,LOCK as BAR_LOCK,verify_pinned_kit,materialize_kit
MOTOR='reel-skills-game-story-shorts';FRAMES=540
BRANCH='refs/heads/test/dot-game-story-shorts-calibration-20270102'
ID='unit-game-story-shorts-calibration-20270102'
REQUEST=Path('geo/proofs/standalone')/(ID+'.json')
REQUEST_SHA='2b0cc426068a9cd550d660a05d7e0b987cfddcad8d1b6874e0a740d961bf91db'
REQUEST_BLOB='b1b95ee9256393be5e9278e4105ed520a383d53a'
HISTORICAL='bcfc5efac165bb9e5ea2bfa414138d223ce3627b';RUN=53023041971;ARTIFACT=18353806535
HISTORICAL_SOURCE='8c2531471d89f4c0549f6382139a532a7654e40256de363620d2360893d7c664'
STYLE='styles/game-and-retro/game-story-shorts/'
UPSTREAM_SHA='feb1b30c8c95825d04f6c224b6f205d7afa491dc0598539637ab0847f93df4b1'
HELPERS_SHA='d42ab2ec96a4f1eaa1fa1d56ea0b81a55591bf3d33a5bd8b75c7381092afaf5e'
REL=Path('engines/reel/game-story-shorts-calibration')
LOCK={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
LOCK.update({STYLE+'story.js':UPSTREAM_SHA,STYLE+'SKILL.md':'18b9b61810682867a786335383af4cfe5149a9e772e4d7beba37efae64d0d8b0','kit/story-3d.js':'e70049d840bf8e20c7ea8ad068512bc236e48546922b48de5d45665eed255577','kit/vendor/three.min.js':'170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa'})
SRC_HASHES={'geometry.cjs': '16781ea3f98cb31b8b4134d6a5a7577a951a97db5ee0e88b4c2c537b4c5e572c', 'helpers.js': 'd42ab2ec96a4f1eaa1fa1d56ea0b81a55591bf3d33a5bd8b75c7381092afaf5e', 'scene.js': 'ae83d56da45bade9457137fb830a9dc7b3dd554d3567a30a634dd769f1bf22a0', 'check.cjs': '0ee723042313d55b2eb25880bce7c1c76393328447b696867e1a931b1b54e34c', 'LICENSE-MIT.txt': 'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79', 'geometry-check.cjs': '11fe152b175c742bb59f257707bf74f128b536f9300979901b05702fc1d09e94', 'timeline.cjs': 'b20c2282d902c64b830f9bdc5015f41b350f1584fbd2f22df6002ba652e4dce0'}
PRESETS=('avanco','retorno')
def require(ok):
 if not ok:raise ValueError('Standalone Game Story calibration rejected')
def sha(b):return hashlib.sha256(b).hexdigest()
def canonical(x):return (json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n').encode()
def unique(pairs):
 d={}
 for k,v in pairs:require(k not in d);d[k]=v
 return d
def regular(p):
 require(p.is_file() and not p.is_symlink() and p.resolve()==p.absolute());return p.read_bytes()
def decode(raw):
 require(type(raw) is bytes and 0<len(raw)<4096)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=lambda _:require(False))
 require(type(x) is dict and set(x)=={'schema','id','data','data_sha256','publication'} and type(x['schema']) is int and x['schema']==1 and x['id']==ID and x['publication'] is False)
 p=x['data'];require(type(p) is dict and set(p)=={'style','kind','profile','fps','frames'} and p['style']==MOTOR and p['kind']=='neutral-mechanical-proof' and type(p['profile']) is str and p['profile'] in PRESETS and type(p['fps']) is int and p['fps']==60 and type(p['frames']) is int and p['frames']==540 and x['data_sha256']==sha(canonical(p)))
 return x
def runner_scope():
 require(os.getenv('GITHUB_ACTIONS')=='true' and os.getenv('RUNNER_ENVIRONMENT')=='github-hosted' and os.getenv('RUNNER_OS')=='Linux' and os.getenv('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render' and os.getenv('GITHUB_REF')==BRANCH and os.getenv('GITHUB_RUN_ATTEMPT','1')=='1')
def run(args):return subprocess.check_output(args)
def identity():
 runner_scope();raw=regular(REQUEST);x=decode(raw);head=run(['git','rev-parse','HEAD']).decode().strip()
 require(re.fullmatch('[a-f0-9]{40}',head) and head==os.getenv('GITHUB_SHA') and sha(raw)==REQUEST_SHA and x['data']['profile']=='avanco')
 require(run(['git','rev-parse','HEAD:'+str(REQUEST)]).decode().strip()==REQUEST_BLOB)
 prev=run(['git','rev-parse','HEAD^']).decode().strip();require(prev==os.getenv('PREVIOUS') and run(['git','diff','--name-status','--no-renames',prev,head]).decode().strip()=='A\t'+str(REQUEST))
 return x,head
def originals(root=ROOT):
 out={}
 for n,h in SRC_HASHES.items():
  v=regular(root/REL/n);require(sha(v)==h);out[n]=v
 return out
def compile_source(src):
 require(set(src)==set(SRC_HASHES) and all(sha(src[n])==h for n,h in SRC_HASHES.items()))
 t=src['timeline.cjs'];g=src['geometry.cjs'];s=src['scene.js'];h=src['helpers.js']
 require(t.count(b'module.exports={state,N,FPS,profiles};')==1 and g.count(b'module.exports={construct,pose,audit};')==1 and s.count(b'// PINNED_GAME_HELPERS')==1)
 code=b'const P=(()=>{\n'+t.replace(b'module.exports={state,N,FPS,profiles};',b'return {state,N,FPS,profiles};')+b'\n})();\nconst G=(()=>{\n'+g.replace(b'module.exports={construct,pose,audit};',b'return {construct,pose,audit};')+b'\n})();\n(()=>{\n'+s.replace(b'// PINNED_GAME_HELPERS',h)+b'\n})();\n'
 require(code.count(b'RS.define(')==1 and all(v not in code.lower() for v in (b'avatar',b'crystal',b'cristal',b'gems',b'gate',b'garden',b'quest',b'music:',b'hair')))
 return code
def brief(x):
 return {'id':'calibracao-mecanica','title':'Calibracao Mecanica','size':[720,1280],'fps':60,'beats':[{'id':str(i),'seconds':3,'line':'','words':[]} for i in range(3)],'calibration':x['data']}
def source_check(src,kit=None,archive=None):
 require(bool(kit)!=bool(archive))
 native=verify_pinned_kit(kit,archive,LOCK,PIN,STYLE+'story.js').encode()
 l=next(l for l in native.decode().splitlines() if l.startswith('  const pix =')).encode();require(l==src['helpers.js'] and sha(l)==HELPERS_SHA)
 with tempfile.TemporaryDirectory() as td:
  t=Path(td);three=t/'three.js'
  if kit:b=(kit/'kit/vendor/three.min.js').read_bytes()
  else:
   with zipfile.ZipFile(archive) as z:b=z.read('source/reel-skills/kit/vendor/three.min.js')
  require(sha(b)==LOCK['kit/vendor/three.min.js']);three.write_bytes(b)
  for n in ('timeline.cjs','geometry.cjs'):(t/n).write_bytes(src[n])
  cases=[]
  for p in PRESETS:
   c=json.loads(run(['node',str(ROOT/REL/'check.cjs'),str(t/'timeline.cjs'),p]));require(c['unique']==c['reverse']==540 and 0<c['minStep']<=c['maxStep']<.02);cases.append({'profile':p,**c})
  g=json.loads(run(['node',str(ROOT/REL/'geometry-check.cjs'),str(three),str(t/'timeline.cjs'),str(t/'geometry.cjs')]))
  require(g['contacts']==5400 and g['rays']==1080 and g['maxGap']<1e-7 and g['minClear']>=.12 and g['minWidth']>200)
 return cases,g
def prepare(kit,out):
 x,head=identity();src=originals();cases,g=source_check(src,kit=kit);story=compile_source(src);b=canonical(brief(x));out.mkdir(exist_ok=False);materialize_kit(kit,story,b)
 r=dict(schema=1,id=ID,motor=MOTOR,operacao='render',estado='state_checked',frames=540,fps=60,params=x['data'],origin_sha256=x['data_sha256'],request_sha256=REQUEST_SHA,git_commit=head,proof_only=True,gateway_ready=False,publicacao=False,qa_artistico='PENDENTE',audio='mudo',master=False,render_executado=False,source_pin=PIN,historical_commit=HISTORICAL,historical_run=RUN,historical_artifact=ARTIFACT,historical_source_sha256=HISTORICAL_SOURCE,source_sha256=sha(story),brief_sha256=sha(b),index_sha256=sha(regular(kit/'nz/index.html')),runtime_brief_sha256=sha(regular(kit/'nz/brief.js')),source_hashes=SRC_HASHES,cases=cases,selected=cases[0],geometry=g)
 (out/'receipt.json').write_bytes(canonical(r));return r
def native_evidence(r):
 require(r['id']==ID and r['motor']==MOTOR and r['estado']=='checked' and r['source_pin']==PIN and r['proof_only'] is True and r['gateway_ready'] is False and r['publicacao'] is False and r['master'] is False and r['render_executado'] is False and r['audio']=='mudo' and r['historical_commit']==HISTORICAL and r['source_hashes']==SRC_HASHES)
 for c in r['cases']:require(c['unique']==c['reverse']==540 and 0<c['minStep']<=c['maxStep']<.02)
 require(len(r['cases'])==2 and {c['profile'] for c in r['cases']}==set(PRESETS) and r['selected'] in r['cases'] and r['selected']['profile']=='avanco')
 g=r['geometry'];require(g['contacts']==5400 and g['rays']==1080 and g['maxGap']<1e-7 and g['minClear']>=.12 and g['minWidth']>200)
 n=r['native'];require(all(type(n[k]) is int and n[k]==v for k,v in [('frames',540),('unique',540),('physical_unique',540),('exact_rounds',2),('reverse_rgba',10),('reverse_physical',10),('contacts',2700),('rays',540),('controls',10)]))
 require(n['state_sha256']==r['selected']['state_sha256'] and all(type(n[k]) in (int,float) and math.isfinite(n[k]) for k in ('maxGap','minClear','minWidth','physical_lag30_min')) and 0<=n['maxGap']<1e-7 and n['minClear']>=.12 and n['minWidth']>200 and type(n['physical_changed']) is int and 530<=n['physical_changed']<=539 and n['physical_lag30_min']>.05)
 require([s['f'] for s in n['luma']]==[0,66,114,147,204,270,315,390,480,539] and all(s['mean']>=40 and s['span']>=60 and s['bright']>=.4 for s in n['luma']))
 for k in ('source_frame_list_sha256','physical_frame_list_sha256','controls_sha256'):require(re.fullmatch('[a-f0-9]{64}',n[k]))
 for k in ('source_sha256','brief_sha256','index_sha256','runtime_brief_sha256','origin_sha256','request_sha256','git_commit'):require(n[k]==r[k])
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--kit',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args();prepare(a.kit,a.out)
if __name__=='__main__':main()
