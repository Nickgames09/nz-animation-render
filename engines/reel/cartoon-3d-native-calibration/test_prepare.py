"""Source-only tests: actual geometry optional separately, synthetic receipt negatives explicitly not pixels."""
import copy,json,tempfile,unittest,subprocess,os
from pathlib import Path
import prepare as C
import qa as Q
def req(profile='cilindro'):
 q=dict(version=1,profile=profile,fps=60,duration=9);return dict(schema=1,motor=C.MOTOR,id='unit-reel-cartoon3d-native-20270102',tipo='prova',publicacao=False,peca=q,origem_sha256=C.sha(C.canonical(q)))
def phys(profile='cilindro',outline=True):
 return dict(config=req(profile)['peca'],frames=540,reverse=540,occluded=0,gripFrames=337,supportFrames=203,maxLinkError=1e-10,maxGripError=1e-9,maxSupportError=1e-9,maxGroundError=1e-9,minCrop=12,minDepth=8,minGripOverlap=.39,minStageMotion=9,celBands=4,outline=outline,cameraFixed=True,maxPostSupportDrift=0,releaseProjection=dict(**{'from':338,'to':368},centers=dict(j1=45,j2=84,beam=83,jawL=88,jawR=89,link1=22,link2=61,piece=0),meanVertices=dict(j1=45,j2=84,beam=83,jawL=88,jawR=89,link1=25,link2=65,piece=0)))
