"""Protected intake attestation: protects a TRUSTED workflow, not an untrusted writer with workflow access.
All owner approval variables must be controlled OUTSIDE the writable inbox/branch.
No secrets or credentials are accepted here; no remote calls or permission changes.
"""
import hashlib, json, os, re, subprocess
from pathlib import Path
REPO='Nickgames09/nz-animation-render'
REPO_ID=1499276798
REF='refs/heads/test/nz-geo-intake-trust-pilot-20270102'
OWNER_REVIEWER_ID=124002028
BASE_COMMIT='9cd2f52f6f5454551059bd4f652e41a6d4491759'
BASE_BLOBS={'scripts/nz_geo_gateway.py':'75116c5770d1adccdf937e05ae4d81e94d11cd6b','.github/workflows/nz-geo-gateway.yml':'53b1beeaf66ee50590b545f9d5d063d81d74ccde'}
WORKFLOW=REPO+'/.github/workflows/nz-geo-intake-trust-pilot.yml@'+REF
INBOX=re.compile(rb'geo/gateway/inbox/[a-z][a-z0-9_-]{0,45}\.json\Z')
SHA40=re.compile(r'[0-9a-f]{40}\Z')
SHA64=re.compile(r'[0-9a-f]{64}\Z')
ACTOR=re.compile(r'[1-9][0-9]{0,19}\Z')
# Encoded binary-like content and obvious media path references (not a full PII/DLP detector).
MEDIA=re.compile(r'data:|base64\s*,|(?:^|[\s/\\])[^\s/\\]+\.(?:wav|mp3|m4a|flac|ogg|mp4|webm|mov|png|jpe?g|zip)(?:$|[\s?#])|(?:^|[^A-Za-z0-9+/])[A-Za-z0-9+/]{96,}={0,2}(?:$|[^A-Za-z0-9+/])',re.I)
def require(ok,msg='Intake trust blocked'):
 if not ok:raise ValueError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def git(root,*args):
 return subprocess.check_output(['git','-C',str(root),*args])
def single_parent(commit_bytes):
 header=commit_bytes.split(b'\n\n',1)[0]
 rows=[l[7:] for l in header.splitlines() if l.startswith(b'parent ')]
 require(len(rows)==1 and re.fullmatch(rb'[0-9a-f]{40}',rows[0]),'Exactly one parent, no merges')
 return rows[0].decode()
def tree_digest(data):
 # Sort raw records; ignore only regular, non-executable, exact JSON paths.
 # Other paths, modes, files and dependencies remain in the trusted tree.
 require(type(data)is bytes and data.endswith(b'\0'))
 code=[];inbox={};seen=set()
 for row in data[:-1].split(b'\0'):
  meta,path=row.split(b'\t',1);mode,kind,oid=meta.split(b' ')
  require(re.fullmatch(rb'[0-9a-f]{40}',oid) and path not in seen)
  seen.add(path)
  if path.startswith(b'geo/gateway/inbox/'):
   require(INBOX.fullmatch(path) is not None and mode==b'100644' and kind==b'blob','Inbox must contain regular JSON only')
   inbox[path.decode()]=oid.decode()
  else:code.append(row)
 return sha(b'\0'.join(sorted(code))+b'\0'),inbox
