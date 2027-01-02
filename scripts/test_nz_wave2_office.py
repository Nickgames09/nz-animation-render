"""Local synthetic evidence tests only; no browser/Actions/media."""
import tempfile,unittest,copy
from pathlib import Path
import nz_geo_gateway as G,nz_geo_unified as U
import nz_ui_launch_fixture as UI,nz_glitch_cut_fixture as GL,nz_aurora_glass_fixture as AU
import nz_ui_launch_office_qa as uq,nz_glitch_cut_office_qa as gq
from test_ui_launch import envelope as ui
from test_glitch import env as glitch
from test_aurora import req as aurora
import test_ui_launch_office as ut,test_office_glitch as gt,test_office_glow as glt
import nz_glow_particles_fixture as GLOW,nz_glow_particles_office_qa as gqo
from test_glow import env as glow
ROOT=Path(__file__).resolve().parents[1]
class Wave2(unittest.TestCase):
 def test_closed_routes(self):
  for maker,mod in ((ui,UI),(glitch,GL),(aurora,AU),(glow,GLOW)):
   x=maker();x['operacao']='render';x=G.decode(G.canonical(x))
   with tempfile.TemporaryDirectory() as td:
    out=Path(td)/'gateway-out';out.mkdir();r=G.stage(x,ROOT,out);d=U.dispatch(r)
    self.assertEqual((r['frames'],r['fps'],d['NZ_NATIVE']),(540,60,'1'))
    self.assertIn('NZ_RENDER_SCRIPT',d);self.assertFalse(r['publicacao'])
    self.assertEqual(r['render_interval'],{'start_frame':0,'frames':540,'shot_id':None})
    with self.assertRaises(ValueError):U.require_render(r)
    bad=copy.deepcopy(x);bad['peca']['codigo']='unauthorized';bad['origem_sha256']=G.digest(G.canonical(bad['peca']))
    with self.assertRaises(ValueError):G.decode(G.canonical(bad))
 def accept(self,r,local,browser):
  r=dict(r,operacao='render',render_interval={'start_frame':0,'frames':540,'shot_id':None},estado='state_checked',kit_lock='PASS',kit_checkout=True,check_nativo_estados=local,check_nativo_browser=browser)
  checked=U.browser_checked(r);U.require_render(checked)
  for key,v in [('samples',True),('seek_pass',9),('raw_evidence_sha256','bad'),('source_sha256','0'*64)]:
   with self.assertRaises(ValueError):U.browser_checked(r|{'check_nativo_browser':browser|{key:v}})
 def test_ui_evidence(self):
  t=ut.Office();t.setUp()
  try:self.accept(t.r,t.s,uq.browser_evidence(t.r,t.native,t.seek))
  finally:t.doCleanups()
 def test_glitch_evidence(self):
  r,q,x=gt.Office().evidence();self.accept(r,r['check_nativo_estados'],gq.browser_evidence(r,q,GL.canonical(x)))
 def test_glow_evidence(self):
  r,q,x=glt.Office().evidence();self.accept(r,r["check_nativo_estados"],gqo.browser_evidence(r,q,GLOW.canonical(x)))
 def test_aurora_evidence(self):
  x=aurora(op='render')
  with tempfile.TemporaryDirectory() as td:
   root=Path(td);out=root/'gateway-out';out.mkdir();r=G.stage(G.decode(G.canonical(x)),ROOT,out)
   local=AU.check_local(root/AU.STAGE,r,ROOT/'engines/reel/aurora-glass-gateway/pinned')
   b=dict(samples=540,unique=540,seek_pass=10,native_1to1_rgba_seek_exact=10,scaled_roi_rgba_seek_exact=10,roi_moved=530,max_static_frames=3,roi_min_ratio=.1,state_sha256=local['state_sha256'],source_frame_list_sha256='a'*64,raw_evidence_sha256='b'*64)
   for key,field in (('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('renderer_sha256','sha256_renderer_adaptado'),('origin_sha256','sha256_peca_canonica'),('plan_sha256','sha256_plan_adaptado')):b[key]=r[field]
   self.accept(r,local,b)
