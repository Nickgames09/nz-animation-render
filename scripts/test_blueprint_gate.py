import copy,tempfile,unittest
from pathlib import Path
import nz_blueprint_fixture as k
from test_blueprint import envelope,ROOT
class Gate(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);root=Path(self.tmp.name);cases=[]
  for p in k.PRESETS:
   d=root/p;d.mkdir();r=k.stage(envelope(preset=p),ROOT,d/'out');cases.append(k.local_check(d/k.STAGE,r,ROOT))
   if p=='ritmo':self.r=r
  r=self.r;q=cases[0];r.update(kit_lock='PASS',kit_checkout=True,index_sha256='1'*64,runtime_brief_sha256='2'*64)
  bind={'config_sha256':r['config_sha256'],'source_sha256':r['sha256_fonte_adaptada'],'brief_sha256':r['sha256_brief_canonica'],'origin_sha256':r['origem_sha256_declarado'],'context_sha256':r['context_sha256'],'index_sha256':r['index_sha256'],'runtime_brief_sha256':r['runtime_brief_sha256']}
  r['check_nativo_estados']={**q,**bind,'cases':cases,'boundary_cases':2,'historical_physics':k.historical_check(ROOT)}
  r['check_nativo_browser']=dict(samples=576,unique=576,seek_pass=10,native_1to1_rgba_seek_exact=10,scaled_roi_rgba_seek_exact=10,canvas_readback_context=True,physical_lag_samples=546,links=q['links'],geometry_changed=575,physical_lag_min=.4,maxCoupling=0,maxContactViolation=0,ratio=q['ratio'],source_frame_list_sha256='3'*64,chrome_backend='swiftshader',chrome_product='synthetic evidence test',**bind)
 def test_synthetic_valid(self):k.native_evidence(self.r)
 def test_tampered_browser(self):
  for n,v in [('samples',575),('geometry_changed',549),('maxCoupling',1e-8),('maxContactViolation',1e-6),('physical_lag_min',.05),('links',1),('ratio',9),('source_sha256','0'*64)]:
   r=copy.deepcopy(self.r);r['check_nativo_browser'][n]=v
   with self.assertRaises(ValueError,msg=n):k.native_evidence(r)
 def test_tampered_state(self):
  for n,v in [('contactError',1e-8),('maxSeam',3e-5),('reverse_seeks',0),('maxCam',5),('minOmega',0),('ratio',1.0)]:
   r=copy.deepcopy(self.r);r['check_nativo_estados']['cases'][0][n]=v
   with self.assertRaises(ValueError,msg=n):k.native_evidence(r)
if __name__=='__main__':unittest.main()
