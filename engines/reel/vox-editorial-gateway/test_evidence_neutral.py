"""Synthetic byte evidence only: not photos, JPEGs, browser results or video."""
import hashlib,importlib.util,json,pathlib,tempfile,unittest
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
 def test_matched_historical_30_near_still_rejected(self):
  n=ev.W*ev.H
  raw=b''.join(bytes([((f//2)%2)*100])*n for f in range(540))
  self.assertEqual(ev.matched30(raw)['near_still'],0)
  with self.assertRaisesRegex(ValueError,'historical_matched30_near_still'):ev.matched30(bytes(len(raw)))
if __name__=='__main__':unittest.main()
