import copy,json,tempfile,unittest
from pathlib import Path
import nz_blueprint_fixture as m
ROOT=Path(__file__).resolve().parents[1]
def envelope(op='check',preset='ritmo'):
 p={'motor':m.MOTOR,'tipo':'prova','fps':60,'tema':'transmissao-didatica','preset':preset}
 return dict(schema=2,destino='github-public-review',operacao=op,pedido=dict(schema=1,id='unit-blueprint-a',motor=m.MOTOR,peca='unit-blueprint',modo='prova'),peca=p,origem_sha256=m.digest(m.canonical(p)))
class Test(unittest.TestCase):
 def test_closed(self):
  x=envelope();self.assertEqual(m.decode(m.canonical(x)),x)
  for k,v in [('texto','bad'),('preset','unknown'),('tema','bad'),('fps',60.0),('tipo','episodio'),('distancia',100),('codigo','bad')]:
   a=copy.deepcopy(x);a['peca'][k]=v;a['origem_sha256']=m.digest(m.canonical(a['peca']))
   with self.assertRaises(ValueError):m.decode(m.canonical(a))
  with self.assertRaises(ValueError):m.decode(b'{"schema":2,"schema":3}')
 def test_distinct_and_physics(self):
  checks=[]
  for preset in m.PRESETS:
   with tempfile.TemporaryDirectory() as t:
    p=Path(t);r=m.stage(envelope(preset=preset),ROOT,p/'out');q=m.local_check(p/m.STAGE,r,ROOT)
    self.assertEqual((q['samples'],q['reverse_seeks'],q['state_unique']),(576,576,576))
    self.assertLess(q['contactError'],1e-8);self.assertLess(q['maxSeam'],3e-5);self.assertFalse(q['pixel_qa'])
    checks.append(q)
  self.assertNotEqual(checks[0]['state_sha256'],checks[1]['state_sha256']);self.assertNotEqual(checks[0]['ratio'],checks[1]['ratio']);self.assertNotEqual(checks[0]['links'],checks[1]['links'])
 def test_historical(self):
  q=m.historical_check(ROOT);self.assertEqual(q['frames'],576);self.assertEqual(q['links'],51)
 def test_validate_and_tamper(self):
  with tempfile.TemporaryDirectory() as t:
   p=Path(t);r=m.stage(envelope('validar'),ROOT,p/'out');self.assertEqual(r['estado'],'validated');self.assertFalse((p/m.STAGE).exists())
   r=m.stage(envelope(),ROOT,p/'out');d=p/m.STAGE
   with self.assertRaises(ValueError):m.stage(envelope(),ROOT,p/'out')
   with self.assertRaises(ValueError):m.verify_stage(d,r|{'frames':577},ROOT)
   (d/'story.js').write_bytes(b'tampered')
   with self.assertRaises(ValueError):m.verify_stage(d,r,ROOT)
if __name__=='__main__':unittest.main()
