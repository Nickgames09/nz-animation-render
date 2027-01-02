import copy,json,unittest
from pathlib import Path
from nz_geo_gateway import decode, canonical, history_gate, receipt
ROOT=Path(__file__).resolve().parents[1]
ORIGINAL=json.loads((ROOT/"geo/gateway/inbox/geo-lua-intake-01.json").read_text())
def input_for(shot=1):
 x=copy.deepcopy(ORIGINAL);x["operacao"]="piloto";x["plano_id"]=shot;x["pedido"]["id"]="geo-lua-pilot-"+str(shot);return x
class GatewayPaper(unittest.TestCase):
 def test_exact_pilot_and_interval(self):
  x=decode(canonical(input_for()));r=receipt(x)
  self.assertEqual(r["estado"],"pilot_ready")
  self.assertEqual(r["frames"],194);self.assertEqual(r["frames_peca"],2162)
  self.assertEqual(r["render_interval"],{"start_frame":0,"frames":194,"shot_id":1})
  self.assertEqual(r["sha256_peca_canonica"],"d5849895656d9b54302cada8eb64e28bf8401fb3f0911b42333ca01b741bf0f3")
  self.assertFalse(r["publicacao"])
 def test_require_prior_intake_and_block_replay(self):
  x=decode(canonical(input_for()))
  with self.assertRaises(ValueError):history_gate(x,[])
  history_gate(x,[ORIGINAL])
  y=copy.deepcopy(x);y["pedido"]["id"]="geo-lua-pilot-retry"
  with self.assertRaises(ValueError):history_gate(y,[ORIGINAL,x])
  z=decode(canonical(input_for(2)));history_gate(z,[ORIGINAL,x])
 def test_reject_tamper_p4_and_arbitrary_interval(self):
  for bad in [True,0,4,13,"1",None]:
   with self.subTest(bad=bad),self.assertRaises(ValueError):decode(canonical(input_for(bad)))
  for mut in [lambda x:x.update(render_interval={"start_frame":4,"frames":190,"shot_id":1}),
              lambda x:x.update(origem_sha256="0"*64),
              lambda x:x["peca"]["planos"][0].update(acao="mudou"),
              lambda x:x["pedido"].update(peca="outra"),
              lambda x:x["pedido"].update(motor="roblox-nativo")]:
   x=input_for();mut(x)
   with self.assertRaises(ValueError):decode(canonical(x))
 def test_full_render_is_still_blocked(self):
  x=copy.deepcopy(ORIGINAL);x["operacao"]="render"
  self.assertEqual(receipt(decode(canonical(x)))["estado"],"blocked_adapter")
if __name__=="__main__":unittest.main()
