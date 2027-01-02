"""Synthetic trust tests with the exact baseline decoder and immutable existing public ledger.
No external calls, no stage/render, no public submission.
"""
import json,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
import nz_geo_intake_trust_pilot as t
import nz_geo_gateway as g
ROOT=Path(__file__).resolve().parents[1]
BASE_LEDGER=["geo/gateway/inbox/codex-oficina-cadencia-01.json","geo/gateway/inbox/codex-oficina-cadencia-02.json","geo/gateway/inbox/dot-bar-race-gateway-prova-01.json","geo/gateway/inbox/dot-bar-race-gateway-prova-02.json","geo/gateway/inbox/dot-code-live-gateway-prova-01.json","geo/gateway/inbox/dot-line-graph-gateway-prova-01.json","geo/gateway/inbox/dot-timeline-rail-gateway-prova-01.json","geo/gateway/inbox/dot-unified-bar-sementes-01.json","geo/gateway/inbox/dot-unified-bar-sementes-02.json","geo/gateway/inbox/dot-unified-code-live-sky-01.json","geo/gateway/inbox/dot-unified-kinetic-black-01.json","geo/gateway/inbox/dot-unified-kinetic-black-02.json","geo/gateway/inbox/dot-unified-line-graph-01.json","geo/gateway/inbox/dot-unified-timeline-verde-01.json","geo/gateway/inbox/dot-unified-timeline-verde-02.json","geo/gateway/inbox/dot-unified-versus-rodas-01.json","geo/gateway/inbox/dot-versus-gateway-prova-01.json","geo/gateway/inbox/geo-gateway-regressao-01.json","geo/gateway/inbox/geo-lua-intake-01.json","geo/gateway/inbox/geo-lua-pilot-01-revisao60.json","geo/gateway/inbox/geo-lua-pilot-01.json"]
PARENT='1'*40;HEAD='2'*40;ACTOR='42';FILE='geo/gateway/inbox/nz-intake-trust-check-unit.json'
def rec(path,oid='a'*40,mode='100644',kind='blob'):return f'{mode} {kind} {oid}\t{path}'.encode()
def payload(op='check',id='nz-intake-trust-check-unit',motor='reel-skills-kinetic-black'):
 p={'motor':motor,'tipo':'prova','fps':60,'parametros':{'angle0':.50,'damping':.12,'length':400}}
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':id,'motor':motor,'peca':id,'modo':'prova'},'peca':p,'origem_sha256':g.digest(g.canonical(p))}
def env_event(tree,raw,envelope,piece):
 env={'NZ_INTAKE_ENABLED':'1','NZ_INTAKE_RULES_VERIFIED':'1','NZ_APPROVED_ACTOR_ID':ACTOR,'NZ_APPROVED_PARENT_SHA':PARENT,'NZ_TRUSTED_TREE_SHA256':tree,'NZ_APPROVED_REQUEST_SHA256':t.sha(raw),'NZ_APPROVED_ENVELOPE_SHA256':t.sha(envelope),'NZ_APPROVED_PIECE_SHA256':t.sha(piece),'GITHUB_ACTOR_ID':ACTOR,'GITHUB_REPOSITORY':t.REPO,'GITHUB_REPOSITORY_ID':str(t.REPO_ID),'GITHUB_EVENT_NAME':'push','GITHUB_RUN_ATTEMPT':'1','GITHUB_REF':t.REF,'GITHUB_WORKFLOW_REF':t.WORKFLOW,'GITHUB_WORKFLOW_SHA':HEAD,'GITHUB_SHA':HEAD,'GITHUB_ACTIONS':'true','RUNNER_ENVIRONMENT':'github-hosted','RUNNER_OS':'Linux'}
 event={'repository':{'id':t.REPO_ID,'full_name':t.REPO},'sender':{'id':int(ACTOR)},'ref':t.REF,'before':PARENT,'after':HEAD,'forced':False,'created':False,'deleted':False,'commits':[{'id':HEAD}],'head_commit':{'id':HEAD}}
 return env,event
