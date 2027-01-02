import copy,tempfile,unittest
from pathlib import Path
import nz_cyber_hud_fixture as m
PIN=Path(__file__).resolve().parents[1]/'engines/reel/cyber-hud-gateway/pinned'
def envelope(op='check',preset='onda'):
 p={'motor':m.MOTOR,'tipo':'prova','fps':60,'tema':'esculturas-geometricas','preset':preset}
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':'unit-cyber-a','motor':m.MOTOR,'peca':'unit-cyber','modo':'prova'},'peca':p,'origem_sha256':m.digest(m.canonical(p))}
class Test(unittest.TestCase):
 def test_closed(self):
  a=envelope();self.assertEqual(m.decode(m.canonical(a)),a)
  for key,value in [('texto','arbitrary'),('preset','unknown'),('fps',60.0),('tipo','episodio'),('music','untrusted')]:
   b=copy.deepcopy(a);b['peca'][key]=value;b['origem_sha256']=m.digest(m.canonical(b['peca']))
   with self.assertRaises(ValueError):m.decode(m.canonical(b))
  with self.assertRaises(ValueError):m.decode(b'{"schema":2,"schema":3}')
 def test_distinct_and_geometry(self):
  hashes=[]
  for preset in m.PRESETS:
   with tempfile.TemporaryDirectory() as t:
    root=Path(t);r=m.stage(envelope(preset=preset),PIN,root/'gateway-out')
    self.assertEqual(r['frames'],540);self.assertEqual(r['fps'],60)
    self.assertEqual(r['estado'],'cyber_hud_ready')
    q=m.check_local(root/m.STAGE,r,PIN)
    self.assertFalse(q['check_nativo']);self.assertEqual(q['check_nativo_estados']['samples'],540)
    hashes.append(q['check_nativo_estados']['state_sha256'])
  self.assertEqual(len(set(hashes)),len(m.PRESETS))
 def test_validate_only(self):
  with tempfile.TemporaryDirectory() as t:
   root=Path(t);r=m.stage(envelope('validar'),PIN,root/'gateway-out')
   self.assertEqual(r['estado'],'validated');self.assertFalse((root/m.STAGE).exists())
 def test_tamper(self):
  with tempfile.TemporaryDirectory() as t:
   root=Path(t);r=m.stage(envelope(),PIN,root/'gateway-out');st=root/m.STAGE
   with self.assertRaises(ValueError):m.stage(envelope(),PIN,root/'gateway-out')
   with self.assertRaises(ValueError):m.verify_stage(st,r|{'frames':541},PIN)
   (st/'plan.js').write_bytes(b'tamper')
   with self.assertRaises(ValueError):m.verify_stage(st,r,PIN)
if __name__=='__main__':unittest.main()
