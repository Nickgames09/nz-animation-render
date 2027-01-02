"""Closed standalone source tests; synthetic evidence explicitly not real pixels."""
import copy,json,tempfile,unittest,subprocess
from pathlib import Path
import prepare as C,qa as Q
def req(profile='prisma'):
 p=dict(version=1,profile=profile,fps=30,duration=8);return dict(schema=1,motor=C.MOTOR,id='unit-low-poly-native-20270102',tipo='prova',publicacao=False,peca=p,origem_sha256=C.sha(C.canonical(p)))
def phys(profile):
 return dict(config=req(profile)['peca'],frames=240,reverse=240,occluded=0,contacts=1920,maxLinkError=1e-15,maxSupportError=1.8e-8,maxRollError=1e-15,maxTreadGap=.00102,maxGroundError=1.2e-9,minCrop=72,minDepth=7.9,minClear=.05,minMotion15=38,travel=3.35,turnTravel=8.44,maxTurnError=0,stroke=1.67,cameraFixed=True,shader='nz-ps1')
def roi():return [dict(f=f,sampleCount=172032,opaqueMismatch=0,adjacent=.4 if f else None,luma=None) for f in range(240)]
class Proof(unittest.TestCase):
 def test_closed_exact_id_grid(self):
  x=req();self.assertEqual(C.decode(C.canonical(x)),x)
  for k,v in [('profile','unknown'),('fps',60),('version',True),('duration',9),('command','x'),('scene','old')]:
   b=req();b['peca'][k]=v;b['origem_sha256']=C.sha(C.canonical(b['peca']))
   with self.assertRaises(ValueError):C.decode(C.canonical(b))
  for k,v in [('motor','reel-skills-low-poly-city'),('motor','low-poly-ps1'),('id','other'),('publicacao',True)]:
   b=req();b[k]=v
   with self.assertRaises(ValueError):C.decode(C.canonical(b))
 def test_historical_source_pins(self):
  s=C.originals();blob=lambda b:C.hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
  self.assertEqual(blob(s['render-original.mjs']),'3b8fb19cd42539afa148b55ecabbbbb85a855af2');self.assertEqual(blob(s['LICENSE-upstream.txt']),'4941cadb8ad2ccccccc6016c7d157a1fb6a2c88c')
  self.assertIn(b'renderer.setSize(360,640,false)',s['scene-adapter.mjs']);self.assertIn(b'width:1080px;height:1920px;image-rendering:pixelated',s['scene.html']);self.assertIn(b'vec2(180.0,320.0)',s['shader-helpers.js']);self.assertIn(b'BY[16]',s['shader-helpers.js'])
  r=C.renderer(s['render-original.mjs']);self.assertIn(b'width:1080,height:1920',r);self.assertIn(b'keys=[0,9,57,96,141,168,225,239]',r);self.assertIn(b'reverse native screenshot',r);self.assertIn(b'actual rendered pose mismatch',r)
 def test_actual_physical_fail_closed(self):
  p=phys('prisma');C.physical(p,req()['peca'])
  for k,v in [('maxLinkError',.01),('maxSupportError',.01),('maxRollError',.01),('maxTreadGap',.002),('minClear',.03),('contacts',1919),('occluded',1),('minMotion15',7.9),('turnTravel',7.99),('stroke',1.59),('cameraFixed',False)]:
   with self.assertRaises(ValueError):C.physical(dict(p,**{k:v}),req()['peca'])
 def test_roi_negative(self):
  self.assertEqual(C.roi(roi())['window_samples'],225)
  for k,v in [('opaqueMismatch',1),('adjacent',-1),('sampleCount',12)]:
   a=roi();a[30][k]=v
   with self.assertRaises(ValueError):C.roi(a)
  a=roi()
  for i in range(40,55):a[i]['adjacent']=0
  with self.assertRaises(ValueError):C.roi(a)
 def test_preencode_converted_gate(self):
  md5=''.join(f'0, {i}, {i}, 1, 4, {i:032x}\n' for i in range(240)).encode();e=dict(source_frame_list_sha256='a'*64,source_roi_sha256='b'*64,proof_only=True,gateway_ready=False)
  q=Q.converted_evidence(md5,e);self.assertEqual(q['source_converted_unique'],240);self.assertEqual(q['source_converted_md5_sha256'],C.sha(md5))
  with self.assertRaises(ValueError):Q.converted_evidence(md5.replace(f'{239:032x}'.encode(),f'{238:032x}'.encode()),e)
  with self.assertRaises(ValueError):Q.converted_evidence(md5,dict(e,gateway_ready=True))
  shell=(C.HERE/'run.sh').read_text();self.assertLess(shell.index('qa.py" converted'),shell.index('for crf in 21 23 25'))
 def test_luma_sheet(self):
  q=Q.luma_rows(bytes([0,0,0,255,255,255]),2,1,[0]);Q.native_luma_gate(q,[0])
  with self.assertRaises(ValueError):Q.native_luma_gate([dict(f=0,mean=39,min=0,max=255,bright=.5)],[0])
  with tempfile.TemporaryDirectory() as t:
   p=Path(t)/'sheet.jpg';p.write_bytes(b'\xff\xd8synthetic-only\xff\xd9');self.assertEqual(Q.sheet_metadata(p)['sheet_sha256'],C.sha(p.read_bytes()))
   p.write_bytes(b'wrong')
   with self.assertRaises(ValueError):Q.sheet_metadata(p)
 def test_source_receipt_hash_and_flags(self):
  with tempfile.TemporaryDirectory() as t:
   st=Path(t)/'stage';r=C.build(C.canonical(req()),st,'1'*40);self.assertIs(r['proof_only'],True);self.assertIs(r['gateway_ready'],False)
   subprocess.run(['node','--check',str(st/'scene.mjs')],check=True);subprocess.run(['node','--check',str(st/'render.mjs')],check=True)
   o=st/'out';o.mkdir();fs=o/'frames';fs.mkdir();hh=[]
   for f in range(240):
    # Explicit synthetic bytes, not JPEG/pixels.
    b=str(f).encode();(fs/f'f{f:04d}.jpg').write_bytes(b);hh.append(C.sha(b))
   (o/'frames.json').write_bytes(C.canonical(dict(native=240,unique=240,adjacentDuplicates=0,fps=30,duration=8,hashes=hh)))
   (o/'physical.json').write_bytes(C.canonical(dict(revision='169',nativeRaster=[360,640],output=[1080,1920],cases=[phys('bloco'),phys('prisma'),phys('prisma')])))
   (o/'roi.json').write_bytes(C.canonical(roi()))
   a=[dict(f=f,t=f/30,hash=C.sha(str(f).encode()),same=True,stateEqual=True,reverseExact=True,roi=dict(f=f,sampleCount=172032,opaqueMismatch=0,adjacent=None,luma=dict(mean=60,min=0,max=120,bright=.7))) for f in C.KEYS];(o/'determinism.json').write_bytes(C.canonical(a))
   _,e=C.verify_source(st);self.assertEqual(e['native_seeks'],8);self.assertIs(e['proof_only'],True)
   p=st/'receipt.json';p.write_bytes(C.canonical(dict(r,gateway_ready=True)))
   with self.assertRaises(ValueError):C.verify_source(st)
   p.write_bytes(C.canonical(r));a[0]['reverseExact']=False;(o/'determinism.json').write_bytes(C.canonical(a))
   with self.assertRaises(ValueError):C.verify_source(st)
   a[0]['reverseExact']=True;(o/'determinism.json').write_bytes(C.canonical(a));(fs/'f0001.jpg').write_bytes(b'tamper')
   with self.assertRaises(ValueError):C.verify_source(st)
if __name__=='__main__':unittest.main()
