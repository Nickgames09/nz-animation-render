import copy,json,os,sys,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
from types import SimpleNamespace
import nz_animation_map_route_standalone as m
import nz_animation_map_route_standalone_qa as qa
def req(profile='ida'):
 p={'style':'map-route','kind':'neutral-3d-route-contact','profile':profile,'fps':30,'frames':270}
 return {'schema':1,'id':m.ID,'data':p,'data_sha256':m.sha(m.canonical(p)),'publication':False}
class Test(unittest.TestCase):
 def test_closed(self):
  raw=m.canonical(req());self.assertEqual(m.sha(raw),m.REQUEST_SHA);self.assertEqual(m.decode(raw),req())
  for k,v in [('profile','old route'),('fps',30.0),('labels',['x']),('sound','x')]:
   x=req();x['data'][k]=v;x['data_sha256']=m.sha(m.canonical(x['data']))
   with self.assertRaises(ValueError):m.decode(m.canonical(x))
  with self.assertRaises(ValueError):m.decode(b'{"schema":1,"schema":1}')
 def test_source(self):
  s=m.originals();self.assertIn(b'function roundedPath',s['native-route.mjs']);self.assertIn(b'function routeRibbon',s['native-route.mjs']);self.assertIn(b'const pathAt',s['native-route.mjs']);self.assertNotIn(b'Biblioteca',s['scene.mjs'])
  c=m.plan_cases();self.assertEqual(len(c),2)
  for case in c:self.assertEqual(case['unique'],270);self.assertEqual(case['supportSamples'],2430);self.assertGreater(case['trackClear'],.65);self.assertEqual(case['visibleSamples'],270);self.assertGreater(case['minBarycentric'],.3)
 def test_archive_exact(self):
  a=os.getenv('NZ_MAP_ROUTE_ARCHIVE')
  if not a:self.skipTest('Optional pinned source archive; runner exact checkout mandatory')
  s=m.originals();m.check_upstream(s,archive=Path(a))
  with self.assertRaises(ValueError):m.check_upstream({**s,'native-route.mjs':b'altered'},archive=Path(a))
 def test_identity(self):
  raw=m.canonical(req());head='a'*40;prev='b'*40
  def fake(args):
   if args[-1]=='HEAD':return (head+'\n').encode()
   if args[-1]=='HEAD^':return (prev+'\n').encode()
   if args[-1].startswith('HEAD:'):return (m.REQUEST_BLOB+'\n').encode()
   return ('A\t'+str(m.REQUEST)+'\n').encode()
  with patch.object(m,'runner_scope'),patch.object(m,'regular',return_value=raw),patch.object(m,'run',side_effect=fake),patch.dict(os.environ,{'GITHUB_SHA':head,'PREVIOUS':prev}):
   self.assertEqual(m.identity(),(req(),head))
   with patch.dict(os.environ,{'GITHUB_SHA':'c'*40}):
    with self.assertRaises(ValueError):m.identity()
 def test_native_tamper(self):
  r=dict(id=m.ID,motor=m.MOTOR,estado='checked',source_pin=m.PIN,proof_only=True,gateway_ready=False,publicacao=False,master=False,render_executado=False,audio='mudo',historical_commit=m.HISTORICAL,source_hashes=m.SRC_HASHES)
  r['cases']=m.plan_cases();r['selected']=r['cases'][0];r['geometry']=[dict(profile=c['profile'],frames=270,contacts=2430,rays=270,maxGap=0,maxCenterError=0,minClear=2.1,trackClear=1.82,state_sha256=c['state_sha256']) for c in r['cases']]
  for k in ('origin_sha256','request_sha256','git_commit'):r[k]='c'*64
  r['native']=dict(frames=270,unique=270,physical_unique=270,exact_rounds=2,reverse_png=9,actual_contacts=2430,actual_ray_checks=270,controls=9,state_sha256=r['selected']['state_sha256'],maxGap=0,maxCenterError=0,minClear=2.1,trackClear=1.82,physical_changed=269,physical_lag15_min=.5,source_frame_list_sha256='b'*64,physical_frame_list_sha256='b'*64,controls_sha256='b'*64,source_hashes=m.SRC_HASHES,**{k:r[k] for k in ('origin_sha256','request_sha256','git_commit')})
  m.native_evidence(r)
  for k,v in [('physical_unique',269),('reverse_png',8),('controls',True),('actual_contacts',2429),('minClear',0),('physical_lag15_min',.05)]:
   q=copy.deepcopy(r);q['native'][k]=v
   with self.assertRaises(ValueError):m.native_evidence(q)
 def test_actual_qa_main_mocked(self):
  with tempfile.TemporaryDirectory() as t:
   o=Path(t);v=o/'candidate.mp4';v.write_bytes(b'candidate')
   h1='a'*64+'\n'+'b'*64;h2='c'*64+'\n'+'d'*64
   r={'native':{'source_frame_list_sha256':qa.sha(h1.encode()),'physical_frame_list_sha256':qa.sha(h2.encode()),'controls_sha256':qa.sha(b'[]')},'request_sha256':'a'*64,'git_commit':'a'*40,'origin_sha256':'b'*64}
   (o/'native-hashes.txt').write_text(h1+'\n');(o/'physical-hashes.txt').write_text(h2+'\n');(o/'controls.json').write_text('[]')
   for n in ('route-source-full-gate.log','route-source-scaled-gate.log'):(o/n).write_text('frame=  2 fps=30\n')
   md5='0,0,0,1,1,'+'a'*32+'\n0,1,1,1,1,'+'b'*32+'\n';(o/'route-source-decoded.md5').write_text(md5)
   with patch.object(qa,'FRAMES',2):
    r['source_evidence']=qa.source_evidence(o,r);(o/'receipt.json').write_text(json.dumps(r))
    (o/'route-source-scaled-gate.log').write_text('frame= 2\nfreeze_start:0\n')
    with self.assertRaises(ValueError):qa.source_evidence(o,r)
    (o/'route-source-scaled-gate.log').write_text('frame=  2 fps=30\n')
    def fake_run(args):
     if args[0]=='ffprobe':return json.dumps({'streams':[{'codec_type':'video','width':720,'height':1280,'r_frame_rate':'30/1','avg_frame_rate':'30/1','nb_frames':'2','color_range':'tv','color_space':'bt709','color_primaries':'bt709','color_transfer':'bt709'}],'format':{'duration':str(2/30)},'frames':[{'media_type':'video','best_effort_timestamp_time':'0'},{'media_type':'video','best_effort_timestamp_time':'0.033333'}]}).encode()
     if 'framemd5' in args:return md5.encode()
     if 'rawvideo' in args:return bytes(2*180*320)
     raise AssertionError(args)
    with patch.object(qa,'validate_identity'),patch.object(qa,'run',side_effect=fake_run),patch.object(qa.subprocess,'run',return_value=SimpleNamespace(stderr='ok',returncode=0)),patch.object(qa,'roi_gate',return_value={'changed':1}),patch.object(qa,'controls_gate',return_value={'verified_controls':1}),patch.object(sys,'argv',['qa','--candidate',str(v),'--out',str(o)]):qa.main()
    final=json.loads((o/'receipt.json').read_text());self.assertTrue(final['proof_only']);self.assertFalse(final['gateway_ready']);self.assertFalse(final['publicacao']);self.assertEqual(final['source_evidence'],r['source_evidence']);self.assertTrue((o/'review.mp4').is_file())
 def test_optical_control(self):
  a=[120,160,200,255]*49;hidden=[10,20,30,255]*49;raw=bytearray(180*320*3);x,y=360,640;j=(y//4*180+x//4)*3;raw[j:j+3]=bytes([120,160,200])
  q=dict(i=0,x=x,y=y,baselineHash='a'*64,restoredHash='a'*64,before=a,hidden=hidden,after=a,count=49,peak=170,mean=[120,160,200])
  self.assertEqual(qa.controls_gate(bytes(raw),[q],['a'*64],1,1,(0,))['verified_controls'],1)
  with self.assertRaises(ValueError):qa.controls_gate(bytes(raw),[{**q,'count':0}],['a'*64],1,1,(0,))
if __name__=='__main__':unittest.main()
