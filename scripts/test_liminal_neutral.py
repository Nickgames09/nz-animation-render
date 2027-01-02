import unittest,json,hashlib
from pathlib import Path
import nz_liminal_neutral as n
class Tests(unittest.TestCase):
 def test_exact_request(self):
  self.assertEqual(n.request(n.canonical(n.APPROVED)),n.APPROVED)
  for k,v in [('motor','x'),('duration',8),('fps',30),('text','no'),('profile','other')]:
   q=dict(n.APPROVED,**{k:v})
   with self.assertRaises(ValueError):n.request(n.canonical(q))
  with self.assertRaises(ValueError):n.request(b'{"mode":"x","mode":"y"}')
 def test_source_only_cannot_authorize(self):
  from unittest.mock import patch
  with patch.dict('os.environ',{},clear=True):
   with self.assertRaises(ValueError):n.runner_identity()
 def test_audit_receipt(self):
  q=n.stage_source(n.APPROVED)
  self.assertFalse(q['publicacao']);self.assertFalse(q['can_export']);self.assertEqual(q['frames'],540);self.assertFalse(q['render_executado'])
 def test_native_evidence_fail_closed(self):
  for x in [{},{'revision':'160','unique':540,'hashes':['a'*64]*540}]:
   with self.assertRaises(ValueError):n.native_evidence(x)
 def test_native_registration_before_three_load(self):
  import subprocess
  code="const vm=require('node:vm');let registered;const c={RS:{define:x=>registered=x}};c.window=c;vm.createContext(c);vm.runInContext("+json.dumps(n.story_source().decode())+",c);if(!registered||!registered.three||typeof registered.init!=='function')throw Error('native registration');"
  subprocess.run(["node","-e",code],check=True)
 def test_pinned_renderer_patch(self):
  p=Path(__file__).resolve().parents[2]/'nz-reel-city-candidate-private/audit-kit/scripts/render-video.mjs'
  if p.exists():
   code=n.renderer(p.read_bytes());self.assertIn(b'NZ_LIMINAL_RUNTIME',code);self.assertIn(b'const b=await frame(i/fps)',code)
  with self.assertRaises(ValueError):n.renderer(b'foreign')
if __name__=='__main__':unittest.main()
