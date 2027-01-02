"""Observed cross-V8 ULP regression; no raster, browser or media. State hashes below
were independently reproduced from the actual failed browser aggregate and Node.
The plan quantizes y/r before any drawing, not the QA comparison.
"""
import json,subprocess,tempfile,unittest
from pathlib import Path
import nz_crt_matrix_fixture as C
from test_crt_matrix_technical import req
ROOT=Path(__file__).resolve().parents[1]
# These full hashes match the corrected numerical states across both independent
# V8 runtimes. No field masking, approximate comparison, or tolerance in hash QA.
EXPECTED={'barras-moveis':'2eff8bb1cfc9669d44838c401ceed28d07fca8d4cda928e1594708abafcdd228',
          'aneis-moveis':'c841f7c210a97d00f9b2ed677be103e4984140b7aeec962e2db3d9e43acbc951'}
class CrossRuntime(unittest.TestCase):
 def test_exact_corrected_state_hash_both_presets(self):
  src=C.originals(ROOT)
  for preset,expected in EXPECTED.items():
   with self.subTest(preset=preset):
    _,f=C.build(req(preset),src)
    q=C.physical(f['plan.cjs'],ROOT)
    self.assertEqual(q['state_sha256'],expected)
    self.assertEqual((q['states'],q['unique'],q['reverse'],q['physical']),(540,540,540,539))
 def test_quantization_is_actual_geometry_only_and_strict(self):
  src=C.originals(ROOT)
  for preset in EXPECTED:
   with self.subTest(preset=preset),tempfile.TemporaryDirectory() as t:
    _,f=C.build(req(preset),src)
    p=Path(t)/'plan.cjs';p.write_bytes(f['plan.cjs'])
    js="""const a=require(process.argv[1]),cfg=JSON.parse(process.argv[2]),assert=require('node:assert/strict');
let maxY=0,maxR=0;for(let i=0;i<540;i++){const q=a.at(i/60),t=i/60,progress=t/9,x=cfg.x0+cfg.dx*progress,y=cfg.y0+cfg.amp*Math.sin(t*cfg.freq),r=cfg.r+4*Math.sin(t*.61),phase=t*cfg.rate;
assert.deepEqual(q,{t,progress,x,y:Number(y.toFixed(9)),r:Number(r.toFixed(9)),phase,mode:cfg.mode});maxY=Math.max(maxY,Math.abs(q.y-y));maxR=Math.max(maxR,Math.abs(q.r-r));}
assert(maxY>0&&maxY<5.01e-10&&maxR>0&&maxR<5.01e-10);console.log(JSON.stringify({maxY,maxR}));"""
    q=json.loads(subprocess.check_output(['node','-e',js,str(p),json.dumps(C.PRESETS[preset])],text=True))
    self.assertLess(q['maxY'],5.01e-10);self.assertLess(q['maxR'],5.01e-10)
if __name__=='__main__':unittest.main()