class Pilot(unittest.TestCase):
 def test_exact_baseline(self):
  self.assertEqual(t.BASE_COMMIT,'9cd2f52f6f5454551059bd4f652e41a6d4491759')
  self.assertEqual(t.REF,'refs/heads/test/nz-geo-intake-trust-pilot-20270102')
  for n,h in t.BASE_BLOBS.items():self.assertEqual(t.blob_sha((ROOT/n).read_bytes()),h)
  entries=[(Path(n).stem,(ROOT/n).read_bytes()) for n in BASE_LEDGER]
  good,bad=g.parse_history(entries);self.assertEqual(len(good),21);self.assertEqual(bad,0)
 def test_check_only_and_dedup(self):
  raw=g.canonical(payload());x,count,bad=t.check_candidate(g,raw,[],FILE)
  self.assertEqual(x['operacao'],'check');self.assertEqual((count,bad),(0,0))
  for op in ('render','validar','check-regressao','piloto'):
   with self.assertRaises(ValueError):t.check_candidate(g,g.canonical(payload(op)),[],FILE)
  x=payload();x['peca']['parametros']['arquivo']='private.wav';x['origem_sha256']=g.digest(g.canonical(x['peca']))
  with self.assertRaises(ValueError):t.check_candidate(g,g.canonical(x),[],FILE)
  with self.assertRaises(ValueError):t.check_candidate(g,raw,[(Path(FILE).stem,raw)],FILE)
  with self.assertRaises(ValueError):t.check_candidate(g,raw,[('broken',b'{}')],FILE)
 def test_event_owner_not_relay(self):
  x=payload();raw=g.canonical(x);env,event=env_event('a'*64,raw,raw,g.canonical(x['peca']));t.verify_event(env,event,PARENT,HEAD)
  for k,v in [('NZ_INTAKE_ENABLED',''),('NZ_INTAKE_RULES_VERIFIED','0'),('GITHUB_ACTOR_ID','43'),('GITHUB_RUN_ATTEMPT','2'),('GITHUB_WORKFLOW_REF','bad'),('GITHUB_WORKFLOW_SHA',PARENT),('GITHUB_REPOSITORY_ID','1'),('NZ_APPROVED_PARENT_SHA',HEAD),('GITHUB_REF','refs/heads/integration/nz-geo-oficina')]:
   with self.subTest(k=k),self.assertRaises(ValueError):t.verify_event({**env,k:v},event,PARENT,HEAD)
  for k,v in [('forced',True),('sender',{'id':43}),('commits',[{'id':PARENT},{'id':HEAD}])]:
   with self.subTest(k=k),self.assertRaises(ValueError):t.verify_event(env,{**event,k:v},PARENT,HEAD)
  owner=str(t.OWNER_REVIEWER_ID)
  with self.assertRaises(ValueError):t.verify_event({**env,'NZ_APPROVED_ACTOR_ID':owner,'GITHUB_ACTOR_ID':owner},{**event,'sender':{'id':int(owner)}},PARENT,HEAD)
 def test_parent_and_tree(self):
  self.assertEqual(t.single_parent(b'parent '+PARENT.encode()+b'\n\nmsg'),PARENT)
  with self.assertRaises(ValueError):t.single_parent(b'parent '+PARENT.encode()+b'\nparent '+HEAD.encode()+b'\n\nmsg')
  code=rec('scripts/nz_geo_gateway.py')+b'\0';self.assertEqual(t.tree_digest(code)[0],t.tree_digest(code+rec(FILE)+b'\0')[0])
  for bad in (rec(FILE,mode='120000'),rec(FILE,mode='100755'),rec('geo/gateway/inbox/bad.mp4'),rec('geo/gateway/inbox/sub/a.json')):
   with self.assertRaises(ValueError):t.tree_digest(code+bad+b'\0')
 def test_full_readonly_run_mock(self):
  x=payload();raw=g.canonical(x);piece=g.canonical(x['peca']);baselines={n:(ROOT/n).read_bytes() for n in t.BASE_BLOBS};ledger={n:(ROOT/n).read_bytes() for n in BASE_LEDGER}
  code=b'\0'.join(rec(n,t.blob_sha(b)) for n,b in baselines.items())+b'\0'
  old=b'\0'.join(rec(n,t.blob_sha(b)) for n,b in ledger.items())+b'\0';new=rec(FILE,t.blob_sha(raw))+b'\0'
  env,event=env_event(t.tree_digest(code)[0],raw,raw,piece)
  with tempfile.TemporaryDirectory() as td:
   root=Path(td).resolve()
   for n,b in {**baselines,FILE:raw}.items():
    p=root/n;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
   ep=root/'git-event.json';ep.write_text(json.dumps(event));env['GITHUB_EVENT_PATH']=str(ep)
   def fake(root,*args):
    if args==('rev-parse','HEAD'):return HEAD.encode()+b'\n'
    if args==('cat-file','commit',HEAD):return b'parent '+PARENT.encode()+b'\n\nmsg'
    if args==('ls-tree','-r','-z',HEAD):return code+old+new
    if args==('ls-tree','-r','-z',PARENT):return code+old
    if args==('diff','--name-status','--no-renames',PARENT,HEAD):return ('A\t'+FILE+'\n').encode()
    if args[0]=='show':
     commit,n=args[1].split(':',1)
     if commit==PARENT:return ledger[n]
     if commit==HEAD:return raw if n==FILE else baselines[n]
    raise AssertionError(args)
   with patch.object(t,'git',side_effect=fake),patch.object(g,'stage',side_effect=AssertionError('stage must never run')),patch.object(g,'main',side_effect=AssertionError('gateway main must never run')):
    r=t.run(root,env);self.assertEqual(r['status'],'CHECK_ONLY_INTAKE_ATTESTED');self.assertFalse(r['stage_executado']);self.assertFalse(r['render_executado']);self.assertEqual(r['ledger_entries'],21)
    for k in ('NZ_TRUSTED_TREE_SHA256','NZ_APPROVED_REQUEST_SHA256','NZ_APPROVED_ENVELOPE_SHA256','NZ_APPROVED_PIECE_SHA256'):
     with self.subTest(k=k),self.assertRaises(ValueError):t.run(root,{**env,k:'0'*64})
    p=root/FILE;p.write_bytes(raw+b' ')
    with self.assertRaises(ValueError):t.run(root,env)
    p.write_bytes(raw)
    p=root/next(iter(baselines));p.write_bytes(p.read_bytes()+b'x')
    with self.assertRaises(ValueError):t.run(root,env)
 def test_media_guard(self):
  for bad in ('data:audio/wav;base64,AAAA','fala.wav','A'*120,'revisao.mp4'):
   with self.assertRaises(ValueError):t.public_only({'texto':bad})
if __name__=='__main__':unittest.main()
