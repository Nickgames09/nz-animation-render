
import copy,json,tempfile,unittest
from pathlib import Path
import nz_geo_gateway as G
import nz_geo_unified as U
import nz_pixel16_fixture as P
import nz_isometric_fixture as I
from test_iso import envelope as isometric
from test_nz_pixel16_gateway import env as pixel
from test_nz_sticker_fixture import env as sticker
ROOT=Path(__file__).resolve().parents[1]
BLOCKED={I.MOTOR,P.MOTOR}
def examples():
 for fn in (isometric,pixel):
  for op in ("validar","check","render"):
   x=fn();x["operacao"]=op;yield x
class BlockedRoutes(unittest.TestCase):
 def test_registry_and_schema(self):
  self.assertEqual(len(U.ROUTES),41)
  self.assertEqual(set(U.ROUTES),set(G.REEL_DATA))
  self.assertFalse(BLOCKED.intersection(U.ROUTES))
  self.assertEqual(len(G.NATIVE|G.PROPOSALS),6)
  schema=json.loads((ROOT/"geo/gateway/envelope.schema.json").read_text())
  self.assertEqual(set(schema["properties"]["pedido"]["properties"]["motor"]["enum"]),set(U.ROUTES))
  self.assertEqual({c["properties"]["motor"]["const"] for c in schema["properties"]["peca"]["oneOf"]},set(U.ROUTES))
  self.assertEqual({c["if"]["properties"]["pedido"]["properties"]["motor"]["const"] for c in schema["allOf"]},set(U.ROUTES))
 def test_new_requests_and_direct_stage_reject(self):
  for x in examples():
   with self.subTest(motor=x["pedido"]["motor"],op=x["operacao"]),tempfile.TemporaryDirectory() as t:
    raw=G.canonical(x);out=Path(t)/"gateway-out";out.mkdir()
    with self.assertRaises(ValueError):G.decode(raw)
    with self.assertRaises(ValueError):U.admit(x)
    with self.assertRaises(ValueError):G.stage(x,ROOT,out)
    self.assertEqual(list(Path(t).iterdir()),[out]);self.assertEqual(list(out.iterdir()),[])
 def test_archived_history_stays_reserved_but_never_dispatches(self):
  for mod,fn in ((I,isometric),(P,pixel)):
   with self.subTest(motor=mod.MOTOR),tempfile.TemporaryDirectory() as t:
    x=fn();x["operacao"]="validar"
    id=x["pedido"]["id"];raw=G.canonical(x)
    next_id=id+"-check"
    follow={"schema":3,"destino":"github-public-review","id":next_id,"base":id,"operacao":"check"}
    old,invalid=G.parse_history([(id,raw),(next_id,G.canonical(follow))])
    self.assertEqual((len(old),invalid),(2,0))
    for op in ("check","render"):
     with self.assertRaises(ValueError):G.resolve_request(G.canonical(follow|{"operacao":op}),old)
    y=sticker();y["pedido"]["id"]=id
    with self.assertRaises(ValueError):G.history_gate(G.decode(G.canonical(y)),old)
    y=sticker();y["pedido"]["peca"]=x["pedido"]["peca"]
    with self.assertRaises(ValueError):G.history_gate(G.decode(G.canonical(y)),old)
    out=Path(t)/"gateway-out";out.mkdir();native=copy.deepcopy(x);native["operacao"]="render"
    r=(I.stage(native,ROOT/"engines/reel/isometric-gateway/pinned",out) if mod is I else P.stage(native,ROOT,out))
    for gate in (U.dispatch,U.browser_checked,U.require_render):
     with self.assertRaises(ValueError):gate(r)
 def test_workflow_no_dispatch_for_archived(self):
  w=(ROOT/".github/workflows/nz-geo-gateway.yml").read_text()
  self.assertNotIn('reel-skills-pixel-16bit',w)
  self.assertNotIn('scripts/nz_isometric_office_check.sh|',w)
  self.assertNotIn('scripts/nz_isometric_office_render.sh|',w)
  self.assertIn('test_nz_rejected_office_routes',w)
if __name__=="__main__":unittest.main()

