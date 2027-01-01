"""Tests of the typed Logo gateway; no network, browser or FFmpeg."""
import hashlib,json,tempfile,unittest
from pathlib import Path
import nz_geo_gateway as gw
import nz_geo_unified as uni
ROOT=Path(__file__).resolve().parents[1]
MOTOR='reel-skills-logo-reveal'
def envelope(op='validar',id='unit-logo-office',slug='unit-logo',forma='compacta',paleta='ambar',numero=32):
    p={'motor':MOTOR,'tipo':'prova','fps':60,'tema':'emblema-ficticio','forma':forma,'paleta':paleta,'numero':numero}
    return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':id,'motor':MOTOR,'peca':slug,'modo':'prova'},'peca':p,'origem_sha256':gw.digest(gw.canonical(p))}
class LogoOffice(unittest.TestCase):
    def test_registry_and_schema(self):
        self.assertIn(MOTOR,gw.REEL_DATA)
        self.assertIn(MOTOR,uni.ROUTES)
        s=json.loads((ROOT/'geo/gateway/envelope.schema.json').read_text())
        self.assertIn(MOTOR,s['properties']['pedido']['properties']['motor']['enum'])
        self.assertEqual(uni.frames_for(MOTOR),540)
    def test_closed_schema_and_progression(self):
        x=envelope()
        try:a=gw.decode(gw.canonical(x))
        except ValueError:self.fail("Logo rejected by gateway")
        w={'schema':3,'destino':'github-public-review','id':'unit-logo-render','base':a['pedido']['id'],'operacao':'render'}
        y=gw.resolve_request(gw.canonical(w),[a]);gw.history_gate(y,[a])
        self.assertEqual(y['peca'],a['peca'])
        for forbidden in ('script','url','audio','arquivo'):
            bad=envelope();bad['peca'][forbidden]='invalid';bad['origem_sha256']=gw.digest(gw.canonical(bad['peca']))
            with self.assertRaises(ValueError):gw.decode(gw.canonical(bad))
        b=envelope(id='unit-logo-new',slug='unit-logo-new',numero=33)
        with self.assertRaises(ValueError):gw.history_gate(gw.decode(gw.canonical(b)),[a])
    def test_validate_stage_and_checked_gate(self):
        for op in ('validar','check','render'):
            with tempfile.TemporaryDirectory() as t:
                root=Path(t);out=root/'gateway-out';out.mkdir()
                r=gw.stage(gw.decode(gw.canonical(envelope(op))),ROOT,out)
                d=uni.dispatch(r)
                self.assertEqual(r['frames'],540);self.assertEqual(d['NZ_STAGE'],'logo-reveal-stage')
                self.assertFalse(r['publicacao']);self.assertFalse(r['render_executado'])
                if op=='validar':
                    self.assertEqual(r['estado'],'validated');self.assertFalse((root/'logo-reveal-stage').exists());continue
                self.assertEqual(r['estado'],'logo_ready')
                from nz_logo_reveal_fixture import check_local
                st=root/'logo-reveal-stage'
                local=check_local(st,r,ROOT/'engines/reel/logo-reveal-gateway/pinned')
                self.assertEqual(local['check_nativo_estados']['state_unique'],540)
                with self.assertRaises(ValueError):uni.browser_checked(local)
                checks=local['check_nativo_estados']
                b={'samples':10,'seek_pass':10,'physical_samples':34,'physics_min':7.8,
                   'source_sha256':r['sha256_fonte_adaptada'],'brief_sha256':r['sha256_brief_canonica'],
                   'renderer_sha256':r['sha256_renderer_adaptado'],'origin_sha256':r['sha256_peca_canonica'],
                   'raw_evidence_sha256':'a'*64}
                verified=dict(local,estado='state_checked',kit_checkout=True,check_nativo_browser=b)
                checked=uni.browser_checked(verified)
                if op=='render':uni.require_render(checked)
                else:
                    with self.assertRaises(ValueError):uni.require_render(checked)
                for key,value in [('samples',9),('seek_pass',True),('physics_min',4.9),('physical_samples',33),('renderer_sha256','bad'),('origin_sha256','b'*64),('raw_evidence_sha256','bad')]:
                    with self.subTest(key=key),self.assertRaises(ValueError):uni.browser_checked(dict(verified,check_nativo_browser=dict(b,**{key:value})))
    def test_browser_report_rejects_false_or_missing_evidence(self):
        try:from nz_logo_office_qa import browser_evidence
        except ImportError:self.fail('Browser evidence verifier not installed')
        with tempfile.TemporaryDirectory() as t:
            out=Path(t)/'gateway-out';out.mkdir()
            r=gw.stage(gw.decode(gw.canonical(envelope('check'))),ROOT,out)
            q=[{'f':f,'same':True,'stateEqual':True,'luma':{'mean':25,'min':0,'max':90,'bright':.2}} for f in [0,66,114,147,204,270,315,390,480,539]]
            lag=[{'t':(i+2)*.25,'m':8.} for i in range(34)]
            p={'min':8.,'lag':lag,'windows':[[v for v in lag if a<=v['t']<=b] for a,b in [(0,.85),(6.883,7.483),(8.383,9.)]]}
            c={'mode':'check-only','samples':10,'seek_exact':True,'physics_min':8.,'physical_samples':34,'render_executado':False,'source_sha256':r['sha256_fonte_adaptada'],'brief_sha256':r['sha256_brief_canonica'],'renderer_sha256':r['sha256_renderer_adaptado']}
            ev=browser_evidence(r,q,p,c);self.assertEqual(ev['seek_pass'],10);self.assertEqual(ev['origin_sha256'],r['sha256_peca_canonica'])
            for bad in (dict(c,seek_exact=False),dict(c,renderer_sha256='bad'),dict(c,render_executado=True),dict(c,samples=True)):
                with self.assertRaises(ValueError):browser_evidence(r,q,p,bad)
            with self.assertRaises(ValueError):browser_evidence(r,q[:-1],p,c)
            with self.assertRaises(ValueError):browser_evidence(r,q,dict(p,windows=[[],[],[]]),c)
    def test_workflow_dispatches_only_native_logo_renderer(self):
        w=(ROOT/'.github/workflows/nz-geo-gateway.yml').read_text()
        self.assertEqual(w.count("env.NZ_MOTOR != 'reel-skills-logo-reveal'"),2)
        self.assertIn("node logo-reveal-stage/render.mjs --check-only",w)
        self.assertIn("bash scripts/nz_logo_office_render.sh",w)
        self.assertIn("env.NZ_MOTOR == 'reel-skills-logo-reveal' && env.NZ_OPERATION == 'render'",w)
    def test_receipt_recovery_logo(self):
        from nz_geo_edicao import write_edit_kit
        from nz_geo_oficina import local_receipt,verify_bundle
        x=gw.decode(gw.canonical(envelope('render')));raw=gw.canonical(x)
        with tempfile.TemporaryDirectory() as t:
            root=Path(t);out=root/'gateway-out';out.mkdir()
            r=gw.stage(x,ROOT,out);r.update(git_commit='1'*40,request_sha256=gw.digest(raw))
            write_edit_kit(out,x,r)
            video=out/'review.mp4';video.write_bytes(b'byte fixture; not real video')
            r.update(estado='rendered',qa_tecnico='PASS',review_mp4_sha256=gw.digest(video.read_bytes()),publicacao=False)
            (out/'receipt.json').write_bytes(gw.canonical(r))
            rec=local_receipt(x,raw,r['git_commit'])
            self.assertEqual(verify_bundle(rec,out)['videos'],['review.mp4'])
            video.write_bytes(b'tampered')
            with self.assertRaises(ValueError):verify_bundle(rec,out)
if __name__=='__main__':unittest.main()
