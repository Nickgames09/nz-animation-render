import json,unittest,copy,tempfile
from pathlib import Path
import nz_geo_unified as U
import nz_shape_morph_fixture as M
ROOT=Path(__file__).resolve().parents[1]
def envelope(trilha='vitrais',paleta='oceano',op='check'):
 p={'motor':M.MOTOR,'tipo':'prova','fps':60,'parametros':{'trilha':trilha,'paleta':paleta}}
 return dict(schema=2,destino='github-public-review',operacao=op,pedido=dict(schema=1,id='unit-morph',motor=M.MOTOR,peca='unit-morph',modo='prova'),peca=p,origem_sha256=M.digest(M.canonical(p)))
class ShapeMorphOffice(unittest.TestCase):
 def test_gateway_dispatch_and_receipt_binding(self):
  x=envelope();U.admit(x);r,f=M.build(x,*M.originals(ROOT));env=U.dispatch(r)
  self.assertEqual(env['NZ_FIXTURE'],'nz_shape_morph_fixture.py');self.assertEqual(env['NZ_STAGE'],'shape-morph-stage')
  self.assertEqual(r['frames'],576);self.assertFalse(r['publicacao'])
  for n in f:
   tampered=dict(f);tampered[n]+=b' '
   with self.assertRaises(ValueError):M.check_bundle(r,tampered,*M.originals(ROOT))
  with self.assertRaises(ValueError):U.browser_checked(r)
 def test_closed_schema_enum_and_oneof(self):
  s=json.loads((ROOT/'geo/gateway/envelope.schema.json').read_text())
  self.assertIn(M.MOTOR,s['properties']['pedido']['properties']['motor']['enum'])
  self.assertEqual(sum(c['properties']['motor']['const']==M.MOTOR for c in s['properties']['peca']['oneOf']),1)
  self.assertEqual(len(s['allOf']),len(s['properties']['peca']['oneOf']))
 def test_originality(self):
  import nz_geo_gateway as G
  old=G.decode(M.canonical(envelope()));new=G.decode(M.canonical(envelope(paleta='ambar')));new['pedido'].update(id='other-morph',peca='other-morph')
  with self.assertRaises(ValueError):G.history_gate(new,[old])
  different=G.decode(M.canonical(envelope(trilha='orbita')));different['pedido'].update(id='different-morph',peca='different-morph')
  self.assertEqual(G.history_gate(different,[old]),different['origem_sha256'])
 def test_actual_gateway_stage_and_reject_forged_browser(self):
  import nz_geo_gateway as G
  x=G.decode(M.canonical(envelope(op='render')))
  with tempfile.TemporaryDirectory() as td:
   out=Path(td)/'gateway-out';out.mkdir()
   r=G.stage(x,ROOT,out)
   self.assertEqual(r['estado'],'shape_morph_ready');self.assertTrue((out.parent/'shape-morph-stage/story.js').is_file())
   # Synthetic receipt tests gate logic only; actual browser evidence comes from CI.
   r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,index_sha256='a'*64)
   binds={k:r[f] for k,f in [('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado'),('context_sha256','context_sha256'),('index_sha256','index_sha256')]}
   cases=[dict(trilha=t,paleta=p,frames=576,moving=575,reverse=576,intersections=0,vertices=160,maxAreaError=1e-14,minGap=.03,maxStep=2,minx=58,maxx=650,miny=200,maxy=900) for t in M.TRAILS for p in M.PALETTES]
   r['check_nativo_estados']=dict(samples=576,boundary_cases=6,cases=cases,**binds)
   r['check_nativo_browser']=dict(samples=576,unique=576,seek_pass=10,native_1to1_rgba_seek_exact=10,scaled_roi_rgba_seek_exact=10,geometry_changed=575,canvas_readback_context=True,canvas_contexts=3,source_frame_list_sha256='b'*64,**binds)
   good=U.browser_checked(r);U.require_render(good)
   for k,v in [('geometry_changed',549),('seek_pass',9),('source_sha256','c'*64),('canvas_contexts',2)]:
    bad=copy.deepcopy(r);bad['check_nativo_browser'][k]=v
    with self.assertRaises(ValueError):U.browser_checked(bad)
   for k,v in [('intersections',1),('maxStep',12),('minx',37)]:
    bad=copy.deepcopy(r);bad['check_nativo_estados']['cases'][0][k]=v
    with self.assertRaises(ValueError):U.browser_checked(bad)
 def test_source_identical_to_proven(self):
  x=envelope();_,f=M.build(x,*M.originals(ROOT))
  self.assertEqual(M.digest(f['story.js']),'75b399892bf50386d586e297b322ae25bc607af169984343e0b05ed540ba8606')
if __name__=='__main__':unittest.main()
