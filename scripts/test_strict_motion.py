import json,subprocess,tempfile,unittest
from pathlib import Path
import nz_isometric_fixture as k
from test_iso import envelope
PIN=Path(__file__).resolve().parents[1]/'engines/reel/isometric-gateway/pinned'
class TestMeasuredWindows(unittest.TestCase):
 def test_measured_window_actions(self):
  for profile in ('caminho',):
   with tempfile.TemporaryDirectory() as t:
    root=Path(t);k.stage(envelope(preset=profile),PIN,root/'out');d=root/k.STAGE
    src="""const T=require('./timeline.js');const t=[62,106,226,258,379,423,509,539].map(f=>T.stateAt(f/60)); console.log(JSON.stringify(t))"""
    w=json.loads(subprocess.check_output(['node','-e',src],cwd=d,text=True))
    # Full construction persists; real anchored storefront shutters provide substantial local movement in later measured windows.
    self.assertGreater(sum(b-a for a,b in zip(w[0]['buildRow'],w[1]['buildRow'])),2)
    self.assertGreater(abs(w[2]['truck']-w[3]['truck']),.25)
    self.assertGreater(w[3]['shutters'][0]['lift']-w[2]['shutters'][0]['lift'],.65)
    self.assertGreater(w[5]['shutters'][1]['lift']-w[4]['shutters'][1]['lift'],.85)
    self.assertGreater(w[5]['shutters'][2]['lift']-w[4]['shutters'][2]['lift'],.70)
    self.assertGreater(w[7]['shutters'][3]['lift']-w[6]['shutters'][3]['lift'],.75)
if __name__=='__main__':unittest.main()
