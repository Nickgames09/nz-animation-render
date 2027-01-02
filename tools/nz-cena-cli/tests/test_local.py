import json,pathlib,tempfile,unittest,copy,os
from nz_cena import admit,prepare,verify_proof,Error
ROOT=pathlib.Path(__file__).resolve().parents[1];PROOF=pathlib.Path(os.environ.get('NZ_PROOF_DIR',str(ROOT.parent/'nz-cena-props-proof'))); ORIGIN=pathlib.Path(os.environ.get('NZ_ENGINE_DIR',str(ROOT.parents[1]/'engines/claude-roblox-gallery'))); P=json.loads((PROOF/'example.json').read_text())
class T(unittest.TestCase):
 def test_verified(self):self.assertEqual(admit(P),P)
 def test_variant_authoring(self):
  p=copy.deepcopy(P);p['atores'][0]['gesto'],p['atores'][1]['gesto']='reacao','apontar';self.assertEqual(admit(p),p)
 def rejects(self,f):
  p=copy.deepcopy(P);f(p);self.assertRaises(Error,admit,p)
 def test_unknown(self):self.rejects(lambda p:p.update(url='external'))
 def test_episode(self):self.rejects(lambda p:p.update(duracao_s=60))
 def test_wrong_motor(self):self.rejects(lambda p:p.update(motor='toon-pov'))
 def test_model(self):self.rejects(lambda p:p['atores'][0].update(personagem='unknown'))
 def test_action(self):self.rejects(lambda p:p['atores'][0].update(gesto='respirar'))
 def test_dup_gesture(self):self.rejects(lambda p:p['atores'][0].update(gesto='reacao'))
 def test_prop(self):self.rejects(lambda p:p['props'][0].update(lugar='anywhere'))
 def test_no_prop(self):self.rejects(lambda p:p.update(props=[]))
 def test_one_actor(self):self.rejects(lambda p:p['atores'].pop())
 def test_pin(self):verify_proof(PROOF)
 def test_missing_source(self):
  with tempfile.TemporaryDirectory() as t:self.assertRaises((Error,OSError),verify_proof,pathlib.Path(t))
 def test_prepare_real_compiler(self):
  origin=ORIGIN
  with tempfile.TemporaryDirectory() as t:
   dest=pathlib.Path(t)/'prep';r=prepare((PROOF/'example.json').read_bytes(),PROOF,origin,dest)
   self.assertTrue(r['historical_byte_match']);self.assertFalse(r['office_route_active']);self.assertFalse(r['render_executado']);self.assertTrue((dest/'scene.mjs').is_file())
