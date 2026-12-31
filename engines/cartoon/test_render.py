import unittest
from render import stream_errors
class QA(unittest.TestCase):
 def info(self):
  return {'streams':[{'codec_type':'video','codec_name':'h264','width':540,'height':960,'nb_frames':'30','r_frame_rate':'30/1','color_range':'tv','color_space':'bt709','color_transfer':'bt709','color_primaries':'bt709'}],'format':{'duration':'1.0'}}
 def test_video(self):
  self.assertEqual(stream_errors(self.info(),30),[])
  for k,v in [('nb_frames','29'),('width',1080),('color_space','bt470bg')]:
   i=self.info();i['streams'][0][k]=v;self.assertTrue(stream_errors(i,30))
  i=self.info();i['streams'].append({'codec_type':'audio'});self.assertTrue(stream_errors(i,30))
if __name__=='__main__':unittest.main()
