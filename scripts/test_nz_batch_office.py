import copy,json,tempfile,unittest,subprocess
from pathlib import Path
import nz_geo_gateway as G, nz_geo_unified as U
import nz_dot_matrix_fixture as D,nz_cyber_hud_fixture as C,nz_probability_physics_fixture as P,nz_flat_fish_fixture as F
from test_dot import env as dot
from test_hud import envelope as hud
from test_probability import req as prob
from test_fish import request as fish
ROOT=Path(__file__).resolve().parents[1]
class BatchOffice(unittest.TestCase):
 def test_four_closed_routes_and_exact_frame_counts(self):
  for maker,mod,frames in [(dot,D,540),(hud,C,540),(prob,P,570),(fish,F,576)]:
   with self.subTest(mod=mod.MOTOR):
    x=maker();x['operacao']='render'
    x=G.decode(G.canonical(x))
    with tempfile.TemporaryDirectory() as td:
     out=Path(td)/'gateway-out';out.mkdir()
     r=G.stage(x,ROOT,out);e=U.dispatch(r)
     self.assertEqual(r['frames'],frames);self.assertEqual(e['NZ_MOTOR'],mod.MOTOR)
     self.assertFalse(r['publicacao']);self.assertFalse(r['render_executado'])
     self.assertEqual(r['render_interval']['frames'],frames)
     for wrong in (frames+1,True):
      bad=copy.deepcopy(r);bad['frames']=wrong
      with self.assertRaises(ValueError):U.dispatch(bad)
     with self.assertRaises(ValueError):U.browser_checked(r)
 def test_manual_evidence_is_fail_closed(self):
  from test_dot import P as DP
  from test_hud import PIN as CP
  for m,maker,pin in [(D,dot,DP),(C,hud,CP)]:
   with tempfile.TemporaryDirectory() as td:
    out=Path(td)/'gateway-out';out.mkdir()
    x=maker();x['operacao']='render'
    r=m.stage(x,pin,out);r=m.check_local(out.parent/m.STAGE,r,pin)
    r.update(estado='state_checked',kit_checkout=True)
    b=dict(samples=10,seek_pass=10,raw_evidence_sha256='a'*64)
    for key,field in [('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('renderer_sha256','sha256_renderer_adaptado'),('origin_sha256','sha256_peca_canonica')]:b[key]=r[field]
    if m is D:b.update(roi_samples=35,physical_min=1.2,dot_min=1.1)
    else:b.update(physical_samples=34,physics_min=1.1,plan_sha256=r['sha256_plan_adaptado'],compiled_sha256=r['sha256_scene_compilada'])
    r['check_nativo_browser']=b
    U.require_render(U.browser_checked(r))
    for k,v in [('seek_pass',9),('source_sha256','b'*64),('raw_evidence_sha256','bad')]:
     bad=copy.deepcopy(r);bad['check_nativo_browser'][k]=v
     with self.assertRaises(ValueError):U.browser_checked(bad)
 def test_native_fish_and_probability_evidence_is_fail_closed(self):
  for m,maker,params,frames in [(F,fish,F.TRACKS,576),(P,prob,P.PRESETS,570)]:
   with tempfile.TemporaryDirectory() as td:
    parent=Path(td);out=parent/'gateway-out';out.mkdir();x=maker();x['operacao']='render'
    r=G.stage(x,ROOT,out)
    r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,index_sha256='e'*64)
    if m is P:r['runtime_brief_sha256']='f'*64
    keys=[('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado'),('context_sha256','context_sha256'),('index_sha256','index_sha256')]
    if m is P:keys.append(('runtime_brief_sha256','runtime_brief_sha256'))
    binds={k:r[f] for k,f in keys}
    c=[]
    for t in params:
     y=maker(t) if m is F else maker(preset=t)
     if m is F:
      _,files=F.build(y,*F.originals(ROOT))
     else:_,files=P.build(y,*P.originals(ROOT))
     for n in ('story.js','brief.json'):(parent/n).write_bytes(files[n])
     q=json.loads(subprocess.check_output(['node',str(ROOT/Path(m.REL)/'check.cjs'),str(parent/'story.js'),str(parent/'brief.json')],text=True))
     c.append({'trajeto':t,**q})
    r['check_nativo_estados']=dict(samples=frames,boundary_cases=3,cases=c,**binds)
    b=dict(samples=frames,unique=frames,seek_pass=10,native_1to1_rgba_seek_exact=10,scaled_roi_rgba_seek_exact=10,canvas_readback_context=True,source_frame_list_sha256='a'*64,**binds)
    if m is F:b.update(geometry_changed=575,chrome_backend='swiftshader',chrome_product='Chrome/test')
    else:
     selected=next(z for z in c if z['trajeto']==r['parametros_normalizados']['trajeto']);r['check_nativo_estados']['selected']=selected
     b.update(board_changed=560,max_static_frames=1,board_lag_min_ratio=.01,state_sha256=selected['state_sha256'],canvas_contexts=3)
    r['check_nativo_browser']=b
    U.require_render(U.browser_checked(r))
    for k,v in [('seek_pass',9),('source_sha256','b'*64),('unique',frames-1)]:
     bad=copy.deepcopy(r);bad['check_nativo_browser'][k]=v
     with self.assertRaises(ValueError):U.browser_checked(bad)
 def test_schema3_and_edit_grid_all_four(self):
  from nz_geo_edicao import edit_grid
  for maker,m in [(dot,D),(hud,C),(prob,P),(fish,F)]:
   x=maker();x['operacao']='validar';x=G.decode(G.canonical(x))
   nxt={'schema':3,'id':'test-new-progression','base':x['pedido']['id'],'destino':x['destino'],'operacao':'render'}
   y=G.resolve_request(G.canonical(nxt),[x]);G.history_gate(y,[x])
   with tempfile.TemporaryDirectory() as td:
    r=G.stage(y,ROOT,Path(td)/'gateway-out')
    grid,_,_=edit_grid(y['peca'],r)
    self.assertEqual(grid['planos'][-1]['ate_exclusivo'],r['frames'])
   bad=copy.deepcopy(x);bad['pedido'].update(id='different-id',peca='different-slug')
   with self.assertRaises(ValueError):G.history_gate(bad,[x])
 def test_schema_all_four(self):
  s=json.loads((ROOT/'geo/gateway/envelope.schema.json').read_text())
  for m in (D,C,P,F):
   self.assertIn(m.MOTOR,s['properties']['pedido']['properties']['motor']['enum'])
  self.assertEqual(len(s['properties']['peca']['oneOf']),len(s['allOf']))
if __name__=='__main__':unittest.main()
