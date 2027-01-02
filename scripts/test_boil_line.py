import copy,tempfile,unittest
from pathlib import Path
import nz_boil_line_fixture as m
ROOT=Path(__file__).resolve().parents[1]
def envelope(op='check',preset='leve'):
 p={'motor':m.MOTOR,'tipo':'prova','fps':60,'tema':'cadencia-elastica','preset':preset}
 return dict(schema=2,destino='github-public-review',operacao=op,pedido=dict(schema=1,id='unit-boil-a',motor=m.MOTOR,peca='unit-boil',modo='prova'),peca=p,origem_sha256=m.digest(m.canonical(p)))
class Test(unittest.TestCase):
 def test_closed(self):
  x=envelope();self.assertEqual(m.decode(m.canonical(x)),x)
  for k,v in [('texto','bad'),('preset','unknown'),('tema','bad'),('fps',60.0),('tipo','episodio'),('gravidade',100),('codigo','bad')]:
   a=copy.deepcopy(x);a['peca'][k]=v;a['origem_sha256']=m.digest(m.canonical(a['peca']))
   with self.assertRaises(ValueError):m.decode(m.canonical(a))
  with self.assertRaises(ValueError):m.decode(b'{"schema":2,"schema":3}')
 def test_distinct_and_physics(self):
  checks=[]
  for preset in m.PRESETS:
   with tempfile.TemporaryDirectory() as t:
    p=Path(t);r=m.stage(envelope(preset=preset),ROOT,p/'out');q=m.local_check(p/m.STAGE,r,ROOT)
    self.assertEqual((q['samples'],q['reverse_seeks'],q['state_unique']),(576,576,576))
    self.assertGreater(q['rollSamples'],60);self.assertEqual(q['contacts'],6);self.assertEqual(q['groundPenetration'],0);self.assertFalse(q['pixel_qa'])
    checks.append(q)
  self.assertNotEqual(checks[0]['state_sha256'],checks[1]['state_sha256']);self.assertNotEqual(checks[0]['apex'],checks[1]['apex']);self.assertNotEqual(checks[0]['end'],checks[1]['end'])
 def test_historical(self):
  q=m.historical_check(ROOT);self.assertEqual(q['boilSamples'],576);self.assertEqual(q['contacts'],6)
 def test_validate_and_tamper(self):
  with tempfile.TemporaryDirectory() as t:
   p=Path(t);r=m.stage(envelope('validar'),ROOT,p/'out');self.assertEqual(r['estado'],'validated');self.assertFalse((p/m.STAGE).exists())
   r=m.stage(envelope(),ROOT,p/'out');d=p/m.STAGE
   with self.assertRaises(ValueError):m.stage(envelope(),ROOT,p/'out')
   with self.assertRaises(ValueError):m.verify_stage(d,r|{'frames':577},ROOT)
   (d/'story.js').write_bytes(b'tampered')
   with self.assertRaises(ValueError):m.verify_stage(d,r,ROOT)
if __name__=='__main__':unittest.main()
