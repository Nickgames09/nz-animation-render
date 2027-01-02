import copy,json,unittest
from pathlib import Path
from nz_geo_gateway import decode,canonical,history_gate,receipt
ROOT=Path(__file__).resolve().parents[1]
BASE=json.loads((ROOT/"geo/gateway/inbox/geo-lua-intake-01.json").read_text())
PILOT=json.loads((ROOT/"geo/gateway/inbox/geo-lua-pilot-01.json").read_text())
def revised():
 x=copy.deepcopy(PILOT);x["operacao"]="piloto-revisao-60";x["pedido"]["id"]="geo-lua-pilot-01-revisao60";return x
class Revision(unittest.TestCase):
 def test_exact_grid_in_output(self):
  x=decode(canonical(revised()));r=receipt(x)
  self.assertEqual(r["estado"],"revision_ready_60")
  self.assertEqual((r["source_frames"],r["source_fps"],r["frames"],r["fps"]),(194,30,388,60))
  self.assertEqual(r["render_interval"],{"start_frame":0,"frames":194,"shot_id":1})
  self.assertFalse(r["publicacao"])
 def test_prior_pilot_and_no_duplicate(self):
  x=decode(canonical(revised()));history_gate(x,[BASE,PILOT])
  with self.assertRaises(ValueError):history_gate(x,[BASE])
  y=copy.deepcopy(x);y["pedido"]["id"]="another-revision"
  with self.assertRaises(ValueError):history_gate(y,[BASE,PILOT,x])
 def test_other_plan_and_wrong_source_blocked(self):
  for mod in [lambda x:x.update(plano_id=2),lambda x:x.update(origem_sha256="0"*64),lambda x:x["peca"].update(total_frames=2163)]:
   x=revised();mod(x)
   with self.assertRaises(ValueError):decode(canonical(x))
if __name__=="__main__":unittest.main()
