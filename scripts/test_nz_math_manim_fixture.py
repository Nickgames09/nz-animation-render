import json, tempfile, unittest
from pathlib import Path
from nz_bar_race_fixture import canonical,digest
try:import nz_math_manim_fixture as m
except ImportError:m=None
ROOT=Path(__file__).resolve().parents[1]
MOTOR='reel-skills-math-manim'
def env(op='validar',base=360,altura=250,inclinacao=128,id='unit-math',slug='unit-math'):
 p={'motor':MOTOR,'tipo':'prova','fps':60,'parametros':{'base':base,'altura':altura,'inclinacao':inclinacao}}
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':id,'motor':MOTOR,'peca':slug,'modo':'prova'},'peca':p,'origem_sha256':digest(canonical(p))}
class Math(unittest.TestCase):
 def setUp(self):self.assertIsNotNone(m,'Math bridge unavailable')
 def test_closed_validation_and_hash(self):
  self.assertEqual(m.decode(canonical(env())),env())
  for x in (env(base=340),env(altura=271),env(inclinacao=119),env(base=True),env(base=370,altura=260,inclinacao=140)):
   with self.assertRaises(ValueError):m.decode(canonical(x))
  x=env();x['peca']['parametros']['script']='bad';x['origem_sha256']=digest(canonical(x['peca']))
  with self.assertRaises(ValueError):m.decode(canonical(x))
 def test_stage_binding_and_clock(self):
  for op in ('validar','check','render'):
   with tempfile.TemporaryDirectory() as td:
    out=Path(td)/'out';out.mkdir();r=m.stage(m.decode(canonical(env(op))),ROOT,out);self.assertEqual(r['frames'],576);self.assertFalse(r['render_executado'])
    stage=Path(td)/'math-manim-stage'
    self.assertEqual(stage.exists(),op!='validar')
    if stage.exists():
     actual={p.name:p.read_bytes() for p in stage.iterdir()}
     self.assertEqual(m.check_bundle(r,actual,m.original(ROOT))[0],env(op))
     with self.assertRaises(ValueError):m.check_bundle(r,{**actual,'story.js':actual['story.js']+b' '},m.original(ROOT))
     self.assertEqual(r['planos'][-1]['start_frame']+r['planos'][-1]['frames'],576)
 def test_all_boundary_geometry(self):
  states=m.check_boundaries(m.original(ROOT))
  self.assertEqual(len(states),9)
  for s in states:
   self.assertEqual(s['samples'],576);self.assertEqual(s['reverseChecks'],576);self.assertEqual(s['areaChecks'],576);self.assertEqual(s['collision'],0);self.assertTrue(s['endpoint'])
 def test_original_source_pin_and_variation(self):
  a=m.original(ROOT);b=m.compile_source(a);self.assertNotEqual(a,b)
  with self.assertRaises(ValueError):m.compile_source(a+b' ')
  x,f=m.build(env(),a);y,g=m.build(env(base=361),a);self.assertNotEqual(x['sha256_peca_canonica'],y['sha256_peca_canonica']);self.assertEqual(f['story.js'],g['story.js']);self.assertNotEqual(f['config.json'],g['config.json'])
if __name__=='__main__':unittest.main()
