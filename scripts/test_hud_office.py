import copy,tempfile,unittest,hashlib
from pathlib import Path
import nz_cyber_hud_fixture as k
import nz_cyber_hud_office_qa as q
from test_hud import envelope,PIN
class Office(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);root=Path(self.tmp.name)
  self.r=k.stage(envelope(),PIN,root/'gateway-out');self.s=k.check_local(root/k.STAGE,self.r,PIN)['check_nativo_estados']
  self.native=dict(schema='nz-cyber-hud-native-check/1',mode='check-only',samples=10,seek_exact=True,indices=q.SAMPLES,sha256=[hashlib.sha256(str(i).encode()).hexdigest() for i in q.SAMPLES],lag=[dict(f=i,mad=1.2) for i in range(30,540,15)],min=1.2,render_executado=False,compiled_sha256=self.r['sha256_scene_compilada'],publicacao=False,**{key:self.r[field] for key,field in q.BIND.items()})
  self.seek=[dict(f=i,same=True,stateEqual=True,luma=dict(mean=60,min=10,max=250,bright=.3),state=dict(t=i/60,panels=[dict(id=j,angle=.5,tip=[0,1,0]) for j in range(6)],facets=[{}]*8)) for i in q.SAMPLES]
 def test_progress(self):
  q.state_evidence(self.r,self.s)
  b=q.browser_evidence(self.r,self.native,self.seek)
  self.assertEqual((b['samples'],b['seek_pass'],b['physical_samples'],b['physics_min']),(10,10,34,1.2))
 def test_tampered_state(self):
  for key,value in [('samples',539),('state_unique',1),('historical_physics',False),('pixel_qa',True),('activeAtHalf',[1,4]),('maxAngleStep',.04),('plan_sha256','a'*64)]:
   with self.assertRaises(ValueError,msg=key):q.state_evidence(self.r,self.s|{key:value})
 def test_tampered_native(self):
  for key,value in [('indices',[0]*10),('sha256',['a'*64]*10),('min',.9),('publicacao',True),('origin_sha256','a'*64),('compiled_sha256','c'*64)]:
   with self.assertRaises(ValueError,msg=key):q.browser_evidence(self.r,self.native|{key:value},self.seek)
  a=copy.deepcopy(self.native);a['lag'][1]['mad']=.9
  with self.assertRaises(ValueError):q.browser_evidence(self.r,a,self.seek)
 def test_tampered_seek(self):
  for key,value in [('same',False),('stateEqual',False),('f',1)]:
   a=copy.deepcopy(self.seek);a[0][key]=value
   with self.assertRaises(ValueError,msg=key):q.browser_evidence(self.r,self.native,a)
  a=copy.deepcopy(self.seek);a[0]['luma']['bright']=.14
  with self.assertRaises(ValueError):q.browser_evidence(self.r,self.native,a)
  a=copy.deepcopy(self.seek);a[0]['state']['panels'][0]['tip'][1]=-1
  with self.assertRaises(ValueError):q.browser_evidence(self.r,self.native,a)
 def test_historical_duration_contract(self):
  spec={'source_blob':'a'*40,'hashes':{'scene':'b'*64},'source_sha256':'c'*64}
  old=dict(spec,source_hashes=spec['hashes'],style_id=k.MOTOR,native=540,unique_native=540,frames=540,fps=60,duration=9.0,proof_only=True,gateway_ready=False,publication=False,motion={'roi_lag_min':2.0})
  q.historical_receipt_evidence(old,spec)
  for key,val in [('duration',9),('duration',9.01),('duration',True),('frames',539),('publication',True),('source_blob','bad')]:
   with self.subTest(key=key,val=val),self.assertRaises(ValueError):q.historical_receipt_evidence(old|{key:val},spec)
if __name__=='__main__':unittest.main()
