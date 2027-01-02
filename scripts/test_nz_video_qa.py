import importlib.util
import tempfile
import unittest
from fractions import Fraction
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("qa", Path(__file__).with_name("nz-video-qa.py"))
qa = importlib.util.module_from_spec(spec)
spec.loader.exec_module(qa)


def fixture(n=30, rate=30):
    info = {"streams": [{"codec_type":"video", "width":1080, "height":1920,
             "avg_frame_rate":f"{rate}/1", "r_frame_rate":f"{rate}/1",
             "time_base":f"1/{rate*1000}", "nb_frames":str(n),
             "duration":str(n/rate), "codec_name":"h264", "pix_fmt":"yuv420p",
             "sample_aspect_ratio":"1:1"}]}
    return info, [{"best_effort_timestamp": i*1000} for i in range(n)]


class QA(unittest.TestCase):
    def test_30_and_60(self):
        for rate in (30,60):
            info, frames = fixture(rate,rate)
            out=qa.check_video(info,frames,size=(1080,1920),fps=Fraction(rate),count=rate)
            self.assertEqual(out["encoded_frames"],rate)
            self.assertEqual(out["max_pts_drift_ms"],0)

    def test_clay_animation_15_poses_30_encoded(self):
        info, frames=fixture()
        out=qa.check_video(info,frames,native_fps=Fraction(15))
        self.assertEqual(out["native_fps_declared"],"15")
        self.assertEqual(out["encoded_fps"],"30")

    def test_bad_pts_duplicate_gap_and_drift(self):
        for transform in (lambda i:i//2*2000,lambda i:i*1000+(1000 if i>=10 else 0),
                          lambda i:i*1001+min(i,29)*3,lambda i:i*1000+200):
            info, frames=fixture()
            for i,f in enumerate(frames):
                f["best_effort_timestamp"]=transform(i)
            with self.assertRaises(ValueError): qa.check_video(info,frames)

    def test_incomplete(self):
        info, frames=fixture()
        for n in (0,29):
            with self.assertRaises(ValueError): qa.check_video(info,frames[:n])
        with self.assertRaises(ValueError): qa.check_video(info,frames,count=45)

    def test_audio_length(self):
        info, frames=fixture()
        info["streams"].append({"codec_type":"audio","duration":"0.7"})
        with self.assertRaises(ValueError): qa.check_video(info,frames)

    def test_bad_format(self):
        for k,v in (("width",720),("codec_name","av1"),("pix_fmt","yuv444p"),
                    ("sample_aspect_ratio","4:3"),("side_data_list",[{"rotation":90}])):
            info, frames=fixture()
            info["streams"][0][k]=v
            with self.assertRaises(ValueError): qa.check_video(info,frames)

    def test_failed_report(self):
        import json
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/"video.mp4"
            r=Path(tmp)/"report.json"
            self.assertEqual(qa.main([str(p),"--report",str(r)]),1)
            self.assertEqual(json.loads(r.read_text())["qa_tecnico"],"FAIL")
            p.write_bytes(b"x")
            with patch.object(qa,"run_probe",return_value=fixture()), patch.object(qa,"inspect_pixels",side_effect=ValueError("freeze")):
                self.assertEqual(qa.main([str(p),"--report",str(r)]),1)
            self.assertFalse(json.loads(r.read_text())["publicacao"])

if __name__=="__main__": unittest.main()
