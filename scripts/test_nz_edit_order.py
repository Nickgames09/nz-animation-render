"""Regression: committed JSON order vs canonical envelope must not alter edit kit."""
import json,tempfile,unittest,shutil,os
from pathlib import Path
from unittest.mock import patch
import nz_ui_launch_fixture as UI,nz_cyber_hud_fixture as CY
import nz_ui_launch_office_qa as UQ,nz_cyber_hud_office_qa as CQ
import nz_geo_gateway as G
from nz_geo_edicao import write_edit_kit
from test_ui_launch import envelope as ui
from test_hud import envelope as cy
ROOT=Path(__file__).resolve().parents[1]
class EditOrder(unittest.TestCase):
 def test_actual_binding_noncanonical_input_order(self):
  for maker,fixture,gate,slug in [(ui,UI,UQ,'ui-launch'),(cy,CY,CQ,'cyber-hud')]:
   with self.subTest(slug=slug),tempfile.TemporaryDirectory() as td:
    root=Path(td);out=root/'gateway-out';out.mkdir();inbox=root/'geo/gateway/inbox';inbox.mkdir(parents=True)
    pin=root/'engines/reel'/f'{slug}-gateway'/'pinned';pin.parent.mkdir(parents=True);shutil.copytree(ROOT/'engines/reel'/f'{slug}-gateway'/'pinned',pin)
    # Original ordering deliberately differs from canonical stage key order.
    x=maker();x['operacao']='render';piece=x['peca'];x['peca']={k:piece[k] for k in sorted(piece,reverse=True)}
    raw=(json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode();f=inbox/(x['pedido']['id']+'.json');f.write_bytes(raw)
    resolved=G.resolve_request(raw,[]);r=fixture.stage(resolved,pin,out)
    r.update(git_commit='1'*40,request_sha256=fixture.digest(raw),history_entries=0,invalid_history_entries=0)
    write_edit_kit(out,resolved,r)
    staged=gate.read(root/fixture.STAGE/'envelope.json')
    self.assertNotEqual(list(staged['peca']),list(resolved['peca']))
    self.assertEqual(fixture.canonical(staged),fixture.canonical(resolved))
    with patch.dict(os.environ,{'GITHUB_SHA':'1'*40}),patch.object(gate.subprocess,'check_output',return_value='1'*40+'\n'):
     self.assertEqual(gate.bound(r,root,'state')[0],root/fixture.STAGE)
     tampered=dict(r,edicao=dict(r['edicao'],**{'peca.json':'0'*64}))
     with self.assertRaises(ValueError):gate.bound(tampered,root,'state')
