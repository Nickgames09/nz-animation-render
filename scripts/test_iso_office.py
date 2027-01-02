import copy,tempfile,unittest,hashlib
from pathlib import Path
import nz_isometric_fixture as k
import nz_isometric_office_qa as q
from test_iso import envelope,PIN
class Office(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);root=Path(self.tmp.name)
  self.r=k.stage(envelope(),PIN,root/'out');self.s=k.check_local(root/k.STAGE,self.r,PIN)['check_nativo_estados']
  self.physical=copy.deepcopy(self.s['physical']);self.physical['actual_seek_draw_state']=True
  self.native=dict(schema='nz-isometric-native-check/1',samples=q.SAMPLES,hashes=[hashlib.sha256(str(i).encode()).hexdigest() for i in q.SAMPLES],seek_exact=True,native_states=540,compiled_sha256=self.r['sha256_scene_compilada'],motion_sha256=self.physical['sha256'],render_executado=False,publicacao=False,**{a:self.r[b] for a,b in q.BIND.items()})
  self.seek=[dict(t=t,same=True) for t in q.TIMES]
  self.gate=dict(artistic_QA='pending',reports=[dict(name=n,status='objective_checks_passed',issues=[],publication=False,artistic_QA='pending') for n in ('truck','walking','bus_and_pedestrians')])
 def test_progress(self):
  q.state_evidence(self.r,self.s);b=q.browser_evidence(self.r,self.native,self.seek,self.physical,self.gate,self.physical['sha256'])
  self.assertEqual((b['samples'],b['seek_pass'],b['physical_samples'],b['physics_gate_reports']),(540,10,540,3))
 def test_tampered_physics(self):
  for n,v in [('contactSamples',700),('actual_seek_draw_state',False),('maxRollingSlipSpeed',1e-8),('maxPlantedSlipSpeed',.1),('maxPairAABBPenetration',.2),('bus_world_displacement',2),('passenger_world_displacement',.45),('fixed_projection',[0,0,0])]:
   with self.assertRaises(ValueError,msg=n):q.browser_evidence(self.r,self.native,self.seek,self.physical|{n:v},self.gate,self.physical['sha256'])
 def test_tampered_seek_and_hash(self):
  for n,v in [('hashes',['a'*64]*10),('samples',[0]*10),('motion_sha256','a'*64),('source_sha256','b'*64),('publicacao',True)]:
   with self.assertRaises(ValueError,msg=n):q.browser_evidence(self.r,self.native|{n:v},self.seek,self.physical,self.gate,self.physical['sha256'])
  a=copy.deepcopy(self.seek);a[2]['same']=False
  with self.assertRaises(ValueError):q.browser_evidence(self.r,self.native,a,self.physical,self.gate,self.physical['sha256'])
  g=copy.deepcopy(self.gate);g['reports'][1]['issues']=['x']
  with self.assertRaises(ValueError):q.browser_evidence(self.r,self.native,self.seek,self.physical,g,self.physical['sha256'])
if __name__=='__main__':unittest.main()
