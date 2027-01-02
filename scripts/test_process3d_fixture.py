"""Source-only local gates; no Chrome, network, ffmpeg or public Git."""
import copy,json,re,subprocess,tempfile,unittest
from pathlib import Path
import nz_process3d_fixture as m
from nz_process3d_office_qa import motion_metrics
def envelope(op='render',perfil='serial'):
 p={'motor':m.MOTOR,'tipo':'prova','fps':60,'parametros':{'perfil':perfil}}
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':m.REQUEST.stem,'motor':m.MOTOR,'peca':m.REQUEST.stem,'modo':'prova'},'peca':p,'origem_sha256':m.digest(m.canonical(p))}
class Process3D(unittest.TestCase):
 def test_proof_identity_guards_consistent(self):
  # Audit exact literals in each production identity gate; catch mismatched branch/request revisions.
  branch=m.BRANCH.removeprefix('refs/heads/')
  request=str(m.REQUEST)
  paths={'.github/workflows/nz-process3d-isolated-proof.yml':(3,3),'scripts/nz_process3d_fixture.py':(1,1),'scripts/nz_process3d_office_encode.sh':(1,0),str(m.REL/'browser-check.mjs'):(1,0),'scripts/nz_process3d_office_qa.py':(0,0)}
  for path,(branches,requests) in paths.items():
   source=(m.ROOT/path).read_text()
   self.assertEqual(re.findall(r'test/dot-process-3d-host-office-proof-v[0-9]+-20270102',source),[branch]*branches,path)
   self.assertEqual(re.findall(r'geo/gateway/inbox/unit-process3d-proof-v[0-9]+-20270102[.]json',source),[request]*requests,path)
  workflow=(m.ROOT/'.github/workflows/nz-process3d-isolated-proof.yml').read_text()
  self.assertEqual(re.findall(r"(?:RAW_SHA=|raw_sha=')[a-f0-9]{64}",workflow),['RAW_SHA='+m.REQUEST_SHA,"raw_sha='"+m.REQUEST_SHA])
  # Execute only the actual browser guard line in Node, not imports or the browser.
  guard=next(l for l in (m.ROOT/m.REL/'browser-check.mjs').read_text().splitlines() if 'assert.equal(process.env.GITHUB_REF' in l)
  js="const assert=require('node:assert/strict');"+guard
  import os
  env={**os.environ,'GITHUB_ACTIONS':'true','RUNNER_ENVIRONMENT':'github-hosted','RUNNER_OS':'Linux','GITHUB_REPOSITORY':'Nickgames09/nz-animation-render','GITHUB_REF':m.BRANCH}
  self.assertEqual(subprocess.run(['node','-e',js],env=env,capture_output=True).returncode,0)
  old_branch=re.sub(r'-v([0-9]+)-',lambda x:'-v'+str(int(x[1])-1)+'-',m.BRANCH)
  self.assertNotEqual(subprocess.run(['node','-e',js],env={**env,'GITHUB_REF':old_branch},capture_output=True).returncode,0)
 def test_exact_request(self):
  x=envelope();self.assertEqual(m.digest(m.canonical(x)),m.REQUEST_SHA);self.assertEqual(x['origem_sha256'],m.PIECE_SHA)
 def test_closed(self):
  for p in m.PRESETS:self.assertEqual(m.signature(envelope(perfil=p)),(p,))
  for p in ('bad',None,1):
   with self.assertRaises(ValueError):m.decode(m.canonical(envelope(perfil=p)))
  x=envelope();x['peca']['parametros']['script']='x';x['origem_sha256']=m.digest(m.canonical(x['peca']))
  with self.assertRaises(ValueError):m.decode(m.canonical(x))
  with self.assertRaises(ValueError):m.decode(b'{"schema":2,"schema":2}')
 def test_stage_and_geometry(self):
  x=envelope();r,f=m.build(x);q=m.local_check(x)
  self.assertEqual(r['frames'],540);self.assertEqual(r['duration'],9);self.assertEqual(r['qa_artistico'],'PENDENTE');self.assertFalse(r['publicacao'])
  self.assertEqual({c['reverse_seeks'] for c in q},{540});self.assertEqual({c['state_unique'] for c in q},{540});self.assertEqual(len({c['state_sha256'] for c in q}),2)
  for c in q:self.assertLess(c['maxR'],3.05);self.assertLess(c['maxArmError'],1e-8);self.assertGreaterEqual(c['minAlignmentClearance'],.20);self.assertLess(c['dock'],c['clamp']);self.assertLess(c['clamp'],c['spin']);self.assertGreater(c['final_angle'],10)
  self.assertNotIn(b'catavento',f['story.js'].lower());self.assertNotIn(b'rocket',f['story.js'].lower())
 def test_historical_warmup_shape(self):
  # Execute the exact historical warmup source with a non-rendering VM stub.
  js='''const fs=require("node:fs"),vm=require("node:vm");const calls=[],w={SHOWCASE:{fps:60,duration:9,canvas:"#c"},renderAt:t=>{calls.push(Math.round(t*60));}};
  vm.runInNewContext(fs.readFileSync(process.argv[1],"utf8"),{window:w,document:{querySelector:()=>({toDataURL:()=>"data:image/png;base64,stub"})}});w.__ready=true;
  if(w.__error)throw Error(w.__error);console.log(JSON.stringify({warmup:w.NZ_PROCESS_PREWARM,calls,ready:w.__ready}));'''
  q=json.loads(subprocess.check_output(['node','-e',js,str(m.ROOT/m.REL/'warmup.js')]))
  order=[0,1,95,199,291,300,420,539,539,420,300,291,199,95,1,0]
  self.assertEqual(q,{'warmup':{'count':16,'order':order,'fps':60},'calls':order,'ready':True})
  src=(m.ROOT/m.REL/'browser-check.mjs').read_text()
  self.assertIn("assert.deepEqual(await page.evaluate('window.NZ_PROCESS_PREWARM'),{count:16,order,fps:60});",src)
 def test_projected_physical_motion(self):
  # Exact generated source pose and analytical AABB projection only, never a pixel substitute.
  p=m.ROOT/m.REL
  rows=[json.loads(l) for l in subprocess.check_output(['node',str(p/'projection-audit.cjs'),str(p)],text=True).splitlines()]
  baseline={'serial':[162.44310268865095,178.5236284173622,92.86615625031843,67.52379945318916],'opostos':[168.1975936454958,117.22506601073516,109.88268338558646,95.35095989287197]}
  self.assertEqual({q['perfil'] for q in rows},set(m.PRESETS))
  for q in rows:
   a=q['crop'];self.assertTrue(14<=a[0]<=a[2]<=706 and 265<=a[1]<=a[3]<=1035)
   self.assertEqual(q['over'],0);self.assertLess(q['maxR'],3.05)
   self.assertEqual(len(q['metrics']),5)
   for v,b in zip(q['metrics'][:4],baseline[q['perfil']]):self.assertGreaterEqual(v['min'],2.5*b)
   # Measured V4 source hold: frames 274..305, two 30-frame comparisons.
   target=q['metrics'][4];self.assertEqual(target['range'],[274,305]);self.assertEqual(target['windows'],2)
   v4min={'serial':668.3325985056281,'opostos':2503.918886655899}[q['perfil']]
   self.assertGreaterEqual(target['min'],v4min*(1.35 if q['perfil']=='serial' else 1.10))
 def test_exact_fragments(self):m.originals(m.ROOT);self.assertEqual(m.HASHES['LICENSE-upstream.txt'],m.LOCK['LICENSE'])
 def test_guard_actual_temporary_git(self):
  with tempfile.TemporaryDirectory() as t:
   root=Path(t)
   git=lambda *a:subprocess.check_output(['git',*a],cwd=root,text=True).strip()
   git('init','-q');git('config','user.name','NZ Local Test');git('config','user.email','nz-test@example.invalid')
   (root/'base.txt').write_text('technical');git('add','base.txt');git('commit','-qm','base');before=git('rev-parse','HEAD')
   f=root/m.REQUEST;f.parent.mkdir(parents=True);f.write_bytes(m.canonical(envelope()));git('add',str(m.REQUEST));git('commit','-qm','neutral request');head=git('rev-parse','HEAD')
   env={'GITHUB_ACTIONS':'true','RUNNER_ENVIRONMENT':'github-hosted','RUNNER_OS':'Linux','GITHUB_REPOSITORY':'Nickgames09/nz-animation-render','GITHUB_REF':m.BRANCH,'GITHUB_RUN_ATTEMPT':'1','NZ_PUBLIC_REPO':'true','GITHUB_WORKSPACE':str(root),'GITHUB_SHA':head,'PREVIOUS':before}
   x,h,b=m.guard(root,env);self.assertEqual((h,b),(head,before));self.assertEqual(x,envelope())
   for k,v in [('GITHUB_REF','refs/heads/main'),('GITHUB_RUN_ATTEMPT','2'),('NZ_PUBLIC_REPO','false'),('GITHUB_SHA','0'*40)]:
    with self.assertRaises(ValueError):m.guard(root,{**env,k:v})
   f.write_bytes(b'bad')
   with self.assertRaises(ValueError):m.guard(root,env)
 def test_decoded_static_rejected(self):
  with self.assertRaises(ValueError):motion_metrics(bytes(540*180*320))
 def test_native_evidence_tamper(self):
  x=envelope();r,f=m.build(x);cases=m.local_check(x);c=cases[0]
  r.update(kit_lock='PASS',kit_checkout=True,index_sha256='a'*64,runtime_brief_sha256='b'*64)
  bind={k:r[f] for k,f in [('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('origin_sha256','origem_sha256_declarado'),('context_sha256','context_sha256'),('warmup_sha256','warmup_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')]}
  r['check_nativo_estados']={**bind,'samples':540,'boundary_cases':2,'cases':cases}
  b={**bind,'samples':540,'unique':540,'exact_rounds':2,'warmup_frames':16,'unique_seeks':8,'reverse_rgba_exact':8,'reverse_roi_exact':8,'geometry_contacts':2160,'cap_alignment_checks':540,'host_overlap':0,'max_model_radius':2.9,'glass_radius':3.05,'min_cap_gap':0.0,'max_gap_error':1e-12,'max_arm_error':1e-12,'min_block_pair_gap':.19,'max_cap_lateral_error':1e-12,'min_alignment_clearance':c['minAlignmentClearance'],'first_docked':c['dock'],'first_cap':c['clamp'],'first_spin':c['spin'],'final_angle':c['final_angle'],'screen_bounds':[20,270,700,1000],'geometry_changed':539,'physical_lag_samples':510,'physical_lag_min':.4,'canvas_readback_context':True,'chrome_backend':'swiftshader','chrome_product':'synthetic','source_frame_list_sha256':'c'*64}
  r['check_nativo_browser']=b;m.native_evidence(r) # synthetic contract regression only
  for k,v in [('unique',539),('warmup_frames',15),('reverse_rgba_exact',7),('geometry_contacts',2159),('cap_alignment_checks',539),('min_block_pair_gap',.18),('max_cap_lateral_error',1e-6),('min_alignment_clearance',.19),('host_overlap',1),('max_model_radius',3.05),('max_gap_error',1e-6),('first_spin',c['dock']),('physical_lag_min',.05),('source_sha256','d'*64)]:
   y=copy.deepcopy(r);y['check_nativo_browser'][k]=v
   with self.assertRaises(ValueError):m.native_evidence(y)
if __name__=='__main__':unittest.main()
