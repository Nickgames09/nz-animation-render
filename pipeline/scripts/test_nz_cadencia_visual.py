#!/usr/bin/env python3
import unittest
import numpy as np
from nz_cadencia_visual import timing, motion_summary
class TestCadence(unittest.TestCase):
    def test_30_and_60(self):
        for fps in (30,60):
            d=timing(np.arange(fps*2)/fps,fps,fps*2)
            self.assertTrue(d["cfr"]);self.assertEqual(d["gaps"],[])
    def test_missing_pts(self):
        d=timing([0,1/30,3/30,4/30],30,5)
        self.assertFalse(d["cfr"]);self.assertEqual(d["gaps"],[1])
    def test_near_still_alternates(self):
        d=motion_summary([0.02,1.5]*29,[0.,0.2]*29,30)
        self.assertGreater(d["quase_parados_pct"],40)
        self.assertIn("alternancia_de_possivel_pose_repetida",d["avisos"])
    def test_intentional_hold(self):
        d=motion_summary([0.01]*45,[0.]*45,30)
        self.assertEqual(d["maior_hold_s"],1.5);self.assertIn("hold_longo_revisar_arte",d["avisos"])
    def test_moving(self):
        d=motion_summary([2.0]*100,[0.2]*100,30);self.assertEqual(d["avisos"],[])
if __name__=="__main__":unittest.main()
