import math,unittest
from unittest.mock import patch
import nz_vox_native_neutral as n
class Tests(unittest.TestCase):
 def test_exact_request(self):
  self.assertEqual(n.request(n.canonical(n.APPROVED)),n.APPROVED)
  for k,v in [('motor','x'),('fps',30),('duration',7),('profile','old'),('story','foreign')]:
   with self.assertRaises(ValueError):n.request(n.canonical(dict(n.APPROVED,**{k:v})))
  with self.assertRaises(ValueError):n.request(b'{"schema":1,"schema":2}')
 def test_source_closed(self):
  q=n.source_receipt(n.APPROVED);n.flags(q);self.assertFalse(q['render_executado']);self.assertEqual(q['frames'],480)
  with patch.dict('os.environ',{},clear=True):
   with self.assertRaises(ValueError):n.identity()
  for k in ('publicacao','gateway_ready','can_export'):
   with self.assertRaises(ValueError):n.flags(dict(q,**{k:True}))
 def test_actual_geometry_shape_tamper(self):
  # Synthetic geometry structure from formula only; never actual browser evidence.
  rows=[]
  for f in range(n.N):
   panels=[];ps=[]
   for sg in [-1,1]:
    points,tip=n.expected(f,sg);ps+=points
    panels.append(dict(side=sg,angle=n.angle(f,sg),minY=min(p[1] for p in points),minX=min(p[0] for p in points),maxX=max(p[0] for p in points),maxError=0,maxLocalFoldError=0,seam=[0,0],creases=[[.6,.09-.014],[.6,.09+.014],[1.1,-.09-.014],[1.1,-.09+.014]],vertices=48,tip=tip))
   xy=list(map(n.project,ps));box=[min(x[0] for x in xy),min(x[1] for x in xy),max(x[0] for x in xy),max(x[1] for x in xy)]
   rows.append(dict(f=f,bbox=box,m=panels,rays=[dict(side=sg,z=z,y=n.THICK) for sg in [-1,1] for z in [-n.Y*.85,n.Y*.85]],deskRays=[dict(x=x,z=z,y=0) for x in [-n.HX/2,n.HX/2] for z in [-n.Y*.6,n.Y*.6]],sideGap=panels[1]['minX']-panels[0]['maxX'],deskGap=0))
  q=n.geometry(rows);self.assertEqual(q['hinge_rays'],1920);self.assertEqual(q['desk_rays'],1920)
  for k,v in [('seam',[.01,0]),('tip',[0,0]),('minY',0),('creases',[[.6,0]]*5)]:
   a=rows[200]['m'][0];old=a[k];a[k]=v
   with self.assertRaises(ValueError):n.geometry(rows)
   a[k]=old
 def test_roi_and_md5(self):
  from nz_vox_native_neutral_encode import framehashes
  md=b'\n'.join(f'{i}, {i:032x}'.encode() for i in range(n.N));self.assertEqual(len(framehashes(md)),n.N)
  with self.assertRaises(ValueError):framehashes(b'\n'.join([b'0, '+b'a'*32]*n.N))
  with patch.object(n,'SIZE',4):
   b=b''.join(bytes([i%200])*4 for i in range(n.N));q=n.roi_metrics(b);self.assertEqual(q['pairs'],479);self.assertEqual(n.verify_roi(b,q),q)
   q['hashes'][0]='bad'
   with self.assertRaises(ValueError):n.verify_roi(b,q)
   with self.assertRaises(ValueError):n.roi_metrics(bytes(n.N*4))
 def test_receipt_tamper(self):
  from tempfile import TemporaryDirectory
  from pathlib import Path
  from nz_vox_native_neutral_encode import files_evidence,validate_final
  with TemporaryDirectory() as t:
   d=Path(t);md=b'\n'.join(f'{i}, {i:032x}'.encode() for i in range(n.N))
   for filename in ('source-converted.md5','decoded.md5'):(d/filename).write_bytes(md)
   (d/'review.mp4').write_bytes(b'video');(d/'folha.jpg').write_bytes(b'sheet')
   r=dict(n.source_receipt(n.APPROVED),**files_evidence(d),state='isolated_proof_review_ready',render_executado=True)
   (d/'receipt.json').write_bytes(n.canonical(r));validate_final(d,r)
   (d/'folha.jpg').write_bytes(b'changed')
   with self.assertRaises(ValueError):validate_final(d,r)
if __name__=='__main__':unittest.main()
