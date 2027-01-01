import hashlib,json,pathlib,tempfile,unittest
import nz_logo_reveal_fixture as m
HERE=pathlib.Path(__file__).resolve().parent
PIN=HERE.parent/'engines/reel/logo-reveal-gateway/pinned'
def canonical(x):
 return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def fixture():
 p={'motor':m.MOTOR,'tipo':'prova','fps':60,'tema':'emblema-ficticio','forma':'compacta','paleta':'aurora','numero':21}
 return {'schema':2,'destino':'github-public-review','operacao':'check','pedido':{'schema':1,'id':'unit-logo-office','motor':m.MOTOR,'peca':'unit-logo-office','modo':'prova'},'peca':p,'origem_sha256':hashlib.sha256(canonical(p)).hexdigest()}
class OfficeCompatibility(unittest.TestCase):
 def test_gateway_canonical(self):
  x=fixture();self.assertEqual(m.canonical(x),canonical(x))
  self.assertEqual(m.decode(canonical(x)),x)
 def test_authored_gateway_fields_are_accepted_no_unbound_fields(self):
  with tempfile.TemporaryDirectory() as t:
   root=pathlib.Path(t);r=m.stage(fixture(),PIN,root/'gateway-out')
   annotated=dict(r,git_commit='1'*40,request_sha256='2'*64,history_entries=2,invalid_history_entries=0,edicao={'peca.json':'3'*64,'montagem.json':'4'*64,'parecer.json':'5'*64})
   self.assertEqual(m.verify_stage(root/m.STAGE,annotated,PIN)[0],r)
   for bad in (dict(annotated,git_commit='bad'),dict(annotated,qa_tecnico='PASS'),dict(annotated,unexpected=True),dict(annotated,edicao={'../private':'3'*64}),dict(annotated,history_entries=True)):
    with self.assertRaises(ValueError):m.verify_stage(root/m.STAGE,bad,PIN)
 def test_native_check_only_renderer_preserves_render_gate(self):
  with tempfile.TemporaryDirectory() as t:
   root=pathlib.Path(t);r=m.stage(fixture(),PIN,root/'gateway-out')
   source=(root/m.STAGE/'render.mjs').read_bytes()
   self.assertEqual(r['sha256_renderer_adaptado'],hashlib.sha256(source).hexdigest())
   self.assertIn(b"process.argv.includes('--check-only')",source)
   self.assertIn(b'if(!checkOnly)',source)
   self.assertIn(b"if(dup||new Set(hashes).size!==N)",source)
   self.assertIn(b"if(physics.min<5",source)
   self.assertIn(b"if(!row.same||!row.stateEqual)",source)
if __name__=='__main__':unittest.main()
