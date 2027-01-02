"""Candidate-only registry and real local CLI (temporary Git checkout)."""
import copy,json,tempfile,unittest,subprocess,sys
from pathlib import Path
import nz_geo_gateway as G
import nz_geo_unified as U
import nz_geo_edicao as E
import nz_collage_annotated_fixture as C
from test_collage_annotated_route import envelope
import test_nz_bar_gateway as cli
ROOT=Path(__file__).resolve().parents[1]
class CollageOffice(unittest.TestCase):
 def test_registry_closed(self):
  self.assertEqual(len(U.ROUTES),37);self.assertEqual(set(U.ROUTES),set(G.REEL_DATA))
  schema=json.loads((ROOT/'geo/gateway/envelope.schema.json').read_text())
  self.assertEqual(set(schema['properties']['pedido']['properties']['motor']['enum']),set(U.ROUTES))
  self.assertEqual({x['properties']['motor']['const'] for x in schema['properties']['peca']['oneOf']},set(U.ROUTES))
  self.assertEqual({x['if']['properties']['pedido']['properties']['motor']['const'] for x in schema['allOf']},set(U.ROUTES))
  self.assertFalse({'reel-skills-isometric-2-5d','reel-skills-pixel-16bit'}.intersection(U.ROUTES))
 def test_decode_stage_edit_dispatch(self):
  for op in ('validar','check','render'):
   with tempfile.TemporaryDirectory() as t:
    root=Path(t);out=root/'gateway-out';out.mkdir()
    x=G.decode(G.canonical(envelope(op)));r=G.stage(x,ROOT,out)
    d=U.dispatch(r);self.assertEqual((r['frames'],r['fps'],d['NZ_MOTOR'],r['audio']),(576,60,C.MOTOR,'mudo'))
    self.assertEqual(d['NZ_NATIVE'],'0' if op=='validar' else '1')
    self.assertEqual(r['render_interval'],{'start_frame':0,'frames':576,'shot_id':None} if op=='render' else None)
    self.assertFalse(r['publicacao']);self.assertFalse(r['render_executado'])
    r.update(git_commit='1'*40,request_sha256=G.digest(G.canonical(x)),history_entries=0,invalid_history_entries=0)
    E.write_edit_kit(out,x,r);self.assertEqual(json.loads((out/'edicao/montagem.json').read_text())['quadros'],576)
    if op!='validar':C.verify_stage(root/C.STAGE,r,ROOT)
    with self.assertRaises((ValueError,KeyError)):U.require_render(r)
 def test_history_and_closed(self):
  x=G.decode(G.canonical(envelope('validar')))
  y=envelope('validar','suave-freia');y['pedido'].update(id='unit-collage-new',peca='unit-collage-new');G.history_gate(G.decode(G.canonical(y)),[x])
  y=copy.deepcopy(x);y['pedido'].update(id='unit-collage-same',peca='unit-collage-same')
  with self.assertRaises(ValueError):G.history_gate(G.decode(G.canonical(y)),[x])
 def test_temporary_actual_cli(self):
  local=cli.Integration();local.setUp()
  try:
   local.route_motor=C.MOTOR;local.stage_name=C.STAGE
   x=envelope('render');out,stage,r=local.entry(x);self.assertEqual(r['estado'],C.READY)
   self.assertEqual(r['frames'],576);self.assertFalse(r['render_executado'])
   self.assertEqual(json.loads((out/'edicao/montagem.json').read_text())['quadros'],576)
   q=json.loads(subprocess.check_output(['node',str(local.root/C.REL/'check.cjs'),str(stage/'story.js'),str(stage/'brief.json')],cwd=local.root))
   self.assertEqual((q['samples'],q['reverse_seeks'],q['state_unique']),(576,576,576))
   # Original stage is valid, but cannot pass render without actual browser.
   C.verify_stage(stage,r,local.root)
   with self.assertRaises(ValueError):U.require_render(r)
   y=envelope('check','suave-freia');y['pedido'].update(id='collage-separate',peca='collage-separate');_,_,rr=local.entry(y);self.assertEqual(rr['estado'],C.READY)
   y=envelope('render');y['pedido'].update(id='collage-repeat',peca='collage-repeat');local.entry(y,False)
  finally:local.tearDown()
if __name__=='__main__':unittest.main()
