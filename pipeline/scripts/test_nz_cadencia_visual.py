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



class TestRegression(unittest.TestCase):
    def test_drift(self):
        # Every step passes a 1ms tolerance but the middle is 25ms late.
        pts=np.arange(101)/30+np.minimum(np.arange(101),100-np.arange(101))*.0005
        self.assertFalse(timing(pts,30,101)["cfr"])
    def test_offset_and_rounding(self):
        self.assertTrue(timing(np.round(12+np.arange(180)/60,6),60,180)["cfr"])
    def test_nan(self):
        self.assertFalse(timing([0,float("nan"),2/30],30,3)["cfr"])
    def test_audio_only(self):
        from unittest.mock import patch
        from nz_cadencia_visual import analyze
        with patch("subprocess.check_output",return_value=b'{"streams":[]}'):
            with self.assertRaisesRegex(ValueError,"vídeo"):
                analyze("audio.wav",30,30)

    def test_missing_timestamp(self):
        from unittest.mock import patch
        from nz_cadencia_visual import analyze
        with patch("subprocess.check_output",return_value=b'{"streams":[{}],"frames":[{}]}'):
            with self.assertRaisesRegex(ValueError,"timestamp"):
                analyze("sempts.mp4",30,30)

if __name__=="__main__":unittest.main()
