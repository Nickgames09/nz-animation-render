import unittest,tempfile,pathlib
import qa
class QA(unittest.TestCase):
 def test_unique(self):
  good=('\n'.join(f'{i}, {i:032x}' for i in range(540))+'\n').encode();self.assertEqual(len(qa.unique(good)),540)
  with self.assertRaises(ValueError):qa.unique(good.replace(b'0000000000000000000000000000021b',b'00000000000000000000000000000000'))
 def test_gate(self):
  with tempfile.TemporaryDirectory() as t:
   p=pathlib.Path(t)/'g';p.write_text('frame= 540 ');self.assertTrue(qa.gate(p))
   for bad in ['frame= 539','frame= 540 freeze_start: 3','frame= 540 black_start: 0']:
    p.write_text(bad)
    with self.assertRaises(ValueError):qa.gate(p)
if __name__=='__main__':unittest.main()
