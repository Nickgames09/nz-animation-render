import json,unittest
from unittest.mock import patch
import nz_sims_neutral as n
class Tests(unittest.TestCase):
 def test_exact_request(self):
  self.assertEqual(n.request(n.canonical(n.APPROVED)),n.APPROVED)
  for k,v in [('motor','x'),('fps',60),('duration',8),('profile','other'),('text','story')]:
   with self.assertRaises(ValueError):n.request(n.canonical(dict(n.APPROVED,**{k:v})))
  with self.assertRaises(ValueError):n.request(b'{"schema":1,"schema":2}')
 def test_source_never_authorizes_render(self):
  with patch.dict('os.environ',{},clear=True):
   with self.assertRaises(ValueError):n.runner_identity()
 def test_source_proof_has_no_pending_pixels(self):
  q=n.source_receipt(n.APPROVED)
  self.assertIs(q['gateway_ready'],False);self.assertIs(q['proof_only'],True);self.assertFalse(q['publicacao']);self.assertFalse(q['can_export']);self.assertFalse(q['render_executado']);self.assertEqual(q['frames'],270)
 def test_decoded_source_motion_and_unique_gate(self):
  from nz_sims_neutral_encode import metrics,framehashes
  rows=b''.join(bytes([i])*4 for i in range(16))
  self.assertEqual(metrics(rows,16,4)['moving_pairs'],15)
  with self.assertRaises(ValueError):metrics(bytes(16*4),16,4)
  md=b'\n'.join(f'{i}, {i:032x}'.encode() for i in range(270))
  self.assertEqual(len(framehashes(md)),270)
  with self.assertRaises(ValueError):framehashes(b'\n'.join([b'0, '+b'a'*32]*270))
 def test_review_conversion_and_binding(self):
  from nz_sims_neutral_encode import converted_review_evidence,validate_final_receipt
  from tempfile import TemporaryDirectory
  from pathlib import Path
  md=b'\n'.join(f'{i}, {i:032x}'.encode() for i in range(270))
  with TemporaryDirectory() as t:
   d=Path(t);(d/'review-source.md5').write_bytes(md)
   evidence=converted_review_evidence(d)
   self.assertEqual(evidence['review_source_decoded_unique'],270)
   self.assertEqual(evidence['review_source_sha256'],n.sha(md))
   (d/'review.mp4').write_bytes(b'video');(d/'folha.jpg').write_bytes(b'sheet')
   r=dict(n.source_receipt(n.APPROVED),**evidence, state='isolated_proof_review_ready',render_executado=True,video_sha256=n.sha(b'video'),sheet_sha256=n.sha(b'sheet'),bytes=5)
   (d/'receipt.json').write_bytes(n.canonical(r))
   validate_final_receipt(d,r)
   for key,value in [('gateway_ready',True),('proof_only',False),('can_export',True),('review_source_sha256','bad')]:
    bad=dict(r,**{key:value});(d/'receipt.json').write_bytes(n.canonical(bad))
    with self.assertRaises(ValueError):validate_final_receipt(d,bad)
   (d/'receipt.json').write_bytes(n.canonical(r));(d/'folha.jpg').write_bytes(b'changed')
   with self.assertRaises(ValueError):validate_final_receipt(d,r)
   (d/'review-source.md5').write_bytes(b'\n'.join([b'0, '+b'a'*32]*270))
   with self.assertRaises(ValueError):converted_review_evidence(d)
 def test_native_evidence_rejects_fake(self):
  for q in ({},{'ready':{'revision':'160'}},{'ready':{'revision':'169'},'hashes':['a'*64]*270}):
   with self.assertRaises(ValueError):n.native_evidence(q)
if __name__=='__main__':unittest.main()
