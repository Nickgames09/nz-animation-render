import hashlib,importlib.util,json,pathlib,re,tempfile,unittest
spec=importlib.util.spec_from_file_location('ev',pathlib.Path(__file__).with_name('evidence-neutral.py'));ev=importlib.util.module_from_spec(spec);spec.loader.exec_module(ev)
class Evidence(unittest.TestCase):
 def test_actual_native_bytes_tamper(self):
  with tempfile.TemporaryDirectory() as t:
   p=pathlib.Path(t);hs=[]
   for f in range(540):
    b=('synthetic byte '+str(f)).encode();(p/f'f{f:04d}.png').write_bytes(b);hs.append(ev.sha(b))
   n={'hashes':hs,'frame_list_sha256':ev.sha(('\n'.join(hs)+'\n').encode())};self.assertEqual(ev.frame_bytes(p,n),n['frame_list_sha256'])
   (p/'f0001.png').write_bytes(b'x')
   with self.assertRaisesRegex(ValueError,'frame_bytes'):ev.frame_bytes(p,n)
   (p/'f0001.png').unlink()
   with self.assertRaisesRegex(ValueError,'frame_names'):ev.frame_bytes(p,n)
 def test_converted_unique(self):
  with tempfile.TemporaryDirectory() as d:
   p=pathlib.Path(d)/'x.md5';hs=[hashlib.md5(str(i).encode()).hexdigest() for i in range(540)];p.write_text('\n'.join('0,'+h for h in hs));self.assertEqual(ev.unique_md5(p),ev.sha(('\n'.join(hs)+'\n').encode()))
   p.write_text('\n'.join('0,'+h for h in hs[:-1]+[hs[0]]))
   with self.assertRaisesRegex(ValueError,'converted_decoded_unique'):ev.unique_md5(p)
 def test_physical_projection_receipt_tamper(self):
  q={'poly':[[100,400],[250,400],[250,600],[100,600]],'roi':[100,400,250,600]}
  proj=[[q,q] for f in range(540)];phys=[{'contact':[0,0],'margins':[.3,.3],'separation':.5} for f in range(540)]
  pc=json.dumps(proj,separators=(',',':'));ac=json.dumps(phys,separators=(',',':'));n={'projected':proj,'projected_canonical':pc,'projected_sha256':ev.sha(pc.encode()),'physical':phys,'physical_canonical':ac,'physical_sha256':ev.sha(ac.encode())}
  self.assertEqual(ev.geometry(n),proj)
  with self.assertRaisesRegex(ValueError,'projection_binding'):ev.geometry({**n,'projected_sha256':'0'*64})
  phys[1]['contact'][0]=.05;ac=json.dumps(phys,separators=(',',':'))
  with self.assertRaisesRegex(ValueError,'physical_support'):ev.geometry({**n,'physical_canonical':ac,'physical_sha256':ev.sha(ac.encode())})
 def test_hull_and_historical_roi_gate(self):
  area,c=ev.polygon_metrics([[10,20],[30,20],[30,50],[10,50]]);self.assertEqual((area,c),(600,(20,35)))
  r={'min_visible_fraction':[.8,.8],'max_centroid_error_radii':[.1,.1],'min_window_blue':.005,'min_window_orange':.005,'min_window_combined':.012,'moving_pairs_30f':510};ev.assert_metrics(r)
  for k,v in [('min_visible_fraction',[.31,.8]),('max_centroid_error_radii',[.43,.1]),('min_window_blue',0),('min_window_combined',.007),('moving_pairs_30f',509)]:
   with self.assertRaisesRegex(ValueError,'actual_physical_roi_motion'):ev.assert_metrics({**r,k:v})
 def test_exact_identity_and_preserved_historical_gates(self):
  root=pathlib.Path(__file__).resolve().parents[3];workflow=(root/'.github/workflows/nz-claude-zach-isolated-proof.yml').read_text();encoder=pathlib.Path(__file__).with_name('encode-neutral.sh').read_text()
  branch='test/dot-claude-zach-office-proof-v2-20270102';request='geo/gateway/inbox/unit-claude-zach-proof-v2-20270102.json'
  pattern=r'test/dot-claude-zach-office-proof(?:-v[0-9]+)?-20270102'
  self.assertEqual(re.findall(pattern,workflow),[branch]*3);self.assertEqual(re.findall(pattern,encoder),[branch]);self.assertEqual(re.findall(r'geo/gateway/inbox/unit-claude-zach-proof(?:-v[0-9]+)?-20270102[.]json',workflow),[request]*5)
  self.assertIn('RAW_SHA='+'8f1a5fbe66c3247abe8f90da12c1010473c63d2795bdf8c03e18aa1a5a622f56',workflow)
  self.assertIn('freezedetect=n=-50dB:d=0.8,blackdetect=d=0.25',encoder);self.assertIn('freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15',encoder)
if __name__=='__main__':unittest.main()
