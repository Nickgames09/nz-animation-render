import unittest,json
from qa_failure import events
class Test(unittest.TestCase):
 def test_pass(self):self.assertFalse(events('frame=240 time=00:00:04')['blocked'])
 def test_freeze(self):
  r=events('[freezedetect @ 0x] freeze_start: 0.6\n[freezedetect @ 0x] freeze_duration: 0.58\n[freezedetect @ 0x] freeze_end: 1.18')
  self.assertTrue(r['blocked']); self.assertEqual(r['freeze_start'],[.6]);self.assertEqual(r['freeze_duration'],[.58]);self.assertEqual(r['freeze_end'],[1.18])
 def test_black(self):
  r=events('[blackdetect @ 0x] black_start:0 black_end:0.2 black_duration:0.2')
  self.assertTrue(r['blocked']); self.assertEqual(r['black_start'],[0.]);self.assertEqual(r['black_end'],[.2])
 def test_open_freeze(self):self.assertTrue(events('freeze_start: 3.45')['blocked'])
 def test_malformed_numeric_still_blocks(self):self.assertTrue(events('freeze_start: unknown')['blocked'])
 def test_end_only_not_new_gate(self):self.assertFalse(events('freeze_end: 2')['blocked'])
 def test_redact_non_events(self):self.assertEqual(events('irrelevant secret\n[freezedetect @ x] freeze_start: 1')['lines'],['[freezedetect @ x] freeze_start: 1'])
