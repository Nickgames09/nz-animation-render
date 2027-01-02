import copy,json,tempfile,unittest,os
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
MOTOR='reel-skills-pixel-16bit'
def module():
 import nz_pixel16_fixture as m
 return m
def env(variant='trilha-media',op='check',id='unit-pixel-a',slug='unit-pixel'):
 m=module();p={'motor':MOTOR,'tipo':'prova','fps':60,'parametros':{'trajeto':variant}}
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':id,'peca':slug,'motor':MOTOR,'modo':'prova'},'peca':p,'origem_sha256':m.digest(m.canonical(p))}
class Pixel(unittest.TestCase):
 def test_contract_route_exists(self):
  self.assertTrue((ROOT/'scripts/nz_pixel16_fixture.py').is_file(),'closed native Pixel adapter not implemented')
  m=module()
  for op in ('validar','check','render'):
   x=env(op=op);self.assertEqual(m.decode(m.canonical(x)),x)
   with tempfile.TemporaryDirectory() as t:
    out=Path(t)/'gateway-out';out.mkdir();r=m.stage(x,ROOT,out)
    self.assertEqual(r['frames'],660);self.assertEqual(r['fps'],60);self.assertFalse(r['publicacao']);self.assertFalse(r['render_executado'])
    self.assertEqual((Path(t)/'pixel-16bit-stage').exists(),op!='validar')
 def test_closed_invalid(self):
  m=module()
  for token in ('original','lanterna','https://example.invalid',True,26,None):
   x=env(token)
   with self.assertRaises((ValueError,TypeError)):m.decode(m.canonical(x))
  x=env();x['peca']['parametros']['texto']='free';x['origem_sha256']=m.digest(m.canonical(x['peca']))
  with self.assertRaises(ValueError):m.decode(m.canonical(x))
  x=env();x['origem_sha256']='0'*64
  with self.assertRaises(ValueError):m.decode(m.canonical(x))
 def test_distinct_physics_and_tamper(self):
  m=module();src,h=m.originals(ROOT);a=env('trilha-media');b=env('trilha-distante',id='unit-pixel-b',slug='unit-pixel-b')
  ra,fa=m.build(a,src,h);rb,fb=m.build(b,src,h)
  self.assertNotEqual(m.signature(a),m.signature(b));self.assertNotEqual(fa['brief.json'],fb['brief.json'])
  self.assertEqual(m.check_bundle(ra,fa,src,h),a)
  with self.assertRaises(ValueError):m.check_bundle(ra,{**fa,'brief.json':fb['brief.json']},src,h)
  with self.assertRaises(ValueError):m.build(a,src+b' ',h)
 def test_source_native_all_presets(self):
  m=module();cases=m.check_boundaries(*m.originals(ROOT))
  self.assertEqual(len(cases),3);self.assertEqual(len({c['trajectory_sha256'] for c in cases}),3)
  for c in cases:
   self.assertEqual(c['samples'],660);self.assertEqual(c['reverse'],660);self.assertEqual(c['state_unique'],660)
   self.assertGreaterEqual(c['contacts'],660);self.assertEqual(c['wet_planted'],0);self.assertGreater(c['carry_contacts'],80)
   self.assertLessEqual(c['max_step'],3);self.assertLess(c['max_transition'],.12);self.assertGreater(c['pixel_draws'],660*100)
 def test_archive_lock(self):
  m=module();archive=os.getenv('NZ_BAR_TEST_ARCHIVE')
  if not archive:self.skipTest('local source archive optional; actual CI uses pinned checkout')
  with tempfile.TemporaryDirectory() as t:
   root=Path(t);out=root/'gateway-out';out.mkdir();x=env();r=m.stage(x,ROOT,out);rec=out/'receipt.json';rec.write_bytes(m.canonical(r))
   checks=m.check_kit(None,Path(archive),root/'pixel-16bit-stage',rec);self.assertEqual(checks['boundary_cases'],3);rr=json.loads(rec.read_text());self.assertFalse(rr['kit_checkout']);self.assertFalse(rr['render_executado'])
if __name__=='__main__':unittest.main()
