"""Synthetic byte evidence only: not photos, JPEGs, browser results or video."""
import hashlib,importlib.util,json,pathlib,re,tempfile,unittest
spec=importlib.util.spec_from_file_location('ev',pathlib.Path(__file__).with_name('evidence-neutral.py'));ev=importlib.util.module_from_spec(spec);spec.loader.exec_module(ev)
class Evidence(unittest.TestCase):
 def test_exact_frame_bytes_and_tampering(self):
  with tempfile.TemporaryDirectory() as t:
   p=pathlib.Path(t);hashes=[]
   for f in range(540):
    raw=('synthetic-byte-'+str(f)).encode();(p/f'f{f:04d}.jpg').write_bytes(raw);hashes.append(ev.sha(raw))
   n={'hashes':hashes};self.assertEqual(ev.native_frame_bytes(p,n),ev.sha(('\n'.join(hashes)+'\n').encode()))
   (p/'f0081.jpg').write_bytes(b'tampered')
   with self.assertRaisesRegex(ValueError,'native_frame_bytes'):ev.native_frame_bytes(p,n)
   (p/'f0081.jpg').unlink()
   with self.assertRaisesRegex(ValueError,'native_frame_names'):ev.native_frame_bytes(p,n)
   (p/'f0081.jpg').symlink_to('f0082.jpg')
   with self.assertRaisesRegex(ValueError,'native_frame_bytes'):ev.native_frame_bytes(p,n)
 def test_converted_unique_hashes(self):
  with tempfile.TemporaryDirectory() as t:
   p=pathlib.Path(t)/'converted.md5';rows=[hashlib.md5(str(f).encode()).hexdigest() for f in range(540)]
   p.write_text('# synthetic hashes\n'+'\n'.join('0, '+v for v in rows));self.assertEqual(ev.unique_md5(p),ev.sha(('\n'.join(rows)+'\n').encode()))
   p.write_text('\n'.join('0, '+v for v in rows[:-1]+[rows[0]]))
   with self.assertRaisesRegex(ValueError,'converted_or_decoded_unique'):ev.unique_md5(p)
 def test_roi_geometry_binding_and_real_moving_region(self):
  # Synthetic 8-bit arrays: moving shape versus unchanging input, no generated media artifact.
  roi=[[40+.6*f,430,180+.6*f,570] for f in range(540)];canonical=json.dumps(roi,separators=(',',':'));lag=min(sum(abs(x-y) for x,y in zip(roi[f],roi[f-30])) for f in range(30,540));n={'projected_roi':roi,'projected_roi_canonical':canonical,'projected_roi_sha256':ev.sha(canonical.encode()),'min_roi_lag':lag}
  self.assertEqual(ev.read_geometry(n),roi)
  with self.assertRaisesRegex(ValueError,'roi_binding'):ev.read_geometry({**n,'projected_roi_sha256':'0'*64})
  frame=bytearray(ev.W*ev.H);raw=bytearray()
  for a in roi:
   frame[:]=bytes(len(frame))
   for y in range(ev.H):
    if a[1]<=4*y+2<=a[3]:
     for x in range(ev.W):
      if a[0]<=4*x+2<=a[2]:frame[y*ev.W+x]=200
   raw.extend(frame)
  q=ev.physical_roi_motion(raw,roi);self.assertEqual(q['moving_pairs'],510);self.assertGreater(q['median_luma_mad'],100)
  with self.assertRaisesRegex(ValueError,'decoded_roi_motion'):ev.physical_roi_motion(bytes(len(raw)),roi)
 def test_exact_convert_extractplanes_format(self):
  # The historical V1 runner rejected conversion -> extractplanes without an explicit output format.
  s=pathlib.Path(__file__).with_name('encode-neutral.sh').read_text()
  source=[line for line in s.splitlines() if 'out/converted-scaled-y.raw' in line and 'ffmpeg ' in line]
  decoded=[line for line in s.splitlines() if 'out/$f-scaled-y.raw' in line and 'ffmpeg ' in line]
  self.assertEqual(len(source),1);self.assertEqual(len(decoded),1)
  self.assertIn('scale=180:320:flags=area,format=yuv420p,extractplanes=y',source[0])
  self.assertIn('scale=180:320:flags=area,format=yuv420p,extractplanes=y',decoded[0])
 def test_exact_proof_identity_consistency(self):
  root=pathlib.Path(__file__).resolve().parents[3]
  workflow=(root/'.github/workflows/nz-retro-collage-isolated-proof.yml').read_text()
  encoder=pathlib.Path(__file__).with_name('encode-neutral.sh').read_text()
  branch='test/dot-retro-collage-office-proof-v3-20270102'
  request='geo/gateway/inbox/unit-retro-collage-proof-v3-20270102.json'
  raw_sha='5a72c8d99b0b4891c4bbe5ed60f050641ba831cb11836ca5464cc2810783b0e3'
  pattern=r'test/dot-retro-collage-office-proof(?:-v[0-9]+)?-20270102'
  self.assertEqual(re.findall(pattern,workflow),[branch]*3)
  self.assertEqual(re.findall(pattern,encoder),[branch])
  self.assertEqual(re.findall(r'geo/gateway/inbox/unit-retro-collage-proof(?:-v[0-9]+)?-20270102[.]json',workflow),[request]*5)
  self.assertIn('RAW_SHA='+raw_sha,workflow);self.assertIn("h(req)=='"+raw_sha+"'",workflow)
 def test_feed_projection_hash_and_cycle_displacement(self):
  # Synthetic geometry from the exact feed formula: no raster or media proof.
  import math
  rows=[]
  for f in range(540):
   t=f/60;a=t*2*math.pi/4.2+.24;px=88*math.cos(a);py=88*math.sin(a);sx=px+math.sqrt(220**2-py**2);feed=-48+f*(91/512)
   rows.append([200+px,620+py+feed,200+sx,620+feed,90,470+feed,600,770+feed])
  canon=json.dumps(rows,separators=(',',':')); lag=min(math.hypot(rows[f][0]-rows[f-252][0],rows[f][1]-rows[f-252][1]) for f in range(252,540))
  n={'bed_contact_samples':1080,'rounded_projection_unique':540,'min_period_distance':lag,'physical_projected':rows,'physical_projected_canonical':canon,'physical_projected_sha256':ev.sha(canon.encode()),'receipt':{'perfil':'horizontal'}}
  self.assertEqual(ev.physical_feed_evidence(n),n['physical_projected_sha256'])
  for k,v in [('bed_contact_samples',1079),('physical_projected_sha256','0'*64),('min_period_distance',0)]:
   with self.assertRaises(ValueError):ev.physical_feed_evidence({**n,k:v})
if __name__=='__main__':unittest.main()
