import copy,tempfile,unittest
from pathlib import Path
import nz_geo_gateway as g
import nz_geo_unified as u
from test_nz_stat_candidate import req
from test_quote import envelope
from test_ascii import env
ROOT=Path(__file__).resolve().parents[1]
class Batch(unittest.TestCase):
 def test_routes(self):
  for sample,slug,n,check,render in [
   (req(),'stat-reveal',576,'nz_stat_office_check.sh','nz_stat_office_render.sh'),
   (envelope('render'),'kinetic-quote',576,'nz_kinetic_quote_office_check.sh','nz_kinetic_quote_office_render.sh'),
   (env(),'ascii-art',540,'nz_ascii_office_check.sh','nz_ascii_office_render.sh')]:
   for op in ('validar','check','render'):
    with self.subTest(slug=slug,op=op),tempfile.TemporaryDirectory() as td:
     x=copy.deepcopy(sample);x['operacao']=op
     x=g.decode(g.canonical(x));r=g.stage(x,ROOT,Path(td)/'gateway-out')
     d=u.dispatch(r);self.assertEqual(r['frames'],n)
     self.assertEqual(d['NZ_CHECK_SCRIPT'],'scripts/'+check)
     self.assertEqual(d['NZ_RENDER_SCRIPT'],'scripts/'+render)
     self.assertEqual(d,u.dispatch(dict(r,check_script='evil',render_script='bad')))
     self.assertFalse(r['publicacao'])
     with self.assertRaises(ValueError):u.require_render(r)
 def test_manual_browser_binding(self):
  import nz_stat_reveal_fixture as stat
  import nz_kinetic_quote_fixture as quote
  import nz_ascii_fixture as ascii_route
  from test_office_kinetic_quote import fake_browser
  import nz_kinetic_quote_office_qa as qq
  for x,mod,slug in [(req(op='render'),stat,'stat-reveal'),(envelope('render'),quote,'kinetic-quote'),(dict(env(),operacao='render'),ascii_route,'ascii-art')]:
   with self.subTest(slug=slug),tempfile.TemporaryDirectory() as td:
    p=Path(td);pin=ROOT/'engines/reel'/(slug+'-gateway')/'pinned'
    r=g.stage(g.decode(g.canonical(x)),ROOT,p/'gateway-out')
    local=mod.check_local(p/mod.STAGE,r,pin)
    if mod is stat:
     c=local
    else:c=local['check_nativo_estados']
    b={k:r[f] for k,f in [('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('renderer_sha256','sha256_renderer_adaptado'),('origin_sha256','sha256_peca_canonica')]}
    b['raw_evidence_sha256']='8'*64
    if mod is stat:
     b.update(samples=8,seek_pass=8,physical_samples=576,physics_min=c['min_axis'],max_step=c['max_step'],pair_checks=c['pair_checks'],state_sha256=c['state_sha256'])
    elif mod is quote:
     brief=qq.read(p/mod.STAGE/'brief.json');b=qq.browser_evidence(r,fake_browser(r,brief),brief)
    else:b.update(samples=10,seek_pass=10,roi_samples=35,physical_min=2.,glyph_min=2.)
    good=dict(r,estado='state_checked',kit_lock='PASS',kit_checkout=True,check_nativo_estados=c,check_nativo_browser=b)
    good=u.browser_checked(good);u.require_render(good)
    for key in ('source_sha256','brief_sha256','renderer_sha256','origin_sha256','raw_evidence_sha256'):
     with self.assertRaises(ValueError):u.require_render(dict(good,check_nativo_browser=b|{key:'wrong'}))
    with self.assertRaises(ValueError):u.require_render(dict(good,check_nativo_estados=c|{'pixel_qa':True}))
if __name__=='__main__':unittest.main()