def verify_event(env,event,parent,head):
 require(env.get('NZ_INTAKE_ENABLED')=='1' and env.get('NZ_INTAKE_RULES_VERIFIED')=='1','Owner approval/trust not configured')
 actor=env.get('NZ_APPROVED_ACTOR_ID','')
 require(ACTOR.fullmatch(actor) is not None and int(actor)!=OWNER_REVIEWER_ID and env.get('GITHUB_ACTOR_ID')==actor)
 require(env.get('GITHUB_EVENT_NAME')=='push' and env.get('GITHUB_RUN_ATTEMPT')=='1')
 require(env.get('GITHUB_REPOSITORY')==REPO and env.get('GITHUB_REPOSITORY_ID')==str(REPO_ID))
 require(env.get('GITHUB_REF')==REF and env.get('GITHUB_WORKFLOW_REF')==WORKFLOW)
 require(env.get('GITHUB_WORKFLOW_SHA')==head and env.get('GITHUB_SHA')==head)
 require(env.get('GITHUB_ACTIONS')=='true' and env.get('RUNNER_ENVIRONMENT')=='github-hosted' and env.get('RUNNER_OS')=='Linux')
 require(type(event)is dict and type(event.get('repository'))is dict and type(event['repository'].get('id'))is int and event['repository']['id']==REPO_ID and event['repository'].get('full_name')==REPO)
 require(type(event.get('sender'))is dict and type(event['sender'].get('id'))is int and str(event['sender']['id'])==actor)
 require(event.get('ref')==REF and event.get('before')==parent and event.get('after')==head)
 require(all(event.get(k)is False for k in ('forced','created','deleted')))
 require(type(event.get('commits'))is list and len(event['commits'])==1 and type(event['commits'][0])is dict and event['commits'][0].get('id')==head)
 require(type(event.get('head_commit'))is dict and event['head_commit'].get('id')==head)
 require(SHA40.fullmatch(parent) and SHA40.fullmatch(head) and parent!=head and env.get('NZ_APPROVED_PARENT_SHA')==parent)
def verify_approval(env,tree,raw,envelope,piece):
 vals={'NZ_TRUSTED_TREE_SHA256':tree,'NZ_APPROVED_REQUEST_SHA256':sha(raw),'NZ_APPROVED_ENVELOPE_SHA256':sha(envelope),'NZ_APPROVED_PIECE_SHA256':sha(piece)}
 for k,v in vals.items():
  a=env.get(k,'');require(SHA64.fullmatch(a) is not None and a==v,'Owner approval hash mismatch')
 return vals
def public_only(x):
 # Additional coarse guard; verified destination and owner/relay review PRE-push are indispensable.
 if isinstance(x,str):require(not MEDIA.search(x),'Media reference or encoded data prohibited')
 elif type(x)is dict:
  for k,v in x.items():public_only(k);public_only(v)
 elif type(x)is list:
  for v in x:public_only(v)
def verify_push(root,env,event,head,parent,file,raw,envelope,piece,invalid_history):
 root=Path(root).resolve()
 require(type(file)is str and INBOX.fullmatch(file.encode()) is not None,'Inbox path invalid')
 require(type(invalid_history)is int and invalid_history==0,'Unreviewed invalid inbox history')
 verify_event(env,event,parent,head)
 require(git(root,'rev-parse','HEAD').decode().strip()==head and single_parent(git(root,'cat-file','commit',head))==parent)
 h,inbox=tree_digest(git(root,'ls-tree','-r','-z',head))
 prior,old=tree_digest(git(root,'ls-tree','-r','-z',parent))
 require(prior==h and file not in old and set(inbox)==set(old)|{file} and all(inbox[n]==v for n,v in old.items()),'Immutable ledger/tree changed')
 p=root/file
 require(p.is_file() and not p.is_symlink() and p.resolve()==p.absolute() and p.read_bytes()==raw,'Checked-out public JSON changed')
 require(git(root,'show',head+':'+file)==raw,'Committed file and working tree differ')
 public_only(json.loads(raw));public_only(json.loads(envelope))
 approvals=verify_approval(env,h,raw,envelope,piece)
 return {'schema':1,'status':'TRUSTED_INTAKE', 'parent':parent,'commit':head,'request_sha256':approvals['NZ_APPROVED_REQUEST_SHA256'],'envelope_sha256':approvals['NZ_APPROVED_ENVELOPE_SHA256'],'piece_sha256':approvals['NZ_APPROVED_PIECE_SHA256'],'trusted_tree_sha256':h,'actor_verified':True,'owner_configuration_required':True,'publicacao':False}
def event_from_env(env):
 p=Path(env['GITHUB_EVENT_PATH']);require(p.is_file() and not p.is_symlink() and 0<p.stat().st_size<=1024*1024)
 return json.loads(p.read_bytes())

