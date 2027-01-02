import unittest,tempfile,copy,json,hashlib
from pathlib import Path
import nz_geo_gateway as gw
import nz_geo_unified as u
from nz_geo_edicao import write_edit_kit
import nz_stickman_fixture as s
from test_stickman_technical import req,ROOT
class Integration(unittest.TestCase):
 def test_registry(self):
  self.assertEqual(len(u.ROUTES),40);self.assertEqual(set(u.ROUTES),set(gw.REEL_DATA));self.assertNotIn('reel-skills-case-file-moody',u.ROUTES)
  for motor in ('reel-skills-isometric-2-5d','reel-skills-pixel-16bit'):self.assertNotIn(motor,u.ROUTES)
  schema=json.loads((ROOT/'geo/gateway/envelope.schema.json').read_text());self.assertIn(s.MOTOR,schema['properties']['pedido']['properties']['motor']['enum'])
 def test_real_edit_kit(self):
  for op in ('validar','check','render'):
   with tempfile.TemporaryDirectory() as t:
    p=Path(t);out=p/'gateway-out';out.mkdir()
    x=gw.decode(gw.canonical(req(op=op)));r=gw.stage(x,ROOT,out);r.update(git_commit='1'*40,request_sha256=gw.digest(gw.canonical(x)),history_entries=0,invalid_history_entries=0)
    write_edit_kit(out,x,r);self.assertEqual(u.dispatch(r)['NZ_MOTOR'],s.MOTOR)
    self.assertEqual(len(r['edicao']),5);self.assertEqual(json.loads((out/'edicao/montagem.json').read_text())['quadros'],540)
    self.assertEqual(r['render_interval'],{'start_frame':0,'frames':540,'shot_id':None} if op=='render' else None)
    self.assertFalse(r['publicacao'])
    with self.assertRaises(ValueError):u.require_render(r)
 def test_history(self):
  a=req();b=copy.deepcopy(a);b['pedido'].update(id='other-technical',peca='other-technical')
  with self.assertRaises(ValueError):gw.history_gate(b,[a])
  b=req('passos-alternados');b['pedido'].update(id='other-technical',peca='other-technical');gw.history_gate(b,[a])
 def test_native_receipt_gates(self):
  with tempfile.TemporaryDirectory() as t:
   out=Path(t)/'out';out.mkdir();r=gw.stage(gw.decode(gw.canonical(req(op='render'))),ROOT,out)
   raw=s.originals(ROOT)['timeline.cjs']
   cases=[dict(preset=p,**s.physical(s.compile_timeline(raw,p),ROOT)) for p in s.PRESETS]
   r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,index_sha256='1'*64,runtime_brief_sha256='2'*64)
   bind={'config_sha256':r['config_sha256'],'origin_sha256':r['origem_sha256_declarado'],'source_sha256':r['sha256_fonte_adaptada'],'timeline_sha256':r['timeline_sha256'],'brief_sha256':r['sha256_brief_canonica'],'index_sha256':r['index_sha256'],'runtime_brief_sha256':r['runtime_brief_sha256'],'warmup_sha256':r['warmup_sha256']}
   r['check_nativo_estados']=dict(samples=540,boundary_cases=2,cases=cases,selected=cases[0],historical=s.physical(raw,ROOT),**bind)
   # Synthetic metrics prove the receipt gate, never claim that a browser ran.
   p=dict(poses=540,fps=60,unique_seeks=8,exact_rounds=2,warmup_frames=16,deterministic=True,max_foot_drift=0,planted_pairs=743,min_idle_knee=150,min_support_knee=145,min_swing_knee=117,max_com_to_support=.26,max_hip_step=.008,max_hand_gap=0,drop_pose_count=1292,impact_pose_count=576,max_water_hit_error=.07,camera_matrix_error=0,dual_grip_frames=119,max_second_hand_gap=0,window_min_drops=10,window_shoulder_travel=.20,window_tilt_delta=.32,screen_bounds=[50,260,670,940])
   r['check_nativo_browser']=dict(samples=540,unique=540,native_seek_exact=8,physical=p,state_sha256=cases[0]['state_sha256'],lag_samples=510,lag_min=.1,source_frame_list_sha256='3'*64,**bind)
   checked=u.browser_checked(r);u.require_render(checked)
   for k,v in [('max_foot_drift',.001),('min_idle_knee',144),('min_swing_knee',94),('window_min_drops',6),('window_tilt_delta',.20),('screen_bounds',[24,260,670,940]),('max_hand_gap',-1),('camera_matrix_error',.0001)]:
    bad=copy.deepcopy(r);bad['check_nativo_browser']['physical'][k]=v
    with self.subTest(k=k),self.assertRaises(ValueError):u.browser_checked(bad)
   for k,v in [('lag_min',.05),('native_seek_exact',7),('state_sha256','0'*64),('source_sha256','0'*64),('unique',539)]:
    bad=copy.deepcopy(r);bad['check_nativo_browser'][k]=v
    with self.subTest(k=k),self.assertRaises(ValueError):u.browser_checked(bad)
if __name__=='__main__':unittest.main()
