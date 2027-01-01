import json,tempfile,unittest
from pathlib import Path
import nz_geo_gateway as gw,nz_geo_unified as uni,nz_math_manim_fixture as m
from test_nz_math_manim_fixture import env
from nz_geo_edicao import write_edit_kit
from nz_geo_oficina import local_receipt,verify_bundle
ROOT=Path(__file__).resolve().parents[1]
class Office(unittest.TestCase):
 def test_register_schema(self):
  self.assertIn(m.MOTOR,uni.ROUTES);self.assertIn(m.MOTOR,gw.REEL_DATA)
  s=json.loads((ROOT/'geo/gateway/envelope.schema.json').read_text());self.assertIn(m.MOTOR,s['properties']['pedido']['properties']['motor']['enum'])
 def test_progression_and_native_receipt_gate(self):
  try:x=gw.decode(gw.canonical(env()))
  except ValueError:self.fail('Math route rejected by office')
  follow={'schema':3,'destino':'github-public-review','id':'unit-math-render','base':x['pedido']['id'],'operacao':'render'}
  y=gw.resolve_request(gw.canonical(follow),[x]);gw.history_gate(y,[x])
  with tempfile.TemporaryDirectory() as t:
   d=Path(t);o=d/'out';o.mkdir();r=gw.stage(y,ROOT,o);self.assertEqual(uni.dispatch(r)['NZ_STAGE'],'math-manim-stage')
   c=m.check_states(d/'math-manim-stage/story.js',d/'math-manim-stage/brief.json')
   bind={'config_sha256':r['config_sha256'],'source_sha256':r['sha256_fonte_adaptada'],'origin_sha256':r['origem_sha256_declarado']}
   c.update(bind,boundary_cases=9)
   rr=dict(r,estado='state_checked',kit_lock='PASS',kit_checkout=True,check_nativo_estados=c)
   with self.assertRaises(ValueError):uni.browser_checked(rr)
   b=dict(bind,samples=576,unique=576,seek_pass=10,geometry_changed=270,native_1to1_rgba_seek_exact=10,scaled_roi_rgba_seek_exact=10,source_frame_list_sha256='a'*64)
   good=dict(rr,check_nativo_browser=b);checked=uni.browser_checked(good);uni.require_render(checked)
   for k,v in [('geometry_changed',239),('unique',575),('seek_pass',True),('source_sha256','b'*64),('scaled_roi_rgba_seek_exact',9)]:
    with self.assertRaises(ValueError):uni.browser_checked(dict(good,check_nativo_browser=dict(b,**{k:v})))
   for k,v in [('boundary_cases',8),('collision',1),('state_unique',575),('endpoint',False)]:
    with self.assertRaises(ValueError):uni.browser_checked(dict(good,check_nativo_estados=dict(c,**{k:v})))
 def test_client_recovers_math_edit_kit(self):
  try:x=gw.decode(gw.canonical(env('render')))
  except ValueError:self.fail('Math route rejected by client')
  raw=gw.canonical(x)
  with tempfile.TemporaryDirectory() as t:
   o=Path(t)/'out';o.mkdir();r=gw.stage(x,ROOT,o)
   r.update(git_commit='1'*40,request_sha256=gw.digest(raw));write_edit_kit(o,x,r)
   v=o/'review.mp4';v.write_bytes(b'byte fixture');r.update(estado='rendered',qa_tecnico='PASS',review_mp4_sha256=gw.digest(v.read_bytes()),publicacao=False)
   (o/'receipt.json').write_bytes(gw.canonical(r));rec=local_receipt(x,raw,r['git_commit'])
   self.assertEqual(verify_bundle(rec,o)['videos'],['review.mp4'])
   v.write_bytes(b'changed')
   with self.assertRaises(ValueError):verify_bundle(rec,o)
if __name__=='__main__':unittest.main()
