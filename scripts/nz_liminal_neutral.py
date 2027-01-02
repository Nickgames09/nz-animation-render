"""Isolated source-only native Reel liminal geometry proof. No production route."""
import argparse,hashlib,json,os,re,subprocess
from pathlib import Path
BASE='8d34b029fc20ccd73054a92245d8fb937dee065c'
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079'
BRANCH='test/dot-liminal-office-proof-20270102'
INBOX='geo/gateway/inbox/unit-liminal-office-proof-20270102.json'
ROOT=Path(__file__).resolve().parents[1]
REL=Path('engines/reel/liminal-neutral-proof')
OUT=ROOT/'liminal-out';KIT=ROOT/'liminal-kit';NATIVE=ROOT/'liminal-native-out'
CONFIG=dict(profile='depth-panel-v1',fps=60,duration=9)
APPROVED=dict(schema=1,id='unit-liminal-neutral-proof-20270102',motor='reel-skills-liminal-horror',modo='prova',destino='github-public-review',operacao='render',**CONFIG)
BLOBS={'LICENSE':'bb58862b3ee49d80d51ec8b054cbd23a9f619087','template/index.html':'cbcd65caa883ccfa2a8215367b5db55f87a49d6b','kit/story-kit.js':'46bb1c28b030a2e64519baba570974a88b7042e7','kit/story-3d.js':'2c35d4b6061f38d81a1704509665f60f4633750f','kit/vendor/three.min.js':'0c2f4ba351000d47f413873d8bb9c1a2f18cb37a','kit/pixel-font.js':'10558fdeb0cfb47fcc0f10c37a98a02c169dea6a','scripts/render-video.mjs':'14b01c163a99912c4505077111ae2cd9b60a2195','scripts/lib/chrome.mjs':'e806c0ce46ae2369a84ec72d1ebbbcb3d60336d4','scripts/lib/encode.mjs':'d9cb586e9af74da5a0b3cd51d6fc2fb88bb9f141','scripts/lib/sfx.mjs':'e4ca736af02157f17ebdb0f2993eb15b9fa81c37'}
SOURCES=('LICENSE','r3-builders.js','candidate.js','scene-adapter.js','seek.js','preflight.cjs')
BROAD=('.github/workflows/nz-geo-gateway.yml','.github/workflows/nz-geo-gateway-unified.yml')
def need(x,msg='closed proof rejected'):
 if not x:raise ValueError(msg)
