import unittest
import prepare_vendor as p
class TestVendor(unittest.TestCase):
 def test_arbitrary_tarball_rejected(self):
  for data in [b'',b'not package',b'evil',b'x'*100]:
   with self.subTest(data=data[:8]),self.assertRaises(ValueError):p.validate(data)
if __name__=='__main__':unittest.main()
