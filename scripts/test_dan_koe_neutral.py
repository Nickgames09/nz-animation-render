import copy,json,subprocess,unittest
from unittest.mock import patch
import nz_dan_koe_neutral as n
class Tests(unittest.TestCase):
 def test_exact_request(self):
  self.assertEqual(n.request(n.canonical(n.APPROVED)),n.APPROVED)
  for k,v in [('motor','x'),('fps',30),('duration',8),('profile','other'),('lines',['story'])]:
   with self.assertRaises(ValueError):n.request(n.canonical(dict(n.APPROVED,**{k:v})))
  with self.assertRaises(ValueError):n.request(b'{"schema":1,"schema":2}')
 def test_source_closed(self):
  with patch.dict('os.environ',{},clear=True):
   with self.assertRaises(ValueError):n.identity()
  q=n.source_receipt(n.APPROVED);n.flags(q);self.assertFalse(q['render_executado']);self.assertEqual(q['frames'],330)
  for k in ('can_export','gateway_ready','publicacao'):
   with self.assertRaises(ValueError):n.flags(dict(q,**{k:True}))
 def test_native_geometry_shape_tamper(self):
  # Actual pure native algorithm via Node, synthetic dark samples only (not browser evidence).
  src=(n.ENGINE/'motion.mjs').as_uri()
  code="import {compile,state,topology,N} from "+json.dumps(src)+";const q=compile({profile:'branch-contact-v1',fps:60,duration:5.5});console.log(JSON.stringify({topology,rows:Array.from({length:N},(_,f)=>{let s=state(q,f);return {f,root:s.root,rootPixel:20,rows:s.rows.map(x=>({...x,samples:[20,20,20]}))}})}));"
  a=json.loads(subprocess.check_output(['node','--input-type=module','-e',code]));rows,top=a['rows'],a['topology']
  self.assertEqual(n.geometry(rows,top)['parent_contacts'],8004)
  for k,v in [('tip',[0,0]),('parent',None),('samples',[255,20,20])]:
   old=rows[200]['rows'][1][k];rows[200]['rows'][1][k]=v
   with self.assertRaises(ValueError):n.geometry(rows,top)
   rows[200]['rows'][1][k]=old
 def test_roi_and_md5(self):
  from nz_dan_koe_neutral_encode import framehashes
  md=b'\n'.join(f'{i}, {i:032x}'.encode() for i in range(n.N));self.assertEqual(len(framehashes(md)),n.N)
  with self.assertRaises(ValueError):framehashes(b'\n'.join([b'0, '+b'a'*32]*n.N))
  with self.assertRaises(ValueError):n.roi_metrics(b'')
  # Synthetic bytes-only, fixed dark foreground and changing background, not real motion evidence.
  rows=b''.join(bytes([20])*10+bytes([120+i%120])*74990 for i in range(n.N));r=n.roi_metrics(rows)
  self.assertEqual(r['pairs'],329);self.assertEqual(r['lagPairs'],300);self.assertEqual(n.verify_roi(rows,r),r)
  r['hashes'][0]='bad'
  with self.assertRaises(ValueError):n.verify_roi(rows,r)
 def test_receipt_tamper(self):
  from tempfile import TemporaryDirectory
  from pathlib import Path
  from nz_dan_koe_neutral_encode import files_evidence,validate_final
  with TemporaryDirectory() as t:
   d=Path(t);md=b'\n'.join(f'{i}, {i:032x}'.encode() for i in range(n.N))
   for filename in ('source-converted.md5','source-full-converted.md5','decoded.md5'):(d/filename).write_bytes(md)
   (d/'review.mp4').write_bytes(b'video');(d/'folha.jpg').write_bytes(b'sheet')
   r=dict(n.source_receipt(n.APPROVED),**files_evidence(d),state='isolated_proof_review_ready',render_executado=True)
   (d/'receipt.json').write_bytes(n.canonical(r));validate_final(d,r)
   (d/'folha.jpg').write_bytes(b'changed')
   with self.assertRaises(ValueError):validate_final(d,r)
if __name__=='__main__':unittest.main()
