"""Source-only test for opt-in readback before the manual adapter's first context."""
import hashlib,json,subprocess,tempfile,unittest
from pathlib import Path
import nz_variety_captions_fixture as m
from test_variety_captions_technical import req
ROOT=Path(__file__).resolve().parents[1]
class Test(unittest.TestCase):
 def test_stage_context_bound(self):
  r,f=m.build(req(),m.originals(ROOT));self.assertEqual(m.digest(f['context.js']),r['context_sha256'])
  self.assertEqual(f['manual-variety.js'],m.originals(ROOT)['manual-variety.js'])
  with tempfile.TemporaryDirectory() as t:
   d=Path(t);r=m.stage(req(),ROOT,d/'out');st=d/m.STAGE
   self.assertEqual(m.verify_stage(st,r,ROOT),req())
   (st/'context.js').write_bytes(b'bad')
   with self.assertRaises(ValueError):m.verify_stage(st,r,ROOT)
 def test_before_native_and_manual(self):
  r,f=m.build(req(),m.originals(ROOT))
  kit=b'/* sentinel native kit */';out=m.assemble_runtime(f['brief.json'],f['context.js'],kit,f['story.js'],f['manual-variety.js'])
  self.assertEqual(out.count(f['context.js']),1);self.assertLess(out.index(f['context.js']),out.index(kit));self.assertLess(out.index(kit),out.index(f['manual-variety.js']))
  self.assertTrue(out.endswith(f['manual-variety.js']))
 def test_existing_main_context_not_reconfigured(self):
  r,f=m.build(req(),m.originals(ROOT))
  js="""const vm=require('node:vm'),a=require('node:assert/strict'),calls=[];const main={getContext(t,o){calls.push([t,o]);return {getContextAttributes(){return {willReadFrequently:true,colorSpace:'srgb'}}}}};const c={document:{readyState:'loading',getElementById:id=>{a.equal(id,'c');return main;}}};vm.runInNewContext(process.argv[1],c);a.equal(JSON.stringify(calls),JSON.stringify([['2d',{willReadFrequently:true,colorSpace:'srgb'}]]));"""
  subprocess.check_call(['node','-e',js,f['context.js'].decode()],timeout=10)
 def test_context_must_be_native_srgb_readback(self):
  r,f=m.build(req(),m.originals(ROOT))
  js="""const vm=require('node:vm'),a=require('node:assert/strict');for(const attrs of [{willReadFrequently:false,colorSpace:'srgb'},{willReadFrequently:true,colorSpace:'display-p3'}]){const c={document:{readyState:'loading',getElementById:()=>({getContext:()=>({getContextAttributes:()=>attrs})})}};a.throws(()=>vm.runInNewContext(process.argv[1],c));}"""
  subprocess.check_call(['node','-e',js,f['context.js'].decode()],timeout=10)
if __name__=='__main__':unittest.main()
