import copy,tempfile,unittest
from pathlib import Path
import nz_ui_launch_fixture as m
PIN=Path(__file__).resolve().parents[1]/'engines/reel/ui-launch-gateway/pinned'
def envelope(op='check',preset='revisao'):
 p={'motor':m.MOTOR,'tipo':'prova','fps':60,'tema':'interface-ficticia','preset':preset}
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':'unit-ui-a','motor':m.MOTOR,'peca':'unit-ui','modo':'prova'},'peca':p,'origem_sha256':m.digest(m.canonical(p))}
class Test(unittest.TestCase):
 def test_closed(self):
  x=envelope();self.assertEqual(m.decode(m.canonical(x)),x)
  for k,v in [('texto','bad'),('preset','unknown'),('tema','bad'),('fps',60.0),('tipo','episodio'),('brand','bad')]:
   a=copy.deepcopy(x);a['peca'][k]=v;a['origem_sha256']=m.digest(m.canonical(a['peca']))
   with self.assertRaises(ValueError):m.decode(m.canonical(a))
  with self.assertRaises(ValueError):m.decode(b'{"schema":2,"schema":3}')
 def test_distinct_and_geometry(self):
  out=[]
  for preset in m.PRESETS:
   with tempfile.TemporaryDirectory() as t:
    r=m.stage(envelope(preset=preset),PIN,Path(t)/'out');self.assertEqual(r['frames'],540);self.assertFalse(r['historical_byte_match_certified'])
    q=m.check_local(Path(t)/m.STAGE,r,PIN);s=q['check_nativo_estados'];self.assertEqual(s['samples'],540);self.assertFalse(q['check_nativo'])
    out.append((s['sequence'],s['state_sha256']))
  self.assertEqual(len(set(v[0] for v in out)),2);self.assertEqual(len(set(v[1] for v in out)),2)
 def test_validate_and_tamper(self):
  with tempfile.TemporaryDirectory() as t:
   root=Path(t);r=m.stage(envelope('validar'),PIN,root/'out');self.assertEqual(r['estado'],'validated');self.assertFalse((root/m.STAGE).exists())
   r=m.stage(envelope(),PIN,root/'out');d=root/m.STAGE
   with self.assertRaises(ValueError):m.stage(envelope(),PIN,root/'out')
   with self.assertRaises(ValueError):m.verify_stage(d,r|{'historical_byte_match_certified':True},PIN)
   (d/'scene.js').write_bytes(b'altered')
   with self.assertRaises(ValueError):m.verify_stage(d,r,PIN)
if __name__=='__main__':unittest.main()
