"""Source-only closed contract tests; synthetic bytes only for gate negatives."""
import copy,json,tempfile,unittest,subprocess
from pathlib import Path
import prepare as C,qa as Q
def req(profile='prismas'):
 p=dict(version=1,profile=profile,fps=30,duration=12);return dict(schema=1,motor=C.MOTOR,id='unit-ps2-stage-native-20270102',tipo='prova',publicacao=False,peca=p,origem_sha256=C.sha(C.canonical(p)))
def phys(profile):
 return dict(config=req(profile)['peca'],frames=360,reverse=360,occluded=0,contactRays=720,maxContactError=.00105,maxFixtureError=3e-9,maxPulleyError=.00099,maxGroundError=0,maxRollError=1e-15,minAxleOverlap=.11,minCrop=73,minMotion15=54,minFloorClear=.139,cameraFixed=True,travel=9.33)
def roi():return [dict(f=f,sampleCount=243040,opaqueMismatch=0,sameParity=.4 if f>=2 else None,luma=None,source='pre-post Stage A') for f in range(360)]
class Proof(unittest.TestCase):
 def test_closed_distinct(self):
  x=req();self.assertEqual(C.decode(C.canonical(x)),x)
  for k,v in [('profile','unknown'),('fps',60),('version',True),('duration',8),('story','x')]:
   b=req();b['peca'][k]=v;b['origem_sha256']=C.sha(C.canonical(b['peca']))
   with self.assertRaises(ValueError):C.decode(C.canonical(b))
  for k,v in [('motor','reel-skills-ps2-y2k'),('id','other'),('publicacao',True)]:
   b=req();b[k]=v
   with self.assertRaises(ValueError):C.decode(C.canonical(b))
 def test_native_stage_separation(self):
  s=C.originals();blob=lambda b:C.hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
  self.assertEqual(blob(s['render-original.mjs']),'6963a85037676e773f041c7df9102a04329de200');self.assertEqual(blob(s['LICENSE-upstream.txt']),'4941cadb8ad2ccccccc6016c7d157a1fb6a2c88c')
  k=s['stage-generic.js'];self.assertIn(b'class Stage',k);self.assertIn(b'class Build',k);self.assertIn(b'function wetMat',k);self.assertIn(b'G.uEnv.value=WHITE',k)
  for n in (b'function person(',b'function car(',b'function nightSky(',b'function makeTitle(',b'function drawRadar(',b'SCENE: grandma',b'G.uEnv.value = tex(128'):self.assertNotIn(n,k)
  self.assertIn(b'stage.A.texture',s['scene-adapter.mjs']);self.assertIn(b'stage.pass(copy,readback)',s['scene-adapter.mjs']);self.assertIn(b'sameParity',s['scene-adapter.mjs'])
  r=C.renderer(s['render-original.mjs']);self.assertIn(b'width:720,height:1280',r);self.assertIn(b'times=[0,.6,2.6,3.35,5.6,9.4,11.75,359/30]',r);self.assertIn(b'native reverse seek',r)
 def test_physical_negative(self):
  a=phys('prismas');C.physical(a,req()['peca'])
  for k,v in [('maxContactError',.004),('maxFixtureError',.01),('maxPulleyError',.0041),('maxGroundError',.01),('minAxleOverlap',.04),('contactRays',719),('occluded',1),('minMotion15',8),('cameraFixed',False)]:
   with self.assertRaises(ValueError):C.physical(dict(a,**{k:v}),req()['peca'])
 def test_prepost_roi_negative(self):
  self.assertEqual(C.roi(roi())['same_parity_pairs'],358)
  for k,v in [('opaqueMismatch',1),('sameParity',-1),('source','post interlace'),('sampleCount',1)]:
   a=roi();a[30][k]=v
   with self.assertRaises(ValueError):C.roi(a)
  a=roi()
  for i in range(40,55):a[i]['sameParity']=0
  with self.assertRaises(ValueError):C.roi(a)
 def test_same_parity_not_interlace_and_converted(self):
  n=180*320
  flicker=b''.join(bytes([220 if i%2 else 20])*n for i in range(360))
  with self.assertRaises(ValueError):Q.same_parity_roi(flicker)
  gray=b''.join(bytes([(i//2)%120])*n for i in range(360));q=Q.same_parity_roi(gray);self.assertEqual(q['same_parity_pairs'],358)
  md5=''.join(f'0, {i}, {i}, 1, 4, {i:032x}\n' for i in range(360)).encode();e=dict(source_frame_list_sha256='a'*64,source_roi_sha256='b'*64,proof_only=True,gateway_ready=False)
  self.assertEqual(Q.converted_evidence(md5,e,gray)['source_converted_unique'],360)
  with self.assertRaises(ValueError):Q.converted_evidence(md5.replace(f'{359:032x}'.encode(),f'{358:032x}'.encode()),e,gray)
  with self.assertRaises(ValueError):Q.converted_evidence(md5,dict(e,gateway_ready=True),gray)
  sh=(C.HERE/'run.sh').read_text();self.assertLess(sh.index('qa.py" converted'),sh.index('for crf in 22 24 26'))
 def test_source_receipt(self):
  with tempfile.TemporaryDirectory() as t:
   st=Path(t)/'stage';r=C.build(C.canonical(req()),st,'1'*40);self.assertIs(r['proof_only'],True);self.assertIs(r['gateway_ready'],False)
   subprocess.run(['node','--check',str(st/'scene.mjs')],check=True);subprocess.run(['node','--check',str(st/'render.mjs')],check=True)
   o=st/'out';o.mkdir();fs=o/'frames';fs.mkdir();hh=[]
   for f in range(360):b=str(f).encode();(fs/f'f{f:04d}.jpg').write_bytes(b);hh.append(C.sha(b))
   (o/'frames.json').write_bytes(C.canonical(dict(native=360,unique=360,adjacentDuplicates=0,fps=30,duration=12,hashes=hh)))
   (o/'physical.json').write_bytes(C.canonical(dict(revision='169',nativeRaster=[432,768],canvas=[1080,1920],output=[720,1280],cases=[phys('blocos'),phys('prismas'),phys('prismas')])))
   (o/'roi.json').write_bytes(C.canonical(roi()))
   a=[dict(t=t,hash=C.sha(str(t).encode()),same=True,stateEqual=True,reverseExact=True,roi=dict(sampleCount=243040,opaqueMismatch=0,source='pre-post Stage A',luma=dict(mean=60,min=0,max=120,bright=.7))) for t in C.TIMES];(o/'determinism.json').write_bytes(C.canonical(a));_,e=C.verify_source(st);self.assertEqual(e['native_seeks'],8)
   p=st/'receipt.json';p.write_bytes(C.canonical(dict(r,gateway_ready=True)))
   with self.assertRaises(ValueError):C.verify_source(st)
   p.write_bytes(C.canonical(r));a[0]['reverseExact']=False;(o/'determinism.json').write_bytes(C.canonical(a))
   with self.assertRaises(ValueError):C.verify_source(st)
   a[0]['reverseExact']=True;(o/'determinism.json').write_bytes(C.canonical(a));(fs/'f0001.jpg').write_bytes(b'tamper')
   with self.assertRaises(ValueError):C.verify_source(st)
 def test_sheet_luma(self):
  q=Q.luma_rows(bytes([0,0,0,255,255,255]),2,1,[0]);Q.native_luma_gate(q,[0])
  with self.assertRaises(ValueError):Q.native_luma_gate([dict(f=0,mean=39,min=0,max=120,bright=.4)],[0])
  with tempfile.TemporaryDirectory() as t:
   p=Path(t)/'sheet.jpg';p.write_bytes(b'\xff\xd8test-only\xff\xd9');self.assertEqual(Q.sheet_metadata(p)['sheet_sha256'],C.sha(p.read_bytes()))
if __name__=='__main__':unittest.main()
