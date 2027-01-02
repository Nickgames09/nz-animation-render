import copy,json,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
import nz_geo_gateway as G
import nz_geo_unified as U
import nz_geo_edicao as E
import nz_audio_viz_fixture as A
import nz_bar_race_qa as Q
from test_audio_viz_technical import req
ROOT=Path(__file__).resolve().parents[1]
class AudioVizOffice(unittest.TestCase):
 def test_closed_registry(self):
  self.assertEqual(len(U.ROUTES),34)
  self.assertEqual(set(U.ROUTES),set(G.REEL_DATA))
  schema=json.loads((ROOT/'geo/gateway/envelope.schema.json').read_text())
  self.assertEqual(set(schema['properties']['pedido']['properties']['motor']['enum']),set(U.ROUTES))
  self.assertEqual({x['properties']['motor']['const'] for x in schema['properties']['peca']['oneOf']},set(U.ROUTES))
  self.assertEqual({x['if']['properties']['pedido']['properties']['motor']['const'] for x in schema['allOf']},set(U.ROUTES))
  self.assertFalse({'reel-skills-isometric-2-5d','reel-skills-pixel-16bit'}.intersection(U.ROUTES))
 def test_real_decode_stage_edit(self):
  for op in ('validar','check','render'):
   with tempfile.TemporaryDirectory() as td:
    root=Path(td);out=root/'gateway-out';out.mkdir()
    x=G.decode(G.canonical(req(op=op)));r=G.stage(x,ROOT,out)
    d=U.dispatch(r);self.assertEqual((r['frames'],r['fps'],d['NZ_MOTOR'],r['audio']),(360,60,A.MOTOR,'mudo'))
    self.assertEqual(d['NZ_NATIVE'],'0' if op=='validar' else '1')
    self.assertFalse(r['publicacao']);self.assertFalse(r['render_executado'])
    r.update(git_commit='1'*40,request_sha256=G.digest(G.canonical(x)),history_entries=0,invalid_history_entries=0)
    E.write_edit_kit(out,x,r)
    self.assertEqual(json.loads((out/'edicao/montagem.json').read_text())['quadros'],360)
    if op!='validar':self.assertEqual(A.verify_stage(root/A.STAGE,r,ROOT),x)
    with self.assertRaises((ValueError,KeyError)):U.require_render(r)
 def test_history_and_reject_media(self):
  x=G.decode(G.canonical(req(op='validar')))
  y=copy.deepcopy(x);y['pedido'].update(id='unit-av-new',peca='unit-av-new')
  y['peca']['preset']='faixa-deslocada';y['origem_sha256']=G.digest(G.canonical(y['peca']))
  G.history_gate(G.decode(G.canonical(y)),[x])
  y['peca']['audio']='any';y['origem_sha256']=G.digest(G.canonical(y['peca']))
  with self.assertRaises(ValueError):G.decode(G.canonical(y))
 def test_generic_qa_dispatch_is_dedicated(self):
  import sys
  with patch.object(sys,'argv',['qa','--motor',A.MOTOR,'--candidate','candidate.mp4','--out','out']),patch('nz_audio_viz_office_qa.main') as dedicated:
   Q.main();dedicated.assert_called_once_with(Path('candidate.mp4'),Path('out'))
if __name__=='__main__':unittest.main()

