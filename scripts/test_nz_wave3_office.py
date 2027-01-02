import json,tempfile,unittest,subprocess
from pathlib import Path
import nz_geo_gateway as G,nz_geo_unified as U
import nz_sticker_fixture as S,nz_isometric_fixture as I,nz_isometric_office_qa as IQ
from test_nz_sticker_fixture import env as sticker
from test_iso import envelope as isometric
import test_iso_office as it
ROOT=Path(__file__).resolve().parents[1]
class Wave3(unittest.TestCase):
 def test_closed_routes(self):
  for maker,n in ((sticker,576),):
   x=maker();x['operacao']='render';x=G.decode(G.canonical(x))
   with tempfile.TemporaryDirectory() as td:
    out=Path(td)/'gateway-out';out.mkdir();r=G.stage(x,ROOT,out)
    self.assertEqual((r['frames'],U.dispatch(r)['NZ_NATIVE']),(n,'1'))
    self.assertEqual(r['render_interval']['frames'],n);self.assertFalse(r['publicacao'])
    with self.assertRaises(ValueError):U.require_render(r)
 def test_iso_evidence_archived_receipt_blocked(self):
  t=it.Office();t.setUp()
  try:
   r=dict(t.r,operacao='render',render_interval={'start_frame':0,'frames':540,'shot_id':None},estado='state_checked',kit_lock='PASS',kit_checkout=True,check_nativo_estados=t.s,check_nativo_browser=IQ.browser_evidence(t.r,t.native,t.seek,t.physical,t.gate,t.physical['sha256']))
   # The original isolated native tests remain in test_iso_office; public dispatch stays blocked even with matching evidence.
   with self.assertRaises(ValueError):U.browser_checked(r)
   with self.assertRaises(ValueError):U.require_render(r)
   with self.assertRaises(ValueError):U.browser_checked(r|{'check_nativo_browser':r['check_nativo_browser']|{'contactSamples':1}})
  finally:t.doCleanups()
 def test_sticker_evidence(self):
  x=sticker();x['operacao']='render';x=G.decode(G.canonical(x))
  with tempfile.TemporaryDirectory() as td:
   d=Path(td);out=d/'gateway-out';out.mkdir();r=G.stage(x,ROOT,out)
   cases=[]
   for p in S.PROFILES:
    rec,files=S.build(sticker(p),*S.originals(ROOT));(d/'story.js').write_bytes(files['story.js']);(d/'brief.json').write_bytes(files['brief.json'])
    q=json.loads(subprocess.check_output(['node',str(ROOT/S.REL/'check.cjs'),str(d/'story.js'),str(d/'brief.json')],text=True));cases.append({'perfil':p,**q})
   b={'samples':576,'unique':576,'seek_pass':10,'native_1to1_rgba_seek_exact':10,'scaled_roi_rgba_seek_exact':10,'geometry_changed':425,'physical_changed':425,'physical_samples':cases[0]['moving'],'canvas_readback_context':True,'canvas_contexts':3,'source_frame_list_sha256':'a'*64}
   r.update(index_sha256='b'*64,brief_js_sha256='c'*64)
   l={'samples':576,'cases':cases,'boundary_cases':3}
   for k,field in (('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado'),('context_sha256','context_sha256'),('index_sha256','index_sha256'),('brief_js_sha256','brief_js_sha256')):l[k]=b[k]=r[field]
   r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,check_nativo_estados=l,check_nativo_browser=b)
   U.require_render(U.browser_checked(r))
   with self.assertRaises(ValueError):U.browser_checked(r|{'check_nativo_browser':b|{'physical_changed':0}})
 def test_liquid_evidence(self):
  import nz_liquid_motion_fixture as L
  from test_liquid import req,src,CHECK
  x=req(op='render');x=G.decode(G.canonical(x))
  with tempfile.TemporaryDirectory() as td:
   d=Path(td);out=d/'gateway-out';out.mkdir();r=G.stage(x,ROOT,out);self.assertEqual((r['frames'],U.dispatch(r)['NZ_NATIVE']),(540,'1'))
   cases=[]
   for p in L.PRESETS:
    rec,files=L.build(req(p),src());(d/'timeline.cjs').write_bytes(files['timeline.cjs'])
    q=json.loads(subprocess.check_output(['node',str(CHECK),str(d/'timeline.cjs')],text=True));cases.append({'sequencia':p,**q})
   c=next(q for q in cases if q['sequencia']==x['peca']['parametros']['sequencia'])
   r.update(index_sha256='b'*64,runtime_brief_sha256='c'*64)
   l=dict(samples=540,boundary_cases=2,cases=cases,selected=c)
   b=dict(samples=540,unique_seeks=8,exact_rounds=2,warmup_frames=16,deterministic=True,state_sha256=c['state_sha256'],geometry_sha256=c['geometry_sha256'],raw_evidence_sha256='a'*64)
   b['physical']=dict(poses=540,fps=60,unique_seeks=8,exact_rounds=2,warmup_frames=16,deterministic=True,camera_error=0,uniform_error=0,max_audit_volume_error=c['maxErr'],max_world_step=c['maxStep'],world_travel_per_second=c['travel'],contact_components=c['contacts'],radius_range=[c['minR'],c['maxR']],world_bounds=c['bounds'],min_shape_width=c['minWidth'],source_raster=[360,640])
   b['roi']=dict(roi=[12,40,156,232],samples=19,deltas=[.4]*18,median=.4,tail_median=.4)
   for k,field in (('source_sha256','sha256_fonte_adaptada'),('config_sha256','config_sha256'),('origin_sha256','origem_sha256_declarado'),('warmup_sha256','warmup_sha256'),('timeline_sha256','timeline_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')):l[k]=b[k]=r[field]
   r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,check_nativo_estados=l,check_nativo_browser=b)
   U.require_render(U.browser_checked(r))
   with self.assertRaises(ValueError):U.browser_checked(r|{'check_nativo_browser':b|{'warmup_frames':15}})
