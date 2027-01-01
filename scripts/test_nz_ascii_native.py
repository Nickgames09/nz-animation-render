from test_ascii import a,env,P,unittest
class NativeEvidence(unittest.TestCase):
 def fixture(self):
  r,_=a.derive(env(),P)
  x=dict(mode='check-only',seek=[dict(f=f,same=True,stateEqual=True,state=dict(t=0,x=1,y=2,land=0,flap=0,footY=3),luma=dict(mean=30,min=0,max=100,bright=.5)) for f in [0,60,120,180,240,299,359,419,479,539]],roi=[dict(f=f,physical_mad=2,glyph_mad=1.2) for f in list(range(30,526,15))+[539]],source_sha256=r['sha256_fonte_adaptada'],brief_sha256=r['sha256_brief_canonica'],renderer_sha256=r['sha256_renderer_adaptado'],render_executado=False);return r,x
 def test_valid_contract_not_attestation(self):
  r,x=self.fixture();self.assertFalse(a.validate_native_check(a.canonical(x),r)['can_export'])
 def test_bad_evidence(self):
  for change in ('hash','seek','roi','luma','render'):
   r,x=self.fixture()
   if change=='hash':x['source_sha256']='a'*64
   elif change=='seek':x['seek'][0]['same']=False
   elif change=='roi':x['roi'][-1]['physical_mad']=0.99
   elif change=='luma':x['seek'][1]['luma']['mean']=19
   else:x['render_executado']=True
   with self.subTest(change=change),self.assertRaises(ValueError):a.validate_native_check(a.canonical(x),r)
