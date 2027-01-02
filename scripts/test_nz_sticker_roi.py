import unittest
from nz_sticker_roi import sticker_roi
class Decoded(unittest.TestCase):
 def test_shape(self):
  with self.assertRaises(ValueError):sticker_roi(b'',576)
 def test_static(self):
  n=180*320
  with self.assertRaises(ValueError):sticker_roi(bytes(n*576),576)
 def test_moving_props(self):
  n=180*320;raw=bytearray(n*576)
  for f in range(576):raw[f*n+94*180+20]=f%2
  self.assertEqual(sticker_roi(bytes(raw),576)['moving_pairs'],575)
if __name__=='__main__':unittest.main()
