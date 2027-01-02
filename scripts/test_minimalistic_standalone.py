import os,sys,json,tempfile,unittest,copy
from pathlib import Path
from unittest.mock import patch
from types import SimpleNamespace
import nz_minimalistic_standalone as m
import nz_minimalistic_standalone_qa as qa
def req(profile='direita'):
 p={'style':m.MOTOR,'kind':'neutral-rigid-link-calibration','profile':profile,'fps':60,'frames':360}
 return {'schema':1,'id':m.ID,'data':p,'data_sha256':m.sha(m.canonical(p)),'publication':False}
class Test(unittest.TestCase):
 def test_closed(self):
  raw=m.canonical(req());self.assertEqual(m.sha(raw),m.REQUEST_SHA);self.assertEqual(m.decode(raw),req())
  for k,v in [('profile','arbitrary'),('frames',360.0),('code','x'),('audio','x')]:
   x=req();x['data'][k]=v;x['data_sha256']=m.sha(m.canonical(x['data']))
   with self.assertRaises(ValueError):m.decode(m.canonical(x))
  with self.assertRaises(ValueError):m.decode(b'{"schema":1,"schema":1}')
 def test_source(self):
  src=m.originals();self.assertIn(b'gsap.timeline({ paused: true })',src['scene.mjs']);self.assertIn(b'window.__timelines.main=tl',src['scene.mjs']);self.assertIn(b'clock.frame/FPS' if b'clock.frame/FPS' in src['scene.mjs'] else b'nativeFrame/FPS',src['scene.mjs'])
  cases=m.plan_cases();self.assertEqual(len(cases),2);self.assertEqual(cases[0]['contacts'],1440);self.assertLess(cases[0]['maxError'],1e-7);self.assertLess(cases[0]['maxContact'],1e-7);self.assertGreater(cases[0]['minClear'],140)
 def test_archive_source(self):
  archive=os.getenv('NZ_BAR_TEST_ARCHIVE')
  if not archive:self.skipTest('Archive optional; runner exact historical source verification mandatory')
  src=m.originals();m.check_upstream(src,archive=Path(archive))
  with self.assertRaises(ValueError):m.check_upstream({**src,'scene.mjs':b'altered'},archive=Path(archive))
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
  r=dict(id=m.ID,motor=m.MOTOR,estado='checked',source_pin=m.PIN,proof_only=True,gateway_ready=False,publicacao=False,master=False,render_executado=False,audio='mudo',historical_commit=m.HISTORICAL,source_hashes=m.SRC_HASHES,gsap_sha256=m.GSAP_SHA)
  r['cases']=m.plan_cases();r['selected']=r['cases'][0]
  for k in ('origin_sha256','request_sha256','git_commit'):r[k]='c'*64
  r['native']=dict(frames=360,unique=360,physical_unique=360,exact_rounds=2,reverse_png=10,actual_contacts=1440,controls=10,state_sha256=r['selected']['state_sha256'],maxError=1e-9,maxContact=0,maxExpectedGap=0,maxJointGap=0,physical_changed=359,physical_lag30_min=.3,source_frame_list_sha256='b'*64,physical_frame_list_sha256='b'*64,controls_sha256='b'*64,source_hashes=m.SRC_HASHES,gsap_sha256=m.GSAP_SHA,**{k:r[k] for k in ('origin_sha256','request_sha256','git_commit')})
  m.native_evidence(r)
  for k,v in [('physical_unique',359),('reverse_png',9),('controls',True),('actual_contacts',1439),('maxJointGap',.001),('physical_lag30_min',.05)]:
   q=copy.deepcopy(r);q['native'][k]=v
   with self.assertRaises(ValueError):m.native_evidence(q)
 def test_actual_qa_main_mocked(self):
  with tempfile.TemporaryDirectory() as t:
   o=Path(t);v=o/'candidate.mp4';v.write_bytes(b'candidate')
   h1='a'*64+'\n'+'b'*64;h2='c'*64+'\n'+'d'*64
   r={'native':{'source_frame_list_sha256':qa.sha(h1.encode()),'physical_frame_list_sha256':qa.sha(h2.encode()),'controls_sha256':qa.sha(b'[]')},'request_sha256':'a'*64,'git_commit':'a'*40,'origin_sha256':'b'*64}
   (o/'native-hashes.txt').write_text(h1+'\n');(o/'physical-hashes.txt').write_text(h2+'\n');(o/'controls.json').write_text('[]')
   for n in ('minimalistic-source-full-gate.log','minimalistic-source-gate.log'):(o/n).write_text('frame=  2 fps=60\n')
   md5='0,0,0,1,1,'+'a'*32+'\n0,1,1,1,1,'+'b'*32+'\n';(o/'minimalistic-source-decoded.md5').write_text(md5)
   with patch.object(qa,'FRAMES',2),patch.object(qa,'LUMA_FRAMES',(0,1)):
    with self.assertRaises(ValueError):qa.luma_gate(bytes(2*180*320),o)
    self.assertEqual(json.loads((o/'decoded-luma.log').read_text())['failed'],[0,1])
    bright=bytes([0,120])*(2*180*320//2);self.assertEqual(len(qa.luma_gate(bright,o)),2)
    r['source_evidence']=qa.source_evidence(o,r);(o/'receipt.json').write_text(json.dumps(r))
    (o/'minimalistic-source-gate.log').write_text('frame=  2\nfreeze_start:0\n')
    with self.assertRaises(ValueError):qa.source_evidence(o,r)
    (o/'minimalistic-source-gate.log').write_text('frame=  2 fps=60\n')
    def fake_run(args):
     if args[0]=='ffprobe':return json.dumps({'streams':[{'codec_type':'video','width':720,'height':1280,'r_frame_rate':'60/1','avg_frame_rate':'60/1','nb_frames':'2','color_range':'tv','color_space':'bt709','color_primaries':'bt709','color_transfer':'bt709'}],'format':{'duration':str(2/60)},'frames':[{'media_type':'video','best_effort_timestamp_time':'0'},{'media_type':'video','best_effort_timestamp_time':'0.016667'}]}).encode()
     if 'framemd5' in args:return md5.encode()
     if 'rawvideo' in args:return bright
     raise AssertionError(args)
    with patch.object(qa,'validate_identity'),patch.object(qa,'run',side_effect=fake_run),patch.object(qa.subprocess,'run',return_value=SimpleNamespace(stderr='ok',returncode=0)),patch.object(qa,'roi_gate',return_value={'changed':1}),patch.object(qa,'controls_gate',return_value={'verified_controls':1}),patch.object(sys,'argv',['qa','--candidate',str(v),'--out',str(o)]):qa.main()
    final=json.loads((o/'receipt.json').read_text());self.assertTrue(final['proof_only']);self.assertFalse(final['gateway_ready']);self.assertFalse(final['publicacao']);self.assertEqual(final['source_evidence'],r['source_evidence']);self.assertTrue((o/'review.mp4').is_file())
 def test_optical_control(self):
  a=[120,160,200,255]*49;hidden=[10,20,30,255]*49;raw=bytearray(180*320*3);x,y=360,640;j=(y//4*180+x//4)*3;raw[j:j+3]=bytes([120,160,200])
  q=dict(i=0,x=x,y=y,baselineHash='a'*64,restoredHash='a'*64,before=a,hidden=hidden,after=a,count=49,peak=170,mean=[120,160,200])
  self.assertEqual(qa.controls_gate(bytes(raw),[q],['a'*64],1,1)['verified_controls'],1)
  with self.assertRaises(ValueError):qa.controls_gate(bytes(raw),[{**q,'count':0}],['a'*64],1,1)
if __name__=='__main__':unittest.main()