def canonical(q):return (json.dumps(q,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def sha(b):return hashlib.sha256(b).hexdigest()
def blob(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def pairs(x):
 q={}
 for k,v in x:need(k not in q,'duplicate key');q[k]=v
 return q
def request(raw):
 need(type(raw)is bytes and 0<len(raw)<=8192);x=json.loads(raw,object_pairs_hook=pairs,parse_constant=lambda _:need(False));need(type(x)is dict and canonical(x)==canonical(APPROVED),'exact neutral request only');return x
def files():
 p=ROOT/REL;result={}
 for k in SOURCES:
  f=p/k;need(f.is_file() and not f.is_symlink());result[k]=sha(f.read_bytes())
 return result
def stage_source(x):
 request(canonical(x));return dict(motor=APPROVED['motor'],state='source_only',proof_only=True,can_export=False,publicacao=False,render_executado=False,qa_tecnico='PENDENTE',qa_artistico='PENDENTE',audio='mudo',fps=60,frames=540,duration=9,source_pin=PIN,base=BASE,request_sha256=sha(canonical(x)),source_hashes=files())
def git(*a):return subprocess.check_output(['git','-C',str(ROOT),*a],text=True).strip()
def runner_identity():
 req={'GITHUB_ACTIONS':'true','RUNNER_ENVIRONMENT':'github-hosted','RUNNER_OS':'Linux','GITHUB_REPOSITORY':'Nickgames09/nz-animation-render','GITHUB_REF':'refs/heads/'+BRANCH,'GITHUB_JOB':'proof','GITHUB_RUN_ATTEMPT':'1','GITHUB_EVENT_NAME':'push'}
 need(all(os.environ.get(k)==v for k,v in req.items()),'official isolated hosted proof only')
 head=git('rev-parse','HEAD');need(head==os.environ.get('GITHUB_SHA'));line=git('rev-list','--parents','-n','1',head).split();need(len(line)==2 and line[1]==os.environ.get('PREVIOUS'))
 need(git('diff-tree','--no-commit-id','--name-status','-r',head)=='A\t'+INBOX,'sole added exact request')
 need(git('rev-parse','HEAD~2')==BASE,'exact clean42 prep ancestor')
 for p in BROAD:need(git('rev-parse',BASE+':'+p)==git('rev-parse',head+':'+p),'broad control mutated '+p)
 f=ROOT/INBOX;need(f.is_file() and not f.is_symlink());raw=f.read_bytes();import nz_liminal_fixture as L;need(raw==L.canonical(L.approved_envelope()),'exact canonical envelope2 proof')
 return dict(commit=head,previous=line[1],branch=BRANCH,run=os.environ.get('GITHUB_RUN_ID'),raw_sha256=sha(raw))
def replace(s,a,b):
 need(s.count(a)==1,'native renderer anchor');return s.replace(a,b,1)
def renderer(src):
 need(blob(src)==BLOBS['scripts/render-video.mjs'],'renderer pin');s=src.decode()
 s=replace(s,"import { mkdirSync, writeFileSync } from 'node:fs';","import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';\nimport {createHash} from 'node:crypto';")
 s=replace(s,"  if (opt('--eval')) console.log(JSON.stringify(await tab.evaluate(opt('--eval'))));",'''  if(has('--nz-neutral-capture')){
    if(fps!==60||duration!==9||fmt!=='jpeg'||!meta.canvas||meta.cues.length!==0||!has('--no-audio'))throw Error('closed capture');
    const dir=resolve('liminal-native-out'),h=b=>createHash('sha256').update(b).digest('hex');mkdirSync(dir);mkdirSync(join(dir,'frames'));
    const revision=await tab.evaluate('THREE.REVISION');if(revision!=='160')throw Error('Three revision');
    const seek=await tab.evaluate(readFileSync('engines/reel/liminal-neutral-proof/seek.js','utf8'));
    const hashes=[],states=[];for(let i=0;i<540;i++){
      const b=await frame(i/fps);if(!Buffer.isBuffer(b)||b.length<=1000)throw Error('JPEG source');
      const st=await tab.evaluate(`(()=>{const a=NZ_LIMINAL_RUNTIME.state(),b=NZ_LIMINAL.state(NZ_LIMINAL.compile(NZ_REQUEST),${i});if(JSON.stringify(a)!==JSON.stringify(b))throw Error('actual state');return JSON.stringify([a,NZ_LIMINAL_RUNTIME.projection()])})()`);
      states.push(st);hashes.push(h(b));writeFileSync(join(dir,'frames','f'+String(i).padStart(4,'0')+'.jpg'),b,{flag:'wx'});
    }
    if(new Set(hashes).size!==540||new Set(states).size!==540)throw Error('source duplicates');
    writeFileSync(join(dir,'native.json'),JSON.stringify({revision,seek,unique:540,hashes,state_sha256:h(states.join('\\n')),actual_state_checks:540},null,2));
  } else if (opt('--eval')) console.log(JSON.stringify(await tab.evaluate(opt('--eval'))));''')
 return s.encode()
def verify_kit():
 need(subprocess.check_output(['git','-C',str(KIT),'rev-parse','HEAD'],text=True).strip()==PIN)
 for k,h in BLOBS.items():
  f=KIT/k;need(f.is_file() and not f.is_symlink() and blob(f.read_bytes())==h,'kit '+k)
def story_source():
 src=ROOT/REL
 return b"function loadCandidate(){\n"+b"\n".join((src/k).read_bytes() for k in ("r3-builders.js","candidate.js"))+b"\n}\n"+(src/"scene-adapter.js").read_bytes()
def prepare():
 identity=runner_identity();import nz_liminal_fixture as L;g=json.loads((ROOT/'gateway-out/receipt.json').read_bytes());need(L.authorize_dispatch(g)==identity);verify_kit();need({str(p.relative_to(KIT)) for p in KIT.rglob('*') if p.is_file() and '.git' not in p.relative_to(KIT).parts}==set(BLOBS))
 src=ROOT/REL;need((src/'LICENSE').read_bytes()==(KIT/'LICENSE').read_bytes())
 r=stage_source(APPROVED);r['identity']=identity;r['envelope_sha256']=g['envelope_sha256'];r['internal_calibration_request_sha256']=r.pop('request_sha256');r['request_sha256']=identity['raw_sha256']
 OUT.mkdir();dest=KIT/'nz';dest.mkdir()
 b=dict(title='Calibração de profundidade',size=[720,1280],duration=9,fps=60,beats=[dict(id='fase-'+str(i),seconds=3,line='',words=[]) for i in range(3)])
 data={'index.html':(KIT/'template/index.html').read_bytes(),'brief.js':b'globalThis.STORY='+canonical(b).rstrip()+b';\nglobalThis.NZ_REQUEST='+canonical(CONFIG).rstrip()+b';\n','story.js':story_source()}
 for k,v in data.items():(dest/k).write_bytes(v)
 code=renderer((KIT/'scripts/render-video.mjs').read_bytes());(KIT/'scripts/nz-liminal-neutral-native.mjs').write_bytes(code)
 r['stage_hashes']={k:sha(v) for k,v in data.items()};r['runtime_sha256']=sha(code)
 (OUT/'receipt.json').write_bytes(canonical(r))
def native_evidence(n):
 need(type(n)is dict and n.get('revision')=='160' and n.get('unique')==n.get('actual_state_checks')==540)
 hs=n.get('hashes',[]);need(len(hs)==len(set(hs))==540 and all(type(h)is str and re.fullmatch('[0-9a-f]{64}',h) for h in hs));need(re.fullmatch('[0-9a-f]{64}',n.get('state_sha256','')))
 s=n.get('seek',{});need(s.get('unique_seeks')==s.get('exact_same_context_rgba')==s.get('exact_roi')==10 and s.get('prewarm')==20)
 p=s.get('physical',{});need(p.get('frames')==p.get('reverse')==p.get('unique')==540 and p.get('minVisible',0)>=3 and p.get('occlusionFrames',0)>=100 and 0<=p.get('contactGap',1)<=1e-7 and p.get('wallCollisions')==0 and p.get('depthRange',0)>8 and 0<p.get('maxCameraStep',1)<.05 and 0<p.get('maxPanelStep',1)<.01)
 return sha('\n'.join(hs).encode())
def finish():
 identity=runner_identity();verify_kit();r=json.loads((OUT/'receipt.json').read_bytes());need(r['identity']==identity and r['source_hashes']==files())
 for k,h in r['stage_hashes'].items():need(sha((KIT/'nz'/k).read_bytes())==h)
 need(sha((KIT/'scripts/nz-liminal-neutral-native.mjs').read_bytes())==r['runtime_sha256'])
 n=json.loads((NATIVE/'native.json').read_bytes());digest=native_evidence(n)
 fs=sorted((NATIVE/'frames').iterdir());need([p.name for p in fs]==[f'f{i:04d}.jpg' for i in range(540)] and all(p.is_file() and not p.is_symlink() for p in fs));need([sha(p.read_bytes()) for p in fs]==n['hashes'])
 q=json.loads((OUT/'source-geometry.json').read_bytes());b=n['seek']['physical'];need(set(q)==set(b) and all(type(b[k]) in (int,float) and (q[k]==b[k] if k in ('frames','reverse','unique','wallCollisions','occlusionFrames','minVisible') else abs(q[k]-b[k])<=1e-7*max(1,abs(q[k]))) for k in q),'same pinned geometry checks')
 r.update(state='native_checked_no_export',native=n,source_frame_list_sha256=digest)
 (OUT/'receipt.json').write_bytes(canonical(r))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('op',choices=('prepare','finish','request'));a=p.parse_args()
 if a.op=='request':print(canonical(APPROVED).decode(),end='')
 else:{'prepare':prepare,'finish':finish}[a.op]()
