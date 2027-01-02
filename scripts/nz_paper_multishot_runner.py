"""Restricted proof runner authorization. Source-only adapter never exports."""
import json,os,sys,subprocess,hashlib,math,shutil,re
from pathlib import Path
import nz_paper_multishot_fixture as f
ROOT=f.REPO;ENGINE=ROOT/f.REL;OUT=ROOT/'gateway-out';STAGE=ROOT/'paper-multishot-stage';KIT=ROOT/'paper-multishot-kit'
BRANCH='test/dot-paper-multishot-proof-20270102';ID='unit-paper-multishot-proof-20270102';SLUG='paper-multishot-neutral-a';N=1800
CTX=b"""(function(){const native=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,opts){const r=native.call(this,type,type==='2d'?{...(opts||{}),willReadFrequently:true}:opts);if(type==='2d'&&!r)throw Error('native Canvas unavailable');return r;};})();\n"""
def read(p):
 f.need(p.is_file() and not p.is_symlink());return p.read_bytes()
def identity():
 f.need(os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('RUNNER_ENVIRONMENT')=='github-hosted' and os.environ.get('RUNNER_OS')=='Linux' and os.environ.get('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render' and os.environ.get('GITHUB_RUN_ATTEMPT','1')=='1' and os.environ.get('GITHUB_REF_NAME')==BRANCH and os.environ.get('GITHUB_JOB')=='proof','isolated official hosted proof only')
 f.need(os.environ.get('GITHUB_WORKSPACE')==str(ROOT.resolve()) and re.fullmatch(r'[0-9]+',os.environ.get('GITHUB_RUN_ID','')) and re.fullmatch(r'[a-f0-9]{40}',os.environ.get('GITHUB_SHA','')))
 f.need(subprocess.check_output(['git','-C',str(ROOT),'rev-parse','HEAD'],text=True).strip()==os.environ['GITHUB_SHA'])
 return {'run_id':os.environ['GITHUB_RUN_ID'],'job':os.environ['GITHUB_JOB'],'attempt':1,'git_commit':os.environ['GITHUB_SHA'],'branch':BRANCH}
def approved_request():
 x=f.sample('a','render');x['pedido']['id']=ID;x['pedido']['peca']=SLUG;return x
def expected_state(r,b):
 x=json.loads(b['envelope.json']);piece=x['peca'];expected=[]
 for j,s in enumerate(piece['planos']):
  for i in range(s['frames']*2):expected.append({'plan':s['id'],'poses':f.pose_at(piece,j,i/2)})
 q=json.loads(subprocess.check_output(['node',str(ENGINE/'check-state.cjs')],input=json.dumps({'source':b['story.js'].decode(),'brief':json.loads(b['brief.json']),'expected':expected}),text=True,timeout=30))
 f.need(q['samples']==q['reverse']==2*N and q['analytic_pose_unique']==N and q['max_error']<1e-8 and q['pixel_qa'] is False)
 return q
def stage_receipt(r):
 ident=identity();x=f.decode(read(STAGE/'envelope.json'));f.need(x==approved_request(),'only approved neutral calibration A; arbitrary full episode forbidden')
 expected,b=f.prepare(x,ENGINE);expected['stage_hashes']={k:f.digest(v) for k,v in b.items()}
 f.need(all(r.get(k)==v for k,v in expected.items() if k!='estado'),'stage receipt changed')
 f.need(set(p.name for p in STAGE.iterdir())==set(b) and all(read(STAGE/k)==v for k,v in b.items()),'stage files changed')
 f.need(r.get('git_commit')==ident['git_commit'])
 raw=read(ROOT/'geo/gateway/inbox'/(ID+'.json'));f.need(f.decode(raw)==x and f.digest(raw)==r['request_sha256'])
 edits=OUT/'edicao';f.need(set(r['edicao'])=={'peca.json','montagem.json','parecer.json'} and set(p.name for p in edits.iterdir())==set(r['edicao']) and all(f.digest(read(edits/k))==v for k,v in r['edicao'].items()))
 return ident,expected,b
def prepare():
 r=json.loads(read(OUT/'receipt.json'));f.need(r['estado']=='full_candidate_prepared_not_rendered');ident,e,b=stage_receipt(r)
 files=f.verify_kit(KIT,ENGINE);q=expected_state(r,b)
 nz=KIT/'nz';nz.mkdir(exist_ok=False)
 html=files['template/index.html'];anchor=b'<script src="brief.js"></script>';f.need(html.count(anchor)==1);html=html.replace(anchor,b'<script src="context.js"></script>\n'+anchor)
 material={'index.html':html,'context.js':CTX,'brief.js':b['brief.js'],'story.js':b['story.js'],'LICENSE':files['LICENSE']}
 for k,v in material.items():(nz/k).write_bytes(v)
 r.update(estado='paper_state_checked',kit_lock='PASS',kit_checkout=True,identity=ident,source_vm=q,materialized_hashes={k:f.digest(v) for k,v in material.items()})
 raw=f.canonical(r);(OUT/'receipt.json').write_bytes(raw);(OUT/'paper-state-receipt.json').write_bytes(raw);return r
def verify_native(r):
 ident,e,b=stage_receipt(r);f.need(r['estado'] in ('paper_state_checked','paper_native_checked') and r['identity']==ident and r['kit_lock']=='PASS' and r['kit_checkout'] is True)
 files=f.verify_kit(KIT,ENGINE);q=expected_state(r,b);f.need(q==r['source_vm'])
 nz=KIT/'nz';html=files['template/index.html'];anchor=b'<script src="brief.js"></script>';f.need(html.count(anchor)==1);html=html.replace(anchor,b'<script src="context.js"></script>\n'+anchor)
 material={'index.html':html,'context.js':CTX,'brief.js':b['brief.js'],'story.js':b['story.js'],'LICENSE':files['LICENSE']}
 f.need(set(n.name for n in nz.iterdir())==set(material) and r['materialized_hashes']=={k:f.digest(v) for k,v in material.items()})
 for k,v in material.items():f.need(read(nz/k)==v)
 old=read(OUT/'paper-state-receipt.json');before=json.loads(old);f.need(before['estado']=='paper_state_checked' and all(r.get(k)==v for k,v in before.items() if k!='estado'))
 p=r['browser_native'];f.need(p['state_receipt_sha256']==f.digest(old) and p['identity']==ident and p['source_sha256']==r['source_sha256'] and p['manifest_sha256']==r['manifest_sha256'] and p['stage_hashes']==r['stage_hashes'])
 for k,n in [('frames',N),('source_unique',N),('seek_exact',10),('alpha_checks',N*2),('witness_exact',int(sum(len(c['witnesses']) for c in json.loads(b['manifest.json'])['chunks'])))]:f.need(type(p[k])is int and p[k]==n)
 f.need(p['native_state_sha256']==q['native_state_sha256'] and p['rgba_sha256'] and p['roi_sha256'])
 names={'paper-frame-hashes.txt','paper-native-states.json','paper-seeks.json','paper-alpha-bounds.json','paper-roi-a-hashes.txt','paper-roi-b-hashes.txt','paper-witnesses.json','paper-browser-info.json'}
 f.need(set(p['sidecars'])==names and all(f.digest(read(OUT/n))==p['sidecars'][n] for n in names))
 f.need(subprocess.run(['node',str(ENGINE/'verify-native.cjs'),str(OUT)],capture_output=True,text=True,timeout=30).returncode==0,'native sidecars actual value mismatch')
 hs=read(OUT/'paper-frame-hashes.txt').decode().splitlines();f.need(len(hs)==N)
 for i,h in enumerate(hs):
  z=read(ROOT/'paper-frames'/f'f{i:04}.png');f.need(z.startswith(b'\x89PNG\r\n\x1a\n') and f.digest(z)==h)

 f.need(set(q.name for q in (ROOT/'paper-frames').iterdir())=={f'f{i:04}.png' for i in range(N)})
 for lane,w,h in [('a',70,203),('b',65,203)]:
  raw=read(ROOT/f'paper-roi-{lane}.gray');f.need(len(raw)==N*w*h);hs=read(OUT/f'paper-roi-{lane}-hashes.txt').decode().splitlines();f.need(len(hs)==N and all(f.digest(raw[i*w*h:(i+1)*w*h])==v for i,v in enumerate(hs)))
 return True
if __name__=='__main__':
 op=sys.argv[1:]
 if op==['prepare']:prepare()
 elif op==['verify']:
  r=json.loads(read(OUT/'receipt.json'));verify_native(r);r['estado']='paper_native_checked';(OUT/'receipt.json').write_bytes(f.canonical(r))
 else:raise SystemExit('runner phase invalid')
