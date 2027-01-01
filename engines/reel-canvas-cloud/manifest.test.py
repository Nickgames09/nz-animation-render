import copy,json,pathlib,unittest
from prepare import select,verify
ROOT=pathlib.Path(__file__).resolve().parent
MANIFEST=json.loads((ROOT/'manifest.json').read_text())
ID='reel-skills-cyber-hud'
class SelectorTests(unittest.TestCase):
 def test_exact(self):self.assertEqual(select(MANIFEST,ID)['frames'],540)
 def test_bad_ids(self):
  for bad in ('../reel-skills-cyber-hud','reel-skills-unknown','reel-skills-cyber-hud/../../foo','reel-skills-cyber-hud;sh'):
   with self.subTest(bad=bad),self.assertRaises(ValueError):select(MANIFEST,bad)
 def test_bad_config(self):
  for k,v in [('mode','manual-legacy'),('fps',30),('width',1080),('frames',59),('frames',1801),('state_hook','eval'),('hashes',{'../../x':'a'*64}),('qa',{'roi180':[0,-1,180,320],'lag_frames':30,'min_roi_mad':1}),('qa',{'roi180':[0,80,180,232],'lag_frames':1,'min_roi_mad':.1})]:
   with self.subTest(k=k),self.assertRaises(ValueError):
    n=copy.deepcopy(MANIFEST);n['fixtures'][ID][k]=v;select(n,ID)
 def test_exact_pins(self):
  for style in MANIFEST['fixtures']:
   c=select(MANIFEST,style)
   for f,h in c['hashes'].items():verify(ROOT/'fixtures'/style/f,h)
  verify(ROOT/'story-kit.js',MANIFEST['kit']['sha256'])
  verify(ROOT/'LICENSE',MANIFEST['kit']['license_sha256'])
 def test_luma_paths(self):
  k='reel-skills-kinetic-black'
  for style,profile,path in [('reel-skills-cyber-hud','black-typography',None),('reel-skills-ui-launch','other',None),(k,'standard',None),(k,'black-typography',{'roi180':[0,0,180,320],'min_mad':1}),(k,'black-typography',{'roi180':[0,62,180,225],'min_mad':1}),('reel-skills-ui-launch','standard',{'roi180':[0,62,180,225],'min_mad':8})]:
   with self.subTest(style=style,profile=profile),self.assertRaises(ValueError):
    n=copy.deepcopy(MANIFEST);qa=n['fixtures'][style]['qa'];qa['luma_profile']=profile
    if path is None:qa.pop('path_motion',None)
    else:qa['path_motion']=path
    select(n,style)
 def test_glitch_cut_profiles(self):
  k='reel-skills-glitch-cut'
  for style,seek,effect in [('reel-skills-ui-launch',[0,1,163,165,170,270,367,369,374,539],None),(k,[0,1,2,3,4,5,6,7,8,539],{'pixel_delta':50,'max_fraction':.08,'max_mean':10}),(k,[0,1,163,165,170,270,367,369,374,539],{'pixel_delta':50,'max_fraction':.9,'max_mean':100}),(k,None,None)]:
   with self.subTest(style=style,seek=seek),self.assertRaises(ValueError):
    n=copy.deepcopy(MANIFEST);q=n['fixtures'][style]['qa']
    if seek is None:q.pop('seek_frames',None)
    else:q['seek_frames']=seek
    if effect is None:q.pop('glitch_luma',None)
    else:q['glitch_luma']=effect
    select(n,style)
 def test_manual_route(self):
  key='reel-skills-variety-captions'
  good=MANIFEST['fixtures'][key];self.assertEqual(select(MANIFEST,key)['frames'],576)
  verify(ROOT/'manual-variety.js',good['manual']['adapter_sha256'])
  for style,field,value in [('reel-skills-cyber-hud','mode','rs-manual-direct-caption'),('reel-skills-ui-launch','manual',good['manual']),(key,'mode','rs-native'),(key,'frames',540),(key,'manual',{**good['manual'],'caption':'RS.caption'}),(key,'manual',{**good['manual'],'adapter_sha256':'0'*64}),(key,'manual',{**good['manual'],'painter_context':'arbitrary'}),(key,'hashes',{k:v for k,v in good['hashes'].items() if k!='piece.json'})]:
   with self.subTest(style=style,field=field),self.assertRaises(ValueError):
    m=copy.deepcopy(MANIFEST);m['fixtures'][style][field]=value;select(m,style)
 def test_wrong_hash(self):
  with self.assertRaises(ValueError):verify(ROOT/'story-kit.js','0'*64)
if __name__=='__main__':unittest.main()
