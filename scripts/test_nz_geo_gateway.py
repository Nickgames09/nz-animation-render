import copy,json,unittest
from nz_geo_gateway import decode, normalize_proposal, canonical, history_gate, changed_request, receipt, parse_history

def proposal():
 return {"titulo":"Lua ilustrada","tema":"Fases lunares","motor":"reel-recorte-papel","tipo":"episodio-autonomia","fps":30,"duracao_segundos":60,"total_frames":1800,"narracao_arquivo":"PRIVATE.wav","roteiro_arquivo":"PRIVATE.txt","observacao_schema":"rascunho","planos":[dict(id=i+1,frames=300,acao="Ação "+str(i),fundo="Céu",camera="Zoom",texto="Lua cheia",destaque="Lua",elementos=["disco"]) for i in range(6)]}

def envelope():
 return normalize_proposal(json.dumps(proposal()).encode(),"geo-primeiro","lua-01")

class GatewayTest(unittest.TestCase):
 def test_normalizes_without_private_metadata_or_type_coercion(self):
  x=envelope(); self.assertEqual(x["peca"]["tipo"],"episodio-autonomia")
  self.assertEqual(x["pedido"]["modo"],"episodio-autonomia")
  self.assertNotIn("PRIVATE",canonical(x).decode())
  self.assertEqual(decode(canonical(x)),x)
  self.assertEqual(receipt(x)["estado"],"blocked_adapter")
  self.assertFalse(receipt(x)["publicacao"])
 def test_bounded_and_strict(self):
  for patch in [{"total_frames":1801},{"fps":60},{"narracao_arquivo":"PRIVATE.wav"},{"codigo":"print(1)"},{"tipo":"episodio"}]:
   y=envelope();y["peca"].update(patch)
   with self.subTest(patch=patch),self.assertRaises(ValueError):decode(canonical(y))
  for patch in [{"motor":"unknown"},{"id":"../root"},{"schema":True},{"modo":"publicar"}]:
   y=envelope();y["pedido"].update(patch)
   with self.subTest(patch=patch),self.assertRaises(ValueError):decode(canonical(y))
 def test_no_payload_code_links_or_duplicate_json(self):
  for bad in ["https://private.example/x","<script>evil</script>","foo@example.com","ghp_12345678901234567890"]:
   x=envelope();x["peca"]["planos"][0]["acao"]=bad
   with self.assertRaises(ValueError):decode(canonical(x))
  with self.assertRaises(ValueError):decode(b'{"schema":2,"schema":2}')
 def test_no_duplicate_ids_or_wrong_intervals(self):
  for key,val in [("id",2),("frames",False)]:
   x=envelope();x["peca"]["planos"][0][key]=val
   with self.assertRaises(ValueError):decode(canonical(x))
  x=envelope();x["operacao"]="render";x["piloto"]="invalid"
  with self.assertRaises(ValueError):decode(canonical(x))
 def test_history_and_single_append(self):
  x=envelope();y=copy.deepcopy(x); y["pedido"]["id"]="geo-segundo"
  with self.assertRaises(ValueError):history_gate(y,[x])
  y["pedido"]["peca"]="lua-02"
  with self.assertRaises(ValueError):history_gate(y,[x])
  self.assertEqual(changed_request("A\tgeo/gateway/inbox/geo-primeiro.json\n"),"geo/gateway/inbox/geo-primeiro.json")
  for changes in ["M\tgeo/gateway/inbox/geo-primeiro.json", "A\tgeo/gateway/inbox/geo-primeiro.json\nM\tscripts/nz_geo_gateway.py", "A\tgeo/gateway/inbox/../a.json"]:
   with self.assertRaises(ValueError):changed_request(changes)
 def test_bad_history_record_does_not_poison_future_valid_requests(self):
  x=envelope()
  good,rejected=parse_history([("invalid-entry",b"not-json"),("wrong-id",canonical(x)),("geo-primeiro",canonical(x))])
  self.assertEqual(rejected,2)
  self.assertEqual(good,[x])
  y=copy.deepcopy(x);y["pedido"]["id"]="geo-next"
  with self.assertRaises(ValueError):history_gate(y,good)
 def test_closed_proposals_never_report_render(self):
  x=envelope()
  for operation in ("check","render"):
   x["operacao"]=operation
   self.assertEqual(receipt(decode(canonical(x)))["estado"],"blocked_adapter")
if __name__=="__main__":unittest.main()
