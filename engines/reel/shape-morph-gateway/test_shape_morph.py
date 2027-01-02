import hashlib,json,unittest,subprocess,tempfile
from pathlib import Path
import nz_shape_morph_fixture as M
ROOT=Path(__file__).parent
def envelope(trilha='vitrais',paleta='oceano'):
 p={'motor':M.MOTOR,'tipo':'prova','fps':60,'parametros':{'trilha':trilha,'paleta':paleta}}
 return dict(schema=2,destino='github-public-review',operacao='check',pedido=dict(schema=1,id='unit-morph',motor=M.MOTOR,peca='unit-morph',modo='prova'),peca=p,origem_sha256=M.digest(M.canonical(p)))
class ShapeContract(unittest.TestCase):
 def test_compiler_new_sequence_and_pin(self):
  x=envelope();s=M.compile_source((ROOT/'scene-original.js').read_bytes(),(ROOT/'upstream-story.js').read_bytes())
  self.assertEqual(s.count(b'RS.define('),1)
  self.assertNotIn(b'rocket',s.lower());self.assertNotIn(b'cues()',s)
  self.assertEqual(M.plan(x)[0]['morph']['trilha'],'vitrais')
  self.assertEqual(sum(i['frames'] for i in M.plan(x)[1]),576)
  with self.assertRaises(ValueError):M.compile_source(b'changed',(ROOT/'upstream-story.js').read_bytes())
 def test_input_fail_closed(self):
  for t,p in [('bird','oceano'),('vitrais','<script>'),('vitrais',5)]:
   with self.assertRaises(ValueError):M.decode(M.canonical(envelope(t,p)))
  x=envelope();x['peca']['parametros']['code']='x';x['origem_sha256']=M.digest(M.canonical(x['peca']))
  with self.assertRaises(ValueError):M.decode(M.canonical(x))
  x=envelope();x['origem_sha256']='0'*64
  with self.assertRaises(ValueError):M.decode(M.canonical(x))
 def test_originality_signature_not_color(self):
  self.assertEqual(M.signature(envelope('vitrais','oceano')),M.signature(envelope('vitrais','ambar')))
  self.assertNotEqual(M.signature(envelope('vitrais','oceano')),M.signature(envelope('orbita','oceano')))
 def test_state_all_boundaries(self):
  with tempfile.TemporaryDirectory() as d:
   d=Path(d)
   for t in M.TRAILS:
    x=envelope(t);b,_=M.plan(x);(d/'brief.json').write_bytes(M.canonical(b));(d/'story.js').write_bytes(M.compile_source((ROOT/'scene-original.js').read_bytes(),(ROOT/'upstream-story.js').read_bytes()))
    out=subprocess.run(['node',str(ROOT/'check.cjs'),str(d/'story.js'),str(d/'brief.json')],capture_output=True,text=True,timeout=45)
    self.assertEqual(out.returncode,0,out.stderr)
    q=json.loads(out.stdout);self.assertEqual(q['frames'],576);self.assertEqual(q['intersections'],0);self.assertEqual(q['reverse'],576);self.assertLess(q['maxAreaError'],1e-8);self.assertGreater(q['moving'] ,570)
if __name__=='__main__':unittest.main()