def blob_sha(data):return hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
def verify_baseline(root,head):
 for n,want in BASE_BLOBS.items():
  p=root/n;require(p.is_file() and not p.is_symlink() and p.resolve()==p.absolute())
  data=git(root,'show',head+':'+n)
  require(blob_sha(data)==want and p.read_bytes()==data,'Exact baseline code/workflow changed')
def check_candidate(gw,raw,entries,file):
 # Existing decoder and immutable history checks remain authoritative.
 require(INBOX.fullmatch(file.encode()) is not None and Path(file).stem.startswith('nz-intake-trust-check-'))
 previous,invalid=gw.parse_history(entries);require(invalid==0,'Unreviewed invalid public history')
 original=gw.read(raw)
 require(type(original)is dict and type(original.get('schema'))is int and original['schema']==2,'Pilot only schema2')
 x=gw.resolve_request(raw,previous)
 require(x['operacao']=='check' and x['pedido']['motor']=='reel-skills-kinetic-black' and x['pedido']['modo']=='prova','Pilot only closed numeric check')
 require(x['pedido']['id']==Path(file).stem,'ID mismatch')
 require(x['pedido']['peca'].startswith('nz-intake-trust-check-'),'Pilot slug')
 require(x['origem_sha256']==gw.digest(gw.canonical(x['peca'])),'Canonical piece hash mismatch')
 gw.history_gate(x,previous)
 public_only(x)
 return x,len(previous),invalid
def run(root,env):
 root=Path(root).resolve();event=event_from_env(env)
 head=git(root,'rev-parse','HEAD').decode().strip();parent=single_parent(git(root,'cat-file','commit',head))
 verify_event(env,event,parent,head)
 require(env.get('NZ_TRUSTED_TREE_SHA256')==tree_digest(git(root,'ls-tree','-r','-z',head))[0],'Trusted code tree mismatch')
 verify_baseline(root,head)
 # Import exact reviewed gateway only AFTER bootstrap trust and exact baseline checks.
 import nz_geo_gateway as gw
 diff=git(root,'diff','--name-status','--no-renames',parent,head).decode()
 file=gw.changed_request(diff)
 p=root/file;require(p.is_file() and not p.is_symlink() and p.resolve()==p.absolute() and 0<p.stat().st_size<=8192)
 raw=p.read_bytes();require(sha(raw)==env.get('NZ_APPROVED_REQUEST_SHA256'),'Unapproved receipt bytes')
 _,ledger=tree_digest(git(root,'ls-tree','-r','-z',parent))
 entries=[]
 for name,oid in sorted(ledger.items()):
  b=git(root,'show',parent+':'+name);require(blob_sha(b)==oid,'Historical blob mismatch');entries.append((Path(name).stem,b))
 x,count,bad=check_candidate(gw,raw,entries,file)
 evidence=verify_push(root,env,event,head,parent,file,raw,gw.canonical(x),gw.canonical(x['peca']),bad)
 # Technical metadata only; never stage, call engine, write payload or publish.
 return {**evidence,'status':'CHECK_ONLY_INTAKE_ATTESTED','operacao':'check','motor':'reel-skills-kinetic-black','ledger_entries':count,'stage_executado':False,'render_executado':False,'qa_tecnico':'INTAKE_ONLY','qa_artistico':'PENDENTE','master':False,'publicacao':False,'agendamento':False}
def main():
 import argparse
 p=argparse.ArgumentParser();p.add_argument('--describe-trusted-tree',action='store_true');a=p.parse_args()
 root=Path(__file__).resolve().parents[1]
 if a.describe_trusted_tree:
  print(tree_digest(git(root,'ls-tree','-r','-z','HEAD'))[0]);return
 try:
  result=run(root,os.environ);print(json.dumps(result,sort_keys=True,separators=(',',':'),allow_nan=False))
 except (ValueError,OSError,KeyError,TypeError,AttributeError,subprocess.CalledProcessError,RecursionError):
  # Never print a caller-controlled error or payload.
  print('CHECK-ONLY PILOT: BLOCKED (trust/approval/ledger contract not verified)');raise SystemExit(1)
if __name__=='__main__':main()
