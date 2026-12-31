import json, subprocess, tempfile, unittest
from pathlib import Path
from nz_geo_color import convert

def probe(path):
    return json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(path)]))['streams'][0]

class ColorTest(unittest.TestCase):
    def test_pinned_canvas_conversion(self):
        with tempfile.TemporaryDirectory() as d:
            source=Path(d)/'canvas.mp4'; out=Path(d)/'bt709.mp4'
            subprocess.run(['ffmpeg','-v','error','-f','lavfi','-i','testsrc2=size=64x96:rate=30','-frames:v','12','-c:v','libx264','-colorspace','bt470bg','-color_range','tv',str(source)],check=True)
            before=source.read_bytes()
            convert(source,out)
            v=probe(out)
            self.assertEqual([v[k] for k in ['color_space','color_primaries','color_transfer']],['bt709']*3)
            self.assertEqual(v['nb_frames'],'12')
            self.assertEqual(source.read_bytes(),before)
            self.assertEqual((v['width'],v['height']),(64,96))
            with self.assertRaises(ValueError):convert(out,Path(d)/'double.mp4')
    def test_full_range_pinned_canvas_conversion(self):
        with tempfile.TemporaryDirectory() as d:
            source=Path(d)/'canvas-full.mp4'; out=Path(d)/'bt709.mp4'
            subprocess.run(['ffmpeg','-v','error','-f','lavfi','-i','testsrc2=size=64x96:rate=30','-frames:v','12','-c:v','libx264','-colorspace','bt470bg','-color_range','pc',str(source)],check=True)
            convert(source,out)
            v=probe(out)
            self.assertEqual([v[k] for k in ['color_space','color_primaries','color_transfer','color_range']],['bt709','bt709','bt709','tv'])
            self.assertEqual(v['nb_frames'],'12')
if __name__=='__main__':unittest.main()