def rows():return [dict(f=f,sampleCount=150064,opaqueMismatch=0,adjacent=.4 if f else None) for f in range(540)]
class Proof(unittest.TestCase):
 def test_closed(self):
  a=req();self.assertEqual(C.decode(C.canonical(a)),a)
  for k,v in [('profile','bogus'),('fps',30),('version',True),('code','x'),('duration',10)]:
   b=req();b['peca'][k]=v;b['origem_sha256']=C.sha(C.canonical(b['peca']))
   with self.assertRaises(ValueError):C.decode(C.canonical(b))
  for k,v in [('publicacao',True),('id','other'),('motor','cartoon-3d-short'),('audio','x')]:
   b=req();b[k]=v
   with self.assertRaises(ValueError):C.decode(C.canonical(b))
  with self.assertRaises(ValueError):C.decode(C.canonical(a).replace(b'"schema":1',b'"schema":1,"schema":1'))
 def test_source_original_renderer(self):
  f=C.originals();self.assertNotIn(b'three:true',f['scene-adapter.js']);self.assertEqual(C.hashlib.sha1(b'blob '+str(len(f['render-original.mjs'])).encode()+b'\0'+f['render-original.mjs']).hexdigest(),'0e741e16a8b0d4c10471c583dac8132c36a14c00')
  s=C.renderer(f['render-original.mjs']);self.assertIn(b'a.qa.mean<40||a.qa.max-a.qa.min<60||a.qa.bright<.4',s);self.assertIn(b'actual pose/silence',s);self.assertIn(b'for(const row of [...qa].reverse())',s);self.assertIn(b'NZ_ARM_REAL.check()',s)
  with tempfile.TemporaryDirectory() as t:
   p=Path(t)/'r.mjs';p.write_bytes(s);subprocess.run(['node','--check',str(p)],check=True)
 def test_physical_fail_closed(self):
  a=phys();C.physical(a,req()['peca'])
  for k,v in [('maxLinkError',.01),('maxGripError',.001),('occluded',1),('gripFrames',336),('supportFrames',202),('minCrop',-1),('minStageMotion',1),('celBands',3),('cameraFixed',False),('maxPostSupportDrift',.01)]:
   with self.assertRaises(ValueError):C.physical(dict(a,**{k:v}),req()['peca'])
  bad=copy.deepcopy(a);bad['releaseProjection']['centers']['j2']=.838
  with self.assertRaises(ValueError):C.physical(bad,req()['peca'])
  bad=copy.deepcopy(a);bad['releaseProjection']['meanVertices']['link2']=.655
  with self.assertRaises(ValueError):C.physical(bad,req()['peca'])
 def test_roi_negative(self):
  self.assertEqual(C.roi(rows())['windows'],510)
  for k,v in [('opaqueMismatch',1),('adjacent',-1),('sampleCount',1)]:
   a=rows();a[30][k]=v
   with self.assertRaises(ValueError):C.roi(a)
  a=rows()
  for i in range(45,75):a[i]['adjacent']=0
  with self.assertRaises(ValueError):C.roi(a)
 def test_converted_source_unique_gate(self):
  md5=''.join(f'0, {i}, {i}, 1, 4, {i:032x}\n' for i in range(540)).encode()
  e=dict(source_frame_list_sha256='a'*64,source_roi_sha256='b'*64,proof_only=True,gateway_ready=False)
  sh=(C.HERE/'run.sh').read_text();self.assertLess(sh.index('qa.py" converted'),sh.index('for crf in 21 23 25'));a=Q.converted_evidence(md5,e);self.assertEqual(a['source_converted_unique'],540);self.assertEqual(a['source_converted_md5_sha256'],C.sha(md5));self.assertIs(a['proof_only'],True);self.assertIs(a['gateway_ready'],False)
  bad=md5.replace(f'{539:032x}'.encode(),f'{538:032x}'.encode())
  with self.assertRaises(ValueError):Q.converted_evidence(bad,e)
  with self.assertRaises(ValueError):Q.converted_evidence(md5,dict(e,gateway_ready=True))
 def test_decoded_historical_luma(self):
  q=Q.luma_rows(bytes([0,0,0,255,255,255]),2,1,[0])
  self.assertEqual(q,[dict(f=0,mean=127.5,min=0.0,max=255.0,bright=.5)])
  Q.historical_luma_gate(q,[0])
  for bad in (dict(f=0,mean=39,min=0,max=255,bright=.5),dict(f=0,mean=80,min=40,max=99,bright=.5),dict(f=0,mean=80,min=0,max=255,bright=.399)):
   with self.assertRaises(ValueError):Q.historical_luma_gate([bad],[0])
  with self.assertRaises(ValueError):Q.luma_rows(b'bad',2,1,[0])
 def test_sheet_hash(self):
  with tempfile.TemporaryDirectory() as t:
   p=Path(t)/'sheet.jpg';p.write_bytes(b'\xff\xd8synthetic-sheet-byte-fixture\xff\xd9')
   m=Q.sheet_metadata(p);self.assertEqual(m['sheet_sha256'],C.sha(p.read_bytes()));self.assertEqual(m['sheet_bytes'],p.stat().st_size)
   p.write_bytes(b'not jpeg')
   with self.assertRaises(ValueError):Q.sheet_metadata(p)
 def test_local_optional_assembly_and_source_receipt(self):
  kit=os.getenv('NZ_LOCAL_STORY_KIT')
  if not kit:self.skipTest('exact native local kit not provided')
  with tempfile.TemporaryDirectory() as t:
   st=Path(t)/'stage';r=C.build(C.canonical(req()),Path(kit).read_bytes(),st,'1'*40);subprocess.run(['node','--check',str(st/'render-scene.mjs')],check=True);compiled=(st/'render-scene.mjs').read_bytes();self.assertTrue(compiled.startswith(b"import * as THREE from './vendor/three.module.js';globalThis.THREE=THREE;\n"));self.assertNotIn(b'three:true',C.originals()['scene-adapter.js'])
   # Synthetic byte fixtures only, to exercise source receipt gate. No JPEG/pixel assertion.
   out=st/'out';out.mkdir();frames=out/'frames';frames.mkdir();hh=[]
   for f in range(540):
    b=str(f).encode();(frames/f'f{f:04d}.jpg').write_bytes(b);hh.append(C.sha(b))
   (out/'frames.json').write_bytes(C.canonical(dict(native=540,unique=540,adjacentDuplicates=0,fps=60,duration=9,hashes=hh)))
   (out/'physical.json').write_bytes(C.canonical(dict(revision='169',cases=[phys('bloco',False),phys('cilindro',False),phys()])))
   (out/'roi.json').write_bytes(C.canonical(rows()))
   a=[dict(f=f,hash=C.sha(str(f).encode()),same=True,stateEqual=True,reverseExact=True,luma=dict(mean=60,min=0,max=120,bright=.7),pixelROI=dict(f=f,sampleCount=150064,opaqueMismatch=0,adjacent=None)) for f in C.KEYS]
   (out/'qa.json').write_bytes(C.canonical(a));_,q=C.verify_source(st);self.assertEqual(q['native_seeks'],10);self.assertIs(r['proof_only'],True);self.assertIs(r['gateway_ready'],False);self.assertIs(q['proof_only'],True);self.assertIs(q['gateway_ready'],False)
   receipt=st/'receipt.json';receipt.write_bytes(C.canonical(dict(r,gateway_ready=True)))
   with self.assertRaises(ValueError):C.verify_source(st)
   receipt.write_bytes(C.canonical(dict(r,proof_only=False)))
   with self.assertRaises(ValueError):C.verify_source(st)
   receipt.write_bytes(C.canonical(r));a[0]['reverseExact']=False;(out/'qa.json').write_bytes(C.canonical(a))
   with self.assertRaises(ValueError):C.verify_source(st)
   a[0]['reverseExact']=True;(out/'qa.json').write_bytes(C.canonical(a));(frames/'f0001.jpg').write_bytes(b'tampered')
   with self.assertRaises(ValueError):C.verify_source(st)
if __name__=='__main__':unittest.main()
