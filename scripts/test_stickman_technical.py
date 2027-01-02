import unittest,tempfile,copy
from pathlib import Path
import nz_stickman_fixture as m
ROOT=Path(__file__).resolve().parents[1]
def req(preset='passos-curtos',op='check'):
 p={'motor':m.MOTOR,'tipo':'prova','fps':60,'tema':'ensaio-cinematico','preset':preset}
 return dict(schema=2,destino='github-public-review',operacao=op,pedido=dict(schema=1,id='unit-stick-motion',motor=m.MOTOR,peca='unit-study',modo='prova'),peca=p,origem_sha256=m.digest(m.canonical(p)))
class Technical(unittest.TestCase):
 def test_closed(self):
  x=req();self.assertEqual(m.decode(m.canonical(x)),x)
 def test_bad_fields(self):
  for k,v in [('codigo','1'),('preset','other'),('fps',60.0),('tipo','episodio'),('tema','x')]:
   x=req();x['peca'][k]=v;x['origem_sha256']=m.digest(m.canonical(x['peca']))
   with self.assertRaises(ValueError):m.decode(m.canonical(x))
 def test_duplicate(self):
  with self.assertRaises(ValueError):m.decode(b'{"schema":2,"schema":2}')
 def test_hash(self):
  x=req();x['origem_sha256']='0'*64
  with self.assertRaises(ValueError):m.decode(m.canonical(x))
 def test_historical(self):
  r=m.physical(m.originals(ROOT)['timeline.cjs'],ROOT);self.assertEqual(r['events'],44);self.assertEqual(r['states'],540)
 def test_preset_distinct(self):
  a,b=[m.physical(m.compile_timeline(m.originals(ROOT)['timeline.cjs'],p),ROOT) for p in m.PRESETS]
  self.assertEqual((a['events'],b['events']),(48,42));self.assertNotEqual(a['state_sha256'],b['state_sha256']);self.assertNotEqual(a['swing_starts'],b['swing_starts']);self.assertEqual(a['reverse'],540);self.assertEqual(b['reverse'],540)
 def test_staged_tamper(self):
  with tempfile.TemporaryDirectory() as t:
   a=Path(t);r=m.stage(req(),ROOT,a/'out');d=a/m.STAGE
   self.assertEqual(r['frames'],540);self.assertEqual(m.verify_stage(d,r,ROOT),req())
   (d/'timeline.cjs').write_text('tampered')
   with self.assertRaises(ValueError):m.verify_stage(d,r,ROOT)
 def test_validate_and_render(self):
  for op in ('validar','render'):
   with tempfile.TemporaryDirectory() as t:
    a=Path(t);r=m.stage(req(op=op),ROOT,a/'out');self.assertEqual((a/m.STAGE).exists(),op=='render');self.assertEqual(r['render_interval'],{'start_frame':0,'frames':540,'shot_id':None} if op=='render' else None);self.assertFalse(r['publicacao'])
 def test_no_story_prose(self):
  r,f=m.build(req(),m.originals(ROOT));self.assertNotIn(b'VAMOS',f['brief.json']);self.assertNotIn(b'AMANHA',f['brief.json']);self.assertNotIn(b'Regar e seguir',f['brief.json'])
 def test_signature(self):
  self.assertNotEqual(m.signature(req('passos-curtos')),m.signature(req('passos-alternados')))
if __name__=='__main__':unittest.main()
