import importlib.util
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

HERE=Path(__file__).parent
spec=importlib.util.spec_from_file_location("render_shards",HERE/"render_shards.py")
shards=importlib.util.module_from_spec(spec)

class TestPlan(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        spec.loader.exec_module(shards)

    def test_contiguous_full_coverage(self):
        for frames,parts in [(180,3),(1800,3),(181,3),(5,1)]:
            spans=shards.partition(frames,parts)
            self.assertEqual([i for a,b in spans for i in range(a,b)],list(range(frames)))
            self.assertLessEqual(max(b-a for a,b in spans)-min(b-a for a,b in spans),1)

    def test_invalid_inputs(self):
        for frames,parts in [(0,1),(4,0),(2,3)]:
            with self.assertRaises(ValueError): shards.partition(frames,parts)

    @unittest.skipUnless(shutil.which('ffmpeg') and shutil.which('ffprobe'),'ffmpeg indisponível')
    def test_stream_copy_and_reject_truncated_part(self):
        with tempfile.TemporaryDirectory() as root:
            root=Path(root)
            for i,color in enumerate(('blue','red','green')):
                target=root/f'part-{i}'/'part.mp4'
                target.parent.mkdir()
                subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i',f'color=c={color}:s=64x96:r=30','-frames:v','30','-c:v','libx264','-pix_fmt','yuv420p',str(target)],check=True)
            out=root/'final.mp4'
            shards.assemble(root,out,90,3,30,64,96)
            self.assertEqual(shards.probe(out)['frames'],90)
            def hashes(path):
                data=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-f','framemd5','-'],text=True)
                return [line.rsplit(',',1)[1].strip() for line in data.splitlines() if not line.startswith('#')]
            expected=[h for i in range(3) for h in hashes(root/f'part-{i}'/'part.mp4')]
            self.assertEqual(hashes(out),expected)

            bad=root/'part-1'/'part.mp4'
            subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i','color=c=red:s=64x96:r=30','-frames:v','29','-c:v','libx264','-pix_fmt','yuv420p',str(bad)],check=True)
            with self.assertRaises(ValueError): shards.assemble(root,out,90,3,30,64,96)

if __name__=='__main__': unittest.main()
