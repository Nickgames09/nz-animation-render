import copy,json,tempfile,unittest
from pathlib import Path
import nz_geo_gateway as gw
import nz_geo_unified as u
import nz_boil_line_fixture as b
from test_boil_line import envelope,ROOT
from test_boil_line_gate import Gate

class Integration(unittest.TestCase):
 def test_registry_schema_and_blocked(self):
  self.assertEqual(set(gw.REEL_DATA),set(u.ROUTES));self.assertEqual(len(u.ROUTES),34)
  self.assertIn(b.MOTOR,u.ROUTES)
  for blocked in ('reel-skills-isometric-2-5d','reel-skills-pixel-16bit'):
   self.assertNotIn(blocked,u.ROUTES);self.assertNotIn(blocked,gw.REEL_DATA)
  schema=json.loads((ROOT/'geo/gateway/envelope.schema.json').read_text())
  self.assertIn(b.MOTOR,schema['properties']['pedido']['properties']['motor']['enum'])
  self.assertEqual(len([i for i in schema['properties']['peca']['oneOf'] if i['properties']['motor'].get('const')==b.MOTOR]),1)
 def test_dispatch_and_history(self):
  for op in ('validar','check','render'):
   with tempfile.TemporaryDirectory() as t:
    p=Path(t);x=gw.decode(gw.canonical(envelope(op)));r=gw.stage(x,ROOT,p/'out');d=u.dispatch(r)
    self.assertEqual(d['NZ_MOTOR'],b.MOTOR);self.assertEqual(r['frames'],576)
    self.assertEqual(r['render_interval'], {'start_frame':0,'frames':576,'shot_id':None} if op=='render' else None)
    self.assertFalse(r['publicacao'])
    with self.assertRaises(ValueError):u.require_render(r)
 def test_no_source_or_control_gate_bypass(self):
  case=Gate();case.setUp();self.addCleanup(case.doCleanups)
  r=case.r;r['operacao']='render';r['render_interval']={'start_frame':0,'frames':576,'shot_id':None}
  r['estado']='state_checked'
  self.assertEqual(u.browser_checked(r)['estado'],'checked')
  for k in ('source_frame_list_sha256','no_boil_frame_list_sha256','no_boil_seek_pass','no_boil_lag_min'):
   bad=copy.deepcopy(r);bad['check_nativo_browser'].pop(k)
   with self.assertRaises((ValueError,KeyError)):u.browser_checked(bad)
if __name__=='__main__':unittest.main()
