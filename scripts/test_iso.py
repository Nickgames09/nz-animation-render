import copy,tempfile,unittest
from pathlib import Path
import nz_isometric_fixture as m
PIN=Path(__file__).resolve().parents[1]/'engines/reel/isometric-gateway/pinned'
def envelope(op='check',preset='caminho'):
 p={'motor':m.MOTOR,'tipo':'prova','fps':60,'tema':'praca-isometrica','preset':preset}
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':'unit-iso-a','motor':m.MOTOR,'peca':'unit-iso','modo':'prova'},'peca':p,'origem_sha256':m.digest(m.canonical(p))}
class Test(unittest.TestCase):
 def test_closed(self):
  x=envelope();self.assertEqual(m.decode(m.canonical(x)),x)
  for k,v in [('texto','bad'),('preset','unknown'),('tema','private'),('fps',60.0),('tipo','episodio'),('assets','bad')]:
   a=copy.deepcopy(x);a['peca'][k]=v;a['origem_sha256']=m.digest(m.canonical(a['peca']))
   with self.assertRaises(ValueError):m.decode(m.canonical(a))
  with self.assertRaises(ValueError):m.decode(b'{"schema":2,"schema":3}')
 def test_native_physics_distinct(self):
  hashes=[]
  for preset in m.PRESETS:
   with tempfile.TemporaryDirectory() as t:
    root=Path(t);r=m.stage(envelope(preset=preset),PIN,root/'out')
    self.assertEqual((r['frames'],r['fps']),(540,60));q=m.check_local(root/m.STAGE,r,PIN)
    self.assertFalse(q['check_nativo']);s=q['check_nativo_estados'];self.assertEqual((s['samples'],s['reverse_seeks']),(540,540))
    hashes.append(s['state_sha256'])
  self.assertEqual(len(set(hashes)),2)
 def test_validate_and_tamper(self):
  with tempfile.TemporaryDirectory() as t:
   root=Path(t);r=m.stage(envelope('validar'),PIN,root/'out');self.assertEqual(r['estado'],'validated');self.assertFalse((root/m.STAGE).exists())
   r=m.stage(envelope(),PIN,root/'out');d=root/m.STAGE
   with self.assertRaises(ValueError):m.stage(envelope(),PIN,root/'out')
   with self.assertRaises(ValueError):m.verify_stage(d,r|{'frames':541},PIN)
   (d/'timeline.js').write_bytes(b'tamper')
   with self.assertRaises(ValueError):m.verify_stage(d,r,PIN)
if __name__=='__main__':unittest.main()
