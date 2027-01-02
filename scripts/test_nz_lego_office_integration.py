"""Cumulative source-only office integration checks; no rendering."""
import copy,json,tempfile,unittest
from pathlib import Path
import nz_geo_gateway as G,nz_geo_unified as U,nz_geo_edicao as E
import nz_lego_brick_fixture as D
from test_nz_lego_brick_gateway import request
ROOT=Path(__file__).resolve().parents[1]

class BrickOffice(unittest.TestCase):
 def test_registry_and_blocked_routes(self):
  self.assertEqual(len(U.ROUTES),42)
  self.assertEqual(set(G.REEL_DATA),set(U.ROUTES))
  self.assertEqual(len(G.NATIVE|G.PROPOSALS),6)
  schema=json.loads((ROOT/'geo/gateway/envelope.schema.json').read_text())
  self.assertEqual(set(schema['properties']['pedido']['properties']['motor']['enum']),set(U.ROUTES))
  self.assertEqual({p['properties']['motor']['const'] for p in schema['properties']['peca']['oneOf']},set(U.ROUTES))
  self.assertFalse({'reel-skills-isometric-2-5d','reel-skills-pixel-16bit','reel-skills-case-file-moody','reel-skills-crt-scanline'}&set(U.ROUTES))
 def test_neutral_gateway_stage_and_edit_kit(self):
  for op in ('validar','check','render'):
   with self.subTest(op=op),tempfile.TemporaryDirectory() as td:
    out=Path(td)/'gateway-out';out.mkdir();x=G.decode(G.canonical(request(op=op)));r=G.stage(x,ROOT,out)
    self.assertEqual(U.dispatch(r)['NZ_MOTOR'],D.MOTOR)
    self.assertEqual(r['frames'],540);self.assertFalse(r['publicacao']);self.assertFalse(r['render_executado'])
    if op!='validar':
     stage=Path(td)/'lego-brick-stage';f={p.name:p.read_bytes() for p in stage.iterdir()}
     self.assertEqual(D.check_bundle(r,f,D.originals(ROOT)),x)
    r.update(git_commit='1'*40,request_sha256=G.digest(G.canonical(x)),history_entries=0,invalid_history_entries=0)
    E.write_edit_kit(out,x,r)
    self.assertEqual({p.name for p in (out/'edicao').iterdir()},{'peca.json','montagem.json','parecer.json'})
    self.assertEqual(json.loads((out/'edicao/montagem.json').read_text())['quadros'],540)
    with self.assertRaises((ValueError,KeyError)):U.require_render(r)
 def test_history_and_closed_parameters(self):
  a=G.decode(G.canonical(request(op='validar')));b=copy.deepcopy(a);b['pedido'].update(id='duplicate',peca='duplicate')
  with self.assertRaises(ValueError):G.history_gate(b,[a])
  c=request('ponte-larga',op='validar');c['pedido'].update(id='new-profile',peca='new-profile')
  G.history_gate(G.decode(G.canonical(c)),[a])
  for v in ('free text',True,{'injetar':'url'}):
   with self.assertRaises(ValueError):G.decode(G.canonical(request(v)))
if __name__=='__main__':unittest.main()
