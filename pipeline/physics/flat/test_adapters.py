import unittest
from audit_native_motion import native_root_trace,audit_rigid
class AdapterTest(unittest.TestCase):
 def test_30fps_existing_export_mapping(self):
    m=[{'t':i/30,'pass':'fixture','z':i/30} for i in range(90)]
    p={'fps':30,'dimensions':2,'expected_frame_count':90,'require_frame_index':True,'actors':{'rigid':{'max_speed':2,'max_accel':5,'max_braking':5}}}
    r=audit_rigid(m,('z',None),p);self.assertEqual(r['status'],'objective_checks_passed');self.assertAlmostEqual(r['metrics']['rigid.speed'],1);self.assertIn('ground_contact',r['not_evaluated']['rigid']);self.assertFalse(r['publication'])
 def test_missing_shot_or_nonfinite_root(self):
    for f in ({'t':0,'z':1},{'t':0,'shot':'fixture','z':float('nan')}):
      with self.assertRaises(ValueError):native_root_trace([f],('z',None),30)
if __name__=='__main__':unittest.main()
