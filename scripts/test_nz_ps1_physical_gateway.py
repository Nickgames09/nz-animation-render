import copy,json,hashlib,pathlib,tempfile,unittest
from nz_geo_gateway import decode,stage,canonical,history_gate,receipt
from nz_ps1_fixture import PROFILE_ID,PROFILE_SHA
ROOT=pathlib.Path(__file__).resolve().parents[1]
EXAMPLES=ROOT/'geo/gateway/examples'
class PhysicalGatewayTest(unittest.TestCase):
 def test_valid_fixture_profile_bound_to_manifest(self):
  raw=(EXAMPLES/'ps1-physical-review.example.json').read_bytes();x=decode(raw);self.assertEqual(x['peca']['physics_profile'],PROFILE_ID)
  with tempfile.TemporaryDirectory() as t:
   p=pathlib.Path(t);r=stage(x,ROOT,p);m=json.loads((p/'ps1-fixture.json').read_text())
   self.assertEqual(r['estado'],'validated');self.assertEqual(r['physics_status'],'pending_preflight');self.assertFalse(r['rendered']);self.assertFalse(r['publicacao']);self.assertEqual(r['physics_profile'],m['physics_profile']);self.assertEqual(r['physics_profile']['sha256'],PROFILE_SHA)
   self.assertEqual(hashlib.sha256((p/'ps1-fixture.json').read_bytes()).hexdigest(),r['manifest_sha256'])
   prof=json.loads((ROOT/'pipeline/physics/ps1-physical-profile.json').read_text());self.assertEqual(hashlib.sha256(canonical(prof)).hexdigest(),PROFILE_SHA)
 def test_negative_profile_and_unknown_threshold_rejected(self):
  with self.assertRaises(ValueError):decode((EXAMPLES/'ps1-physical-negative.example.json').read_bytes())
  x=decode((EXAMPLES/'ps1-physical-review.example.json').read_bytes());x['peca']['physics_limits']={'penetration':100}
  x['origem_sha256']=hashlib.sha256(canonical(x['peca'])).hexdigest()
  with self.assertRaises(ValueError):decode(canonical(x))
 def test_legacy_request_history_remains_decodable_not_replayed(self):
  old=decode((ROOT/'geo/gateway/inbox/ps1-demo-route-01.json').read_bytes());new=decode((EXAMPLES/'ps1-physical-review.example.json').read_bytes())
  self.assertEqual(receipt(old)['physics_profile']['id'],PROFILE_ID);history_gate(new,[old])
  with self.assertRaises(ValueError):history_gate(old,[old])
if __name__=='__main__':unittest.main()
