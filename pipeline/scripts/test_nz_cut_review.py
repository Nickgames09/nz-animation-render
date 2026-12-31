import unittest
from fractions import Fraction
from nz_cut_review import build_cut_samples, validate_timestamps

class ReviewTests(unittest.TestCase):
    def test_cuts_are_frame_accurate(self):
        plan={'planos':[{'id':'entrada','frames':10},{'id':'acao','frames':4},{'id':'fim','frames':2}]}
        total, cuts=build_cut_samples(plan, radius=3)
        self.assertEqual(total,16)
        self.assertEqual(cuts[0]['boundary'],10)
        self.assertEqual(cuts[0]['frames'],[7,9,10,12])
        self.assertEqual(cuts[1]['frames'],[11,13,14,15])
    def test_no_crossing_neighbor_shots(self):
        total,cuts=build_cut_samples({'planos':[{'id':'x','frames':1},{'id':'y','frames':1},{'id':'z','frames':1}]},radius=3)
        self.assertEqual(cuts[0]['frames'],[0,0,1,1])
        self.assertEqual(cuts[1]['frames'],[1,1,2,2])
    def test_fail_closed_bad_input(self):
        for bad in [[],[{'id':'a','frames':False}],[{'id':'a','frames':0}],[{'id':'a','frames':1},{'id':'a','frames':2}],[{'id':'a','frames':1.3}],[{'id':'a','frames':40001}]]:
            with self.assertRaises(ValueError):build_cut_samples({'planos':bad})
    def test_mismatch_frame_count_and_variable_timestamps(self):
        with self.assertRaises(ValueError):validate_timestamps(['0.0','0.033333'],3,Fraction(30))
        with self.assertRaises(ValueError):validate_timestamps(['0.0','0.011','0.066667'],3,Fraction(30))
    def test_timestamp_nonzero_start(self):
        validate_timestamps(['0.100000','0.133333','0.166667'],3,Fraction(30))


class EndToEndTests(unittest.TestCase):
    def test_local_render_and_mismatch(self):
        import json, shutil, subprocess, tempfile
        from pathlib import Path
        from nz_cut_review import make_review
        if not shutil.which('ffmpeg') or not shutil.which('ffprobe'):
            self.skipTest('FFmpeg not available')
        with tempfile.TemporaryDirectory() as d:
            d=Path(d);video=d/'video.mp4';plan=d/'plan.json'
            subprocess.run(['ffmpeg','-v','error','-f','lavfi','-i','color=red:s=108x192:r=30:d=0.2','-c:v','libx264','-pix_fmt','yuv420p','-an',str(video)],check=True)
            plan.write_text(json.dumps({'planos':[{'id':'um','frames':3},{'id':'dois','frames':3}]}))
            q=make_review(video,plan,d/'ok',30)
            self.assertEqual(q['actual_frames'],6);self.assertEqual(q['artistic_qa'],'pending');self.assertFalse(q['publication'])
            self.assertTrue((d/'ok/cuts-01.jpg').is_file());self.assertTrue(q['warnings'])
            with self.assertRaises(FileExistsError): make_review(video,plan,d/'ok',30)
            plan.write_text(json.dumps({'planos':[{'id':'um','frames':3},{'id':'dois','frames':2}]}))
            with self.assertRaises(ValueError):make_review(video,plan,d/'bad',30)
            self.assertEqual(json.loads((d/'bad/cut-review.json').read_text())['status'],'failed')

if __name__=='__main__':unittest.main()
