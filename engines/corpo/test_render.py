"""QA de metadados, sem dependência de ffmpeg no teste unitário."""
import unittest
from render import validate_stream, freeze_periods, exact_magenta, validate_label_geometry

class TestRender(unittest.TestCase):
    def stream(self):
        return {'streams':[{'codec_type':'video','codec_name':'h264','width':1080,'height':1920,
            'nb_frames':'360','r_frame_rate':'60/1','color_range':'tv','color_space':'bt709',
            'color_transfer':'bt709','color_primaries':'bt709'}],'format':{'duration':'6.000000'}}
    def test_video(self):
        assert validate_stream(self.stream(),360,1080,1920)==[]
        info=self.stream(); info['streams'].append({'codec_type':'audio'})
        assert validate_stream(info,360,1080,1920)
        info=self.stream(); info['streams'][0]['color_space']='bt470bg'
        assert validate_stream(info,360,1080,1920)
        info=self.stream(); info['streams'][0]['nb_frames']='359'
        assert validate_stream(info,360,1080,1920)
    def test_pauses(self):
        self.assertEqual(freeze_periods('freeze_start: 0.25\nfreeze_end: 1.25',2),[[.25,1.25]])
        self.assertEqual(freeze_periods('freeze_start: 1',2),[[1,2]])
        self.assertEqual(freeze_periods('',2),[])
    def test_magenta(self):
        self.assertEqual(exact_magenta(b'\xff\x00\xff\x00\x00\x00'),1)
        self.assertEqual(exact_magenta(b'\x00\xff\x00\xff\x00\x00'),0)

    def test_geometry(self):
        r={'rotulos':[{'q':[1,80],'s':'SOLUÇO','pos':[12,78],'w':32,'linhas':[[20,88,150,200]]}]}
        self.assertEqual(validate_label_geometry(r,0,120),[])
        r['rotulos'][0]['linhas'][0][2]=-8
        self.assertTrue(validate_label_geometry(r,0,120))
        self.assertEqual(validate_label_geometry(r,100,180),[])
if __name__=='__main__':unittest.main()
