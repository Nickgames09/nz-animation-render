"""Source-only candidate registry and proof gate tests."""
import copy,json,tempfile,unittest
from pathlib import Path
import nz_geo_gateway as G,nz_geo_unified as U,nz_geo_edicao as E
import nz_liminal_fixture as L
ROOT=Path(__file__).resolve().parents[1]
class Liminal(unittest.TestCase):
 def test_closed_registry(self):
  self.assertEqual(len(U.ROUTES),37);self.assertEqual(set(G.REEL_DATA),set(U.ROUTES))
  self.assertEqual(set(G.NATIVE|G.PROPOSALS),{'toon-pov','toonshorts-roundfolk','corpo-por-dentro','reel-recorte-papel','low-poly-ps1','roblox-nativo'})
  self.assertFalse({'reel-skills-isometric-2-5d','reel-skills-pixel-16bit','reel-skills-case-file-moody'}&set(U.ROUTES))
  s=json.loads((ROOT/'geo/gateway/envelope.schema.json').read_bytes())
  self.assertEqual(set(s['properties']['pedido']['properties']['motor']['enum']),set(U.ROUTES))
 def test_envelope_source_and_deny_native_local(self):
  for op in ('validar','check','render'):
   with tempfile.TemporaryDirectory() as td:
    out=Path(td)/'gateway-out';out.mkdir();x=L.approved_envelope();x['operacao']=op
    r=G.stage(G.decode(G.canonical(x)),ROOT,out)
    self.assertEqual(r['frames'],540);self.assertEqual(r['source_proof_commit'],L.PROOF)
    self.assertFalse(r['publicacao']);self.assertFalse(r['can_export']);self.assertFalse(r['render_executado'])
    self.assertEqual(r['sha256_fonte_adaptada'],L.STORY_SHA)
    if op=='validar':self.assertEqual(U.dispatch(r)['NZ_NATIVE'],'0')
    else:
     with self.assertRaises(ValueError):U.dispatch(r)
     L.verify_stage(r,Path(td)/L.STAGE,ROOT)
    with self.assertRaises(ValueError):U.require_render(r)
    r.update(git_commit='a'*40,request_sha256=G.digest(G.canonical(x)));E.write_edit_kit(out,x,r)
    self.assertEqual(json.loads((out/'edicao/montagem.json').read_text())['quadros'],540)
 def test_no_other_profile_or_free_text(self):
  for k,v in [('perfil','other'),('titulo','text'),('fps',30),('tema',{}),('duration',9)]:
   x=L.approved_envelope();x['peca'][k]=v;x['origem_sha256']=G.digest(G.canonical(x['peca']))
   with self.assertRaises(ValueError):G.decode(G.canonical(x))
 def test_history(self):
  x=L.approved_envelope();x['operacao']='validar';a=G.decode(G.canonical(x));b=copy.deepcopy(a);b['pedido'].update(id='new',peca='new')
  with self.assertRaises(ValueError):G.history_gate(G.decode(G.canonical(b)),[a])
  y={'schema':3,'destino':'github-public-review','id':'follow','base':a['pedido']['id'],'operacao':'render'}
  self.assertEqual(G.resolve_request(G.canonical(y),[a])['peca'],a['peca'])
 def test_dispatch_receipt_binding_not_only_env(self):
  import shutil
  from unittest.mock import patch
  with tempfile.TemporaryDirectory() as td:
   t=Path(td);dest=t/L.N.REL;dest.parent.mkdir(parents=True);shutil.copytree(ROOT/L.N.REL,dest)
   out=t/'gateway-out';out.mkdir();x=L.approved_envelope();r=G.stage(G.decode(G.canonical(x)),t,out)
   identity=dict(commit='a'*40,raw_sha256=G.digest(G.canonical(x)),run='test-not-run')
   r.update(git_commit=identity['commit'],request_sha256=identity['raw_sha256']);E.write_edit_kit(out,x,r)
   with patch.object(L,'ROOT',t),patch.object(L.N,'runner_identity',return_value=identity):
    self.assertEqual(U.dispatch(r)['NZ_CHECK_SCRIPT'],'scripts/nz_liminal_office_check.sh')
    for k,v in [('request_sha256','0'*64),('can_export',True),('source_proof_commit','0'*40),('stage_hashes',{})]:
     with self.assertRaises(ValueError):U.dispatch(dict(r,**{k:v}))
    (t/L.STAGE/'config.json').write_text('{}')
    with self.assertRaises(ValueError):U.dispatch(r)
 def test_old_receipt_never_live_authority(self):
  with tempfile.TemporaryDirectory() as td:
   out=Path(td)/'gateway-out';out.mkdir();r=G.stage(G.decode(G.canonical(L.approved_envelope())),ROOT,out)
   fake=dict(r,estado='checked',check_nativo=True,kit_lock='PASS',kit_checkout=True,check_nativo_estados={'samples':540},native_evidence_source='historical')
   with self.assertRaises(ValueError):U.require_render(fake)
if __name__=='__main__':unittest.main()
