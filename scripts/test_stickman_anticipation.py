"""Physical regression of measured source freeze window 4.15–4.71667s; no browser or render."""
import json,subprocess,tempfile,unittest
from pathlib import Path
import nz_stickman_fixture as m
ROOT=Path(__file__).resolve().parents[1]
def report(tl):
 with tempfile.TemporaryDirectory() as t:
  p=Path(t);(p/'timeline.cjs').write_bytes(tl)
  js="""const {state}=require('./timeline.cjs'),q=Array.from({length:35},(_,i)=>state((249+i)/60)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);function stats(get,metric){const a=q.map(get),ds=a.slice(1).map((v,i)=>metric(a[i],v));return{travel:metric(a[0],a.at(-1)),sum:ds.reduce((u,v)=>u+v,0),min:Math.min(...ds),static:ds.filter(v=>v<1e-8).length}};const feet=q.slice(1).reduce((mx,p,i)=>Math.max(mx,...p.feet.map((f,j)=>dist(f,q[i].feet[j]))),0);const grip=Math.max(...q.map(p=>dist(p.armR.end,p.can.handle)));console.log(JSON.stringify({head:stats(p=>p.head,dist),shoulder:stats(p=>p.shoulder,dist),handle:stats(p=>p.can.handle,dist),tilt:stats(p=>p.can.tilt,(a,b)=>Math.abs(a-b)),feet,grip}));"""
  return json.loads(subprocess.check_output(['node','-e',js],cwd=p,text=True))
class Motion(unittest.TestCase):
 def test_anticipation_window_is_physically_active(self):
  orig=m.originals(ROOT)['timeline.cjs'];fixed=m.compile_timeline(orig,'passos-curtos');q=report(fixed)
  # Every one of the 34 actual successive state intervals moves the head, shoulder,
  # carrying hand and tilt, while feet stay planted and contact is exact.
  for key,min_travel in [('head',.09),('shoulder',.065),('handle',.08),('tilt',.20)]:
   self.assertEqual(q[key]['static'],0,key);self.assertGreater(q[key]['min'],.0007,key);self.assertGreater(q[key]['travel'],min_travel,key)
  self.assertEqual(q['feet'],0);self.assertEqual(q['grip'],0)
  self.assertEqual(m.physical(fixed,ROOT)['reverse'],540)
 def test_other_preset_and_original_unchanged(self):
  raw=m.originals(ROOT)['timeline.cjs'];self.assertEqual(m.digest(raw),m.HASHES['timeline.cjs'])
  other=m.compile_timeline(raw,'passos-alternados');q=m.physical(other,ROOT)
  self.assertEqual(q['state_sha256'],'faebbae5824ccd90d9681d93aeba541bd61ee42aff2ca43fa4b24cc4be125ed5')
  self.assertEqual(q['swing_starts'],[6,6]);self.assertEqual(q['events'],42)
if __name__=='__main__':unittest.main()
