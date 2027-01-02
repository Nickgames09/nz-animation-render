import math, unittest
from unittest.mock import patch
import nz_horizon_neutral as n
class Tests(unittest.TestCase):
 def test_exact_request(self):
  self.assertEqual(n.request(n.canonical(n.APPROVED)),n.APPROVED)
  for k,v in [('motor','x'),('fps',30),('duration',8),('profile','other'),('text','story')]:
   with self.assertRaises(ValueError):n.request(n.canonical(dict(n.APPROVED,**{k:v})))
  with self.assertRaises(ValueError):n.request(b'{"schema":1,"schema":2}')
 def test_source_closed(self):
  with patch.dict('os.environ',{},clear=True):
   with self.assertRaises(ValueError):n.identity()
  q=n.source_receipt(n.APPROVED);n.flags(q);self.assertFalse(q['render_executado']);self.assertEqual(q['frames'],468)
  for k in ('can_export','gateway_ready','publicacao'):
   with self.assertRaises(ValueError):n.flags(dict(q,**{k:True}))
 def test_actual_geometry_shape_tamper(self):
  rows=[]
  for f in range(n.N):
   p,r,c,a=n.geom(f);rows.append(dict(f=f,pos=p,roll=r,center=c,arc=a,bbox=[-180,-360,180,0],opaque=math.pi*540**2,gap=0,transformError=0,mixerError=0,drawMatrix=[3*math.cos(r),3*math.sin(r),-3*math.sin(r),3*math.cos(r),780,666]))
  self.assertEqual(n.checks_geometry(rows)['painted_checks'],468)
  for k,v in [('center',[0,0]),('roll',0),('bbox',[-180,-360,180,4]),('drawMatrix',[1]*6)]:
   old=rows[200][k];rows[200][k]=v
   with self.assertRaises(ValueError):n.checks_geometry(rows)
   rows[200][k]=old
 def test_roi_and_md5(self):
  from nz_horizon_neutral_encode import framehashes
  md=b'\n'.join(f'{i}, {i:032x}'.encode() for i in range(n.N));self.assertEqual(len(framehashes(md)),n.N)
  with self.assertRaises(ValueError):framehashes(b'\n'.join([b'0, '+b'a'*32]*n.N))
  with self.assertRaises(ValueError):n.roi_metrics(b'')
  # Synthetic bytes-only, never actual motion evidence.
  rows=b''.join(bytes([i%180])*27000 for i in range(n.N));r=n.roi_metrics(rows)
  self.assertEqual(r['pairs'],467);self.assertEqual(len(r['tail']),9);self.assertEqual(n.verify_roi(rows,r),r)
  r['hashes'][0]='bad'
  with self.assertRaises(ValueError):n.verify_roi(rows,r)
 def test_receipt_tamper(self):
  from tempfile import TemporaryDirectory
  from pathlib import Path
  from nz_horizon_neutral_encode import files_evidence,validate_final
  with TemporaryDirectory() as t:
   d=Path(t);md=b'\n'.join(f'{i}, {i:032x}'.encode() for i in range(n.N))
   for filename in ('source-converted.md5','decoded.md5'):(d/filename).write_bytes(md)
   (d/'review.mp4').write_bytes(b'video');(d/'folha.jpg').write_bytes(b'sheet')
   r=dict(n.source_receipt(n.APPROVED),**files_evidence(d),state='isolated_proof_review_ready',render_executado=True)
   (d/'receipt.json').write_bytes(n.canonical(r));validate_final(d,r)
   (d/'folha.jpg').write_bytes(b'changed')
   with self.assertRaises(ValueError):validate_final(d,r)
if __name__=='__main__':unittest.main()
