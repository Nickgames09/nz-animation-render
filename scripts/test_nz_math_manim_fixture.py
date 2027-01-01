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
 def test_math_context_is_bound_and_materialized_before_runtime(self):
  import hashlib
  x=env('check');r,files=m.build(x,m.original(ROOT))
  self.assertIn('context.js',files)
  self.assertEqual(r['context_sha256'],digest(files['context.js']))
  self.assertEqual(r['stage_hashes']['context.js'],r['context_sha256'])
  self.assertIn(b'willReadFrequently:true',files['context.js'])
  self.assertIn(b"HTMLCanvasElement.prototype.getContext",files['context.js'])
  with self.assertRaises(ValueError):m.check_bundle(r,{**files,'context.js':files['context.js']+b' '},m.original(ROOT))
  with tempfile.TemporaryDirectory() as td:
   k=Path(td);(k/'template').mkdir()
   original=b'<!doctype html>\n<canvas id="c"></canvas>\n<script src="brief.js"></script>\n<script src="../kit/story-kit.js"></script>\n'
   (k/'template/index.html').write_bytes(original);(k/'LICENSE').write_text('test-only')
   h=m.materialize_math_kit(k,files)
   actual=(k/'nz/index.html').read_bytes()
   self.assertEqual(h,digest(actual));self.assertEqual((k/'template/index.html').read_bytes(),original)
   self.assertEqual((k/'nz/context.js').read_bytes(),files['context.js'])
   self.assertEqual(actual.count(b'<script src="context.js"></script>'),1)
   self.assertLess(actual.index(b'context.js'),actual.index(b'brief.js'))
   self.assertLess(actual.index(b'context.js'),actual.index(b'story-kit.js'))
 def test_intro_camera_tracks_the_whole_geometry(self):
  import subprocess
  r,f=m.build(env('check'),m.original(ROOT))
  code="""const vm=require('node:vm'),a=require('node:assert/strict');
  const brief=JSON.parse(process.argv[1]),source=JSON.parse(process.argv[2]);
  const c={RS:{story:brief,clamp:x=>Math.max(0,Math.min(1,x)),lerp:(a,b,t)=>a+(b-a)*t,define:d=>{}},NZ_AREA_TEST:true};vm.createContext(c);vm.runInContext(source,c);
  const state=c.NZ_AREA_TEST.state;
  a.equal(state(0).introLift,120);
  for(let i=1;i<=165;i++){const prior=state((i-1)/60).introLift,v=state(i/60).introLift;a.ok(Number.isFinite(v)&&prior-v>0&&prior-v<1);}
  for(let i=165;i<576;i++)a.equal(state(i/60).introLift,0);
  """
  subprocess.run(['node','-e',code,f['brief.json'].decode(),json.dumps(f['story.js'].decode())],check=True)
  self.assertIn(b'g.translate(0,introLift(t))',f['story.js'])
 def test_original_source_pin_and_variation(self):
  a=m.original(ROOT);b=m.compile_source(a);self.assertNotEqual(a,b)
  with self.assertRaises(ValueError):m.compile_source(a+b' ')
  x,f=m.build(env(),a);y,g=m.build(env(base=361),a);self.assertNotEqual(x['sha256_peca_canonica'],y['sha256_peca_canonica']);self.assertEqual(f['story.js'],g['story.js']);self.assertNotEqual(f['config.json'],g['config.json'])
if __name__=='__main__':unittest.main()
