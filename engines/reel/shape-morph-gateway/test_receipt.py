import unittest
from pathlib import Path
import nz_shape_morph_fixture as M
from test_shape_morph import envelope
class ReceiptTests(unittest.TestCase):
 def test_binds_bytes_and_rejects_forgery(self):
  root=Path(__file__).parent;src=(root/'scene-original.js').read_bytes();up=(root/'upstream-story.js').read_bytes()
  x=envelope();r,f=M.build(x,src,up)
  self.assertEqual(M.check_bundle(r,f,src,up),x)
  self.assertEqual(r['publicacao'],False);self.assertEqual(r['render_executado'],False)
  for name in f:
   damaged=dict(f);damaged[name]+=b' '
   with self.assertRaises(ValueError):M.check_bundle(r,damaged,src,up)
  rr=dict(r,publicacao=True)
  with self.assertRaises(ValueError):M.check_bundle(rr,f,src,up)
if __name__=='__main__':unittest.main()
