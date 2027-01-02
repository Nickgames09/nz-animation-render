import json, hashlib, pathlib, unittest, subprocess,tempfile
import nz_flat_fish_fixture as F
HERE=pathlib.Path(__file__).parent
SRC=(HERE/'scene-original.js').read_bytes();UP=(HERE/'upstream-story.js').read_bytes()
def request(trajeto='ondas'):
 p={'motor':'reel-skills-flat-vector','tipo':'prova','fps':60,'parametros':{'especie':'peixe-voador','acao':'nadar','trajeto':trajeto}}
 return {'schema':2,'destino':'github-public-review','operacao':'check','pedido':{'schema':1,'id':'nz-peixe-nativo-teste','motor':p['motor'],'peca':'nz-peixe-nativo-teste','modo':'prova'},'peca':p,'origem_sha256':F.digest(F.canonical(p))}
class Fish(unittest.TestCase):
 def test_context_wrapper_does_not_force_color_space(self):
  code=(HERE/'prepare.py').read_text()
  start=code.index("CONTEXT=b")
  end=code.index("def main()",start)
  block=code[start:end]
  self.assertNotIn("colorSpace:'srgb'",block)
  self.assertIn("willReadFrequently:true",block)
 def test_renderer_probe_before_ffmpeg_install(self):
  workflow=HERE/'workflow.yml' if (HERE/'workflow.yml').is_file() else HERE.parents[2]/'.github/workflows/nz-flat-fish-library.yml'
  w=workflow.read_text();self.assertGreater(w.index('sudo apt-get install'),w.index('node engines/reel/flat-fish-gateway/browser-render.mjs'))
  js=(HERE/'browser-render.mjs').read_text();self.assertIn('probeNativeCanvas',js);self.assertIn("page.goto('./kit/nz/index.html'",js)
 def test_context_forwards_type_and_options_exactly(self):
  import ast
  code=(HERE/'prepare.py').read_text();node=next(x for x in ast.parse(code).body if isinstance(x,ast.Assign) and any(isinstance(a,ast.Name) and a.id=='CONTEXT' for a in x.targets))
  wrapper=ast.literal_eval(node.value).decode()
  js="""const assert=require('node:assert/strict');global.window=global;global.HTMLCanvasElement=class{getContext(type,options){assert.equal(type,'2d');assert.equal(options.willReadFrequently,true);assert.equal(options.alpha,false);return {ok:true}}};"""+wrapper+"""assert.equal(new HTMLCanvasElement().getContext('2d',{alpha:false}).ok,true);"""
  p=subprocess.run(['node','-e',js],capture_output=True,text=True);self.assertEqual(p.returncode,0,p.stderr)
 def test_closed_request(self):
  for trail in F.TRACKS:
   x=request(trail);self.assertEqual(F.decode(F.canonical(x)),x)
  for updates in ({'especie':'tubarao'},{'trajeto':'../x'},{'acao':'voar'},{'script':'alert(1)'}):
   x=request();x['peca']['parametros'].update(updates);x['origem_sha256']=F.digest(F.canonical(x['peca']))
   with self.assertRaises(ValueError):F.decode(F.canonical(x))
 def test_source_hash_and_original_geometry(self):
  code=F.compile_source(SRC,UP);self.assertIn(b'function fish(g,t,p)',code);self.assertIn(b'oval(g,0,0,86,36,C.red)',code)
  self.assertNotIn(b"RS.rocket(",code);self.assertNotIn(b"2.57,7.0",code);self.assertNotIn(b"'planar','voltar'",code)
  with self.assertRaises(ValueError):F.compile_source(SRC+b' ',UP)
 def test_receipt_regeneration(self):
  x=request();r,f=F.build(x,SRC,UP);self.assertEqual(f['story.js'],F.compile_source(SRC,UP))
  self.assertFalse(r['publicacao']);self.assertFalse(r['render_executado']);self.assertEqual(r['frames'],576)
  F.check_bundle(r,f,SRC,UP)
  r['render_executado']=True
  with self.assertRaises(ValueError):F.check_bundle(r,f,SRC,UP)
 def test_distinct_motion_signatures(self):
  self.assertEqual(len({F.signature(request(x)) for x in F.TRACKS}),3)
 def test_geometry_all_native_states(self):
  with tempfile.TemporaryDirectory() as d:
   root=pathlib.Path(d)
   for t in F.TRACKS:
    _,f=F.build(request(t),SRC,UP)
    for n in ('story.js','brief.json'):(root/n).write_bytes(f[n])
    p=subprocess.run(['node',str(HERE/'check.cjs'),str(root/'story.js'),str(root/'brief.json')],capture_output=True,text=True)
    self.assertEqual(p.returncode,0,p.stderr);r=json.loads(p.stdout);self.assertEqual(r['states'],576);self.assertEqual(r['reverse'],576)
if __name__=='__main__':unittest.main()
