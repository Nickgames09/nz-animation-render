"""Regressões da fila pública, montagem e download. Sem rede ou render."""
import base64,json,shutil,tempfile,unittest
from pathlib import Path
from unittest.mock import Mock
import nz_geo_gateway as g
import nz_geo_oficina as cli
from nz_geo_edicao import edit_grid, write_edit_kit
from nz_geo_unified import ROUTES,dispatch

ROOT=Path(__file__).resolve().parents[1]
INBOX=ROOT/g.INBOX
BASE='geo-lua-intake-01'
PRIOR=[BASE,'geo-lua-pilot-01','geo-lua-pilot-01-revisao60']
ALLOWED={'schema':3,'destino':'github-public-review','id':'nova-prova-2','base':BASE,'operacao':'piloto','plano_id':2}

def prior():
    return [(name,(INBOX/(name+'.json')).read_bytes()) for name in PRIOR]

def get_request(**extra):
    previous,bad=g.parse_history(prior())
    assert not bad
    x=g.resolve_request(g.canonical(ALLOWED|extra),previous)
    g.history_gate(x,previous)
    return x

class Oficina(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name)/'checkout'
        self.out=Path(self.tmp.name)/'materiais'
        self.inbox=self.root/g.INBOX
        self.inbox.mkdir(parents=True)
        self.out.mkdir()
        for name,raw in prior():
            (self.inbox/(name+'.json')).write_bytes(raw)

    def test_interval(self):
        x=cli.validate(g.canonical(ALLOWED),self.root)
        r=g.receipt(x)
        self.assertEqual(r['render_interval'],{'start_frame':194,'frames':121,'shot_id':2})
        grid,lines,srt=edit_grid(x['peca'],r)
        self.assertEqual(len(grid['planos']),1)
        self.assertEqual(grid['planos'][0]['origem_ate_exclusivo'],315)
        self.assertEqual(lines[0]['inicio'],0)
        self.assertIn('00:00:00,000 --> 00:00:04,033',srt)
        self.assertEqual(x['peca'],g.read(prior()[0][1])['peca'])

    def test_followup_without_replacing_story(self):
        for bad in ({'base':'desconhecido'},{'base':PRIOR[1]},{'id':PRIOR[1]},
                    {'plano_id':4},{'plano_id':1},{'plano_id':True},{'plano_id':13},
                    {'peca':{}},{'operacao':'render'},{'origem_sha256':'0'*64},
                    {'destino':'main'},{'audio':'private'},{'id':'<svg onload=0>'}):
            with self.subTest(change=bad),self.assertRaises(ValueError):
                get_request(**bad)

    def test_order_and_duplicates(self):
        prev,bad=g.parse_history([(ALLOWED['id'],g.canonical(ALLOWED)),('errado',prior()[0][1]),*prior()])
        self.assertEqual((len(prev),bad),(4,1))
        with self.assertRaises(ValueError):
            g.history_gate(get_request(id='novo-id'),prev)
        g.history_gate(get_request(id='outra-tomada',plano_id=3),prev)
        with self.assertRaises(ValueError):
            g.changed_request('A\tgeo/gateway/inbox/a.json\nM\tscripts/script.py')

    def test_private_inputs(self):
        for text in ('<svg onload="foo">','<script>','https://test.invalid','ghp_'+'z'*26):
            with self.assertRaises(ValueError):
                g.clean({'texto':text})
        with self.assertRaises(ValueError):
            g.read(b'{"id":1,"id":2}')

    def test_same_duration_60(self):
        x=g.decode(prior()[2][1])
        grid,_,srt=edit_grid(x['peca'],g.receipt(x))
        self.assertEqual((grid['fps'],grid['fps_origem'],grid['quadros']),(60,30,388))
        self.assertIn('00:00:06,467',srt)

    def test_all_registered_data_routes(self):
        from test_nz_map_route_gateway import env as map_envelope
        from test_nz_logo_office import envelope as logo_envelope
        from test_nz_math_manim_fixture import env as math_envelope
        from test_nz_stat_candidate import req as stat_envelope
        from test_quote import envelope as quote_envelope
        from test_ascii import env as ascii_envelope
        from test_nz_shape_morph_office import envelope as morph_envelope
        from test_dot import env as dot_envelope
        from test_hud import envelope as cyber_envelope
        from test_probability import req as prob_envelope
        from test_fish import request as fish_envelope
        from test_ui_launch import envelope as ui_envelope
        from test_glitch import env as glitch_envelope
        from test_aurora import req as aurora_envelope
        from test_glow import env as glow_envelope
        from test_nz_sticker_fixture import env as sticker_envelope
        from test_iso import envelope as iso_envelope
        from test_liquid import req as liquid_envelope
        from test_nz_pixel16_gateway import env as pixel_envelope
        from test_single_line import request as single_envelope
        from test_cartoon_runner import request as cartoon_envelope
        from test_blueprint import envelope as blueprint_envelope
        from test_boil_line import envelope as boil_envelope
        from test_stickman_technical import req as stickman_envelope
        from test_audio_viz_technical import req as audio_viz_envelope
        from test_chalkboard_route import envelope as chalkboard_envelope
        from test_variety_captions_technical import req as variety_envelope
        from test_low_poly_city_office import req as city_envelope
        from test_data3d_office import req as data3d_envelope
        from test_pixel_diorama_office import req as pixel_diorama_envelope
        from test_collage_annotated_route import envelope as collage_envelope
        from test_nz_lego_brick_gateway import request as lego_envelope
        from test_nz_billboard_gateway import request as billboard_envelope
        from test_miniature_room_office import req as miniature_room_envelope
        from nz_liminal_fixture import approved_envelope as liminal_envelope
        from test_cutaway_xray_office import req as cutaway_xray_envelope
        from test_nz_glossy_gateway import request as glossy_envelope
        from test_pixel_science_3d_office import req as pixel_science_3d_envelope
        from test_nz_hero_object_gateway import request as hero_envelope
        from test_nz_landing_replay_gateway import request as landing_replay_envelope
        done=set()
        # Preserve the six real historical fixtures; add a synthetic Map fixture in memory.
        # Never create an inbox request merely to make unit tests pass.
        fixtures=[path.read_bytes() for path in sorted(INBOX.glob('dot-unified-*.json'))]
        fixtures.append(g.canonical(map_envelope(op='validar', id='unit-map-office',slug='unit-map-office')))
        fixtures.append(g.canonical(logo_envelope()))
        fixtures.append(g.canonical(math_envelope()))
        fixtures.extend(g.canonical(f()) for f in (stat_envelope,quote_envelope,ascii_envelope,morph_envelope,dot_envelope,cyber_envelope,prob_envelope,fish_envelope,ui_envelope,glitch_envelope,aurora_envelope,sticker_envelope,iso_envelope,liquid_envelope,pixel_envelope,single_envelope,cartoon_envelope,glow_envelope,blueprint_envelope,boil_envelope,stickman_envelope,audio_viz_envelope,chalkboard_envelope,variety_envelope,city_envelope,data3d_envelope,pixel_diorama_envelope,collage_envelope,lego_envelope,billboard_envelope,miniature_room_envelope,liminal_envelope,cutaway_xray_envelope,glossy_envelope,pixel_science_3d_envelope,hero_envelope,landing_replay_envelope))
        rejected=set()
        blocked={'reel-skills-isometric-2-5d','reel-skills-pixel-16bit'}
        for raw in fixtures:
            raw_motor=json.loads(raw)['pedido']['motor']
            if raw_motor in blocked:
                with self.assertRaisesRegex(ValueError,'Motor bloqueado após QA técnico'):
                    g.decode(raw)
                rejected.add(raw_motor)
                continue
            x=g.decode(raw)
            motor=x['pedido']['motor']
            if motor not in ROUTES or motor in done: continue
            done.add(motor)
            y=x|{'operacao':'validar'}
            y=g.decode(g.canonical(y))
            w={'schema':3,'id':'teste-v3','base':y['pedido']['id'],'destino':x['destino'],'operacao':'render'}
            follow=g.resolve_request(g.canonical(w),[y])
            g.history_gate(follow,[y])
            with tempfile.TemporaryDirectory() as tmp:
                r=g.stage(follow,ROOT,Path(tmp)/'out')
                if motor=='reel-skills-liminal-horror':
                    import nz_liminal_fixture as liminal
                    # The verified V2 runner belongs only to its exact clean42 proof branch.
                    # Cumulative check-only must recognize/stage the route but never authorize native execution.
                    liminal.verify_stage(r,Path(tmp)/liminal.STAGE,ROOT)
                    self.assertTrue(r['isolated_only']);self.assertFalse(r['can_export']);self.assertFalse(r['render_executado'])
                    with self.assertRaises(ValueError):dispatch(r)
                    self.assertEqual(dispatch(g.stage(y,ROOT,Path(tmp)/'validate-out'))['NZ_NATIVE'],'0')
                else:
                    self.assertEqual(dispatch(r)['NZ_NATIVE'],'1')
                grid,_,_=edit_grid(x['peca'],r)
                self.assertEqual(grid['planos'][-1]['ate_exclusivo'],r['frames'])
        self.assertEqual(done,set(ROUTES))
        self.assertEqual(rejected,blocked)

    def test_map_receipt_hash_and_edit_kit(self):
        from test_nz_map_route_gateway import env as map_envelope
        x=g.decode(g.canonical(map_envelope(op='render',id='unit-map-receipt',slug='unit-map-receipt')))
        raw=g.canonical(x)
        with tempfile.TemporaryDirectory() as td:
            receipt=g.stage(x,ROOT,Path(td)/'gateway-out')
            receipt.update(git_commit='1'*40,request_sha256=g.digest(raw))
            write_edit_kit(self.out,x,receipt)
            video=self.out/'review.mp4'
            video.write_bytes(b'synthetic byte-only receipt test, not a media render')
            receipt.update(estado='rendered',qa_tecnico='PASS',review_mp4_sha256=g.digest(video.read_bytes()),publicacao=False)
            (self.out/'receipt.json').write_bytes(g.canonical(receipt))
            client=cli.local_receipt(x,raw,receipt['git_commit'])
            self.assertEqual(cli.verify_bundle(client,self.out)['videos'],['review.mp4'])
            video.write_bytes(b'changed bytes')
            with self.assertRaises(ValueError):
                cli.verify_bundle(client,self.out)
            video.write_bytes(b'synthetic byte-only receipt test, not a media render')
            receipt['qa_tecnico']='FAIL'
            (self.out/'receipt.json').write_bytes(g.canonical(receipt))
            with self.assertRaises(ValueError):
                cli.verify_bundle(client,self.out)

    def test_native_corpo(self):
        data={'schema':2,'destino':'github-public-review','operacao':'render',
              'pedido':{'schema':1,'id':'corpodemo1','motor':'corpo-por-dentro','peca':'exame-novo','modo':'prova'},
              'peca':{'schema':1,'motor':'corpo-por-dentro','tipo':'prova','perfil':'farpa','janela':[0,120]}}
        for name in ('engines/corpo/preparar.py','geo/queue/corpo.json'):
            (self.root/name).parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(ROOT/name,self.root/name)
        r=g.stage(g.decode(g.canonical(data)),self.root,self.out)
        self.assertEqual((r['estado'],r['frames'],r['fps']),('native_ready',120,60))
        self.assertEqual(g.read((self.root/r['fila']).read_bytes()),data['pedido'])
        self.assertFalse(r['publicacao'])

    def test_receipt_and_files(self):
        x=get_request()
        raw=g.canonical(ALLOWED)
        r=g.receipt(x)|dict(git_commit='1'*40,request_sha256=g.digest(raw))
        write_edit_kit(self.out,x,r)
        client={k:r[k] for k in ('id','motor','operacao','request_sha256','sha256_peca_canonica')}
        client.update(commit=r['git_commit'])
        video=self.out/'geo-paper-pilot.mp4'
        video.write_bytes(b'test-only-hash')
        r.update(estado='pilot_rendered',qa_tecnico='PASS',render_sha256=g.digest(video.read_bytes()))
        receipt=self.out/'receipt.json'
        receipt.write_bytes(g.canonical(r))
        self.assertEqual(cli.verify_bundle(client,self.out)['videos'],[video.name])
        for key in ('commit','sha256_peca_canonica','id'):
            with self.assertRaises(ValueError):cli.verify_bundle(client|{key:'outra'},self.out)
        for field in ({'publicacao':True},{'qa_tecnico':'PENDENTE'},{'qa_artistico':'PASS'}):
            receipt.write_bytes(g.canonical(r|field))
            with self.assertRaises(ValueError):cli.verify_bundle(client,self.out)
        receipt.write_bytes(g.canonical(r))
        for path in [video,self.out/'edicao/guia.srt']:
            original=path.read_bytes()
            path.write_bytes(original+b'x')
            with self.assertRaises(ValueError):cli.verify_bundle(client,self.out)
            path.write_bytes(original)

    def test_branch_and_race(self):
        api=Mock()
        first={'ref':'refs/'+cli.REF,'object':{'sha':'1'*40}}
        second={'ref':first['ref'],'object':{'sha':'2'*40}}
        api.api.side_effect=[first,{'tree':{'sha':'3'*40}},{'sha':'4'*40},{'sha':'5'*40},second]
        path=self.out/'recibo.json'
        with self.assertRaisesRegex(ValueError,'branch mudou'):
            cli.submit(api,g.canonical(ALLOWED),path,root=self.root,verify=lambda *args:None)
        self.assertEqual(g.read(path.read_bytes())['commit'],'5'*40)
        self.assertNotIn('PATCH',[x.args[0] for x in api.api.call_args_list])
        with self.assertRaises(ValueError):cli.track(api,g.read(path.read_bytes())|{'branch':'main'})

    def recovery(self, change=None, base=None, run=None, full=False, filename=None):
        sha='a'*40
        parent='b'*40
        path=g.INBOX+'/'+(filename or (BASE if full else ALLOWED['id']))+'.json'
        raw=prior()[0][1] if full else g.canonical(ALLOWED)
        responses={'commits/'+sha:{
            'sha':sha, 'parents':[{'sha':parent}],
            'files':[{'filename':path, 'status':'added'}]} | (change or {})}
        for f,ref,blob in [(path,sha,raw),(g.INBOX+'/'+BASE+'.json',parent,base or prior()[0][1])]:
            responses['contents/'+f+'?ref='+ref]={'path':f,'type':'file','encoding':'base64',
                'size':len(blob),'content':base64.encodebytes(blob).decode()}
        def get(method,endpoint):
            self.assertEqual(method,'GET')
            if endpoint.startswith('actions/runs?'):
                item={'head_sha':sha,'head_branch':cli.BRANCH,'event':'push',
                      'path':cli.WORKFLOW,'run_attempt':1}|(run or {})
                return {'total_count':1,'workflow_runs':[item]}
            return responses[endpoint]
        api=Mock()
        api.api.side_effect=get
        return cli.recover(api,sha,self.out/'local.json',root=self.root)

    def test_recover_original_with_exact_bytes(self):
        rec=self.recovery(full=True)
        self.assertEqual((rec['id'],rec['operacao']),(BASE,'validar'))
        self.assertEqual(rec['request_sha256'],g.digest(prior()[0][1]))
        self.assertEqual((self.out/'local.json').stat().st_mode & 0o777,0o600)

    def test_recover_continuation_read_only(self):
        rec=self.recovery()
        self.assertEqual(rec,g.read((self.out/'local.json').read_bytes()))
        self.assertEqual(rec['request_sha256'],g.digest(g.canonical(ALLOWED)))
        self.assertEqual(rec['sha256_peca_canonica'],g.digest(g.canonical(get_request()['peca'])))
        self.assertEqual((rec['commit'],rec['id'],rec['operacao']),('a'*40,ALLOWED['id'],'piloto'))
        with self.assertRaises((ValueError,FileExistsError)):
            self.recovery()

    def test_recover_rejects_unrelated_or_ambiguous_requests(self):
        for args in ({'change':{'files':[]}}, {'change':{'parents':[]}},
                     {'filename':'outro'},
                     {'change':{'files':[{'filename':g.INBOX+'/outro.json','status':'modified'}]}},
                     {'change':{'sha':'c'*40}}, {'base':prior()[1][1]},
                     {'run':{'head_branch':'main'}}, {'run':{'run_attempt':2}},
                     {'run':{'path':'.github/workflows/nz-palco.yml'}},
                     {'change':{'files':[{'filename':'scripts/x.py','status':'added'}]}}):
            with self.subTest(args=list(args)),self.assertRaises(ValueError):
                self.recovery(**args)
            self.assertFalse((self.out/'local.json').exists())

    def test_no_incomplete_or_unrelated_kit(self):
        x=get_request()
        r=g.receipt(x)|dict(git_commit='1'*40,request_sha256=g.digest(g.canonical(ALLOWED)))
        write_edit_kit(self.out,x,r)
        client=cli.local_receipt(x,g.canonical(ALLOWED),r['git_commit'])
        movie=self.out/'geo-paper-pilot.mp4'
        movie.write_bytes(b'hash-fixture')
        r.update(estado='pilot_rendered',qa_tecnico='PASS',render_sha256=g.digest(movie.read_bytes()))
        (self.out/'receipt.json').write_bytes(g.canonical(r))
        self.assertEqual(cli.verify_bundle(client,self.out)['estado'],'pilot_rendered')
        for field in ('guia.srt','legendas.json','parecer.json','montagem.json'):
            files=r['edicao'].copy()
            if field in ('guia.srt','legendas.json'):
                del files[field]
            else:
                path=self.out/'edicao'/field
                orig=path.read_bytes()
                path.write_bytes(b'{}')
                files[field]=g.digest(b'{}')
            (self.out/'receipt.json').write_bytes(g.canonical(r|{'edicao':files}))
            with self.assertRaises(ValueError):
                cli.verify_bundle(client,self.out)
            if field in ('parecer.json','montagem.json'):
                path.write_bytes(orig)

if __name__=='__main__':
    unittest.main()
