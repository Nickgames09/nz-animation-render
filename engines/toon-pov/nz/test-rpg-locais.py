import copy,json,runpy,unittest
from pathlib import Path
HERE=Path(__file__).resolve().parent
validate=runpy.run_path(str(HERE/'preparar.py'))['validate']
class Locations(unittest.TestCase):
 def test_new_exploration_sets(self):
  p=json.loads((HERE/'geo-nick-ep1.json').read_text())
  for shot,name in zip(p['planos'],['mercado','bosque','portal']):shot['fundo']=name
  self.assertEqual(validate(p),2370)
 def test_unknown_set_stays_blocked(self):
  p=json.loads((HERE/'geo-nick-ep1.json').read_text());p['planos'][0]['fundo']='download-other'
  with self.assertRaises(ValueError):validate(p)
if __name__=='__main__':unittest.main()
