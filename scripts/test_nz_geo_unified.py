"""Source-only unified gateway tests; no network, browser, rendering, Git write or package installation."""
import copy
import json
import tempfile
import unittest
import sys
import shutil
from unittest.mock import patch
from pathlib import Path
import nz_geo_gateway as gw
import nz_geo_unified as uni

ROOT=Path(__file__).resolve().parents[1]
MOTORS=list(uni.ROUTES)
PIECES=[
 {'motor':MOTORS[0],'tipo':'prova','fps':60,'tema':'sementes','series':[{'id':name,'valores':[100+j*70+k*200 for k in range(7)]} for j,name in enumerate(('manga','ceu','lilas','menta','coral'))]},
 {'motor':MOTORS[1],'tipo':'prova','fps':60,'tema':'temperaturas-ficticias','curvas':{'A':[11,13,15,19,27,31,28,20,17],'B':[25,23,22,23,27,29,27,23,21]}},
 {'motor':MOTORS[2],'tipo':'prova','fps':60,'tema':'ceramica-ilustrativa','duracoes_frames':[102,72,108,96,102,96],'acabamento':'verde'},
 {'motor':MOTORS[3],'tipo':'prova','fps':60,'tema':'rodas-ilustrativas','raios':[84,108],'voltas_maior':2},
 {'motor':MOTORS[4],'tipo':'prova','fps':60,'tema':'desenho-restrito','parametros':[5,150],'paleta':'mint'},
]
def env(i,op='validar',id=None,slug=None):
    p=copy.deepcopy(PIECES[i])
    return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':id or f'unit-{i}-{op}','peca':slug or f'unit-{i}','motor':p['motor'],'modo':'prova'},'peca':p,'origem_sha256':gw.digest(gw.canonical(p))}
def decode(x):return uni.admit(gw.decode(gw.canonical(x)))
def stage(i,op,tmp):
    out=Path(tmp)/'gateway-out';out.mkdir()
    return gw.stage(decode(env(i,op)),ROOT,out)
def state_checked(r,**changes):
    return dict(r,estado='state_checked',kit_lock='PASS',kit_checkout=True,check_nativo_estados={'samples':576},**changes)

class Unified(unittest.TestCase):
    def test_registry_exactly_twenty_five(self):
        self.assertEqual(len(uni.ROUTES),25)
        self.assertEqual(set(gw.REEL_DATA),set(uni.ROUTES))
        self.assertNotIn('toon-pov',uni.ROUTES)
    def test_bar_validate(self):self.validate_route(0)
    def test_line_validate(self):self.validate_route(1)
    def test_timeline_validate(self):self.validate_route(2)
    def test_versus_validate(self):self.validate_route(3)
    def test_code_validate(self):self.validate_route(4)
    def validate_route(self,i):
        with tempfile.TemporaryDirectory() as t:
            r=stage(i,'validar',t);route=uni.ROUTES[MOTORS[i]]
            d=uni.dispatch(r)
            self.assertEqual(r['estado'],'validated');self.assertEqual(d['NZ_NATIVE'],'0')
            self.assertEqual(d['NZ_MOTOR'],MOTORS[i]);self.assertEqual(d['NZ_FIXTURE'],route.fixture)
            self.assertFalse((Path(t)/route.stage).exists());self.assertFalse(r['publicacao'])
    def test_bar_check_and_render_stage(self):self.native_route(0)
    def test_line_check_and_render_stage(self):self.native_route(1)
    def test_timeline_check_and_render_stage(self):self.native_route(2)
    def test_versus_check_and_render_stage(self):self.native_route(3)
    def test_code_check_and_render_stage(self):self.native_route(4)
    def native_route(self,i):
        for op in ('check','render'):
            with self.subTest(op=op),tempfile.TemporaryDirectory() as t:
                r=stage(i,op,t);route=uni.ROUTES[MOTORS[i]];d=uni.dispatch(r)
                self.assertEqual(r['estado'],route.ready);self.assertEqual(d['NZ_NATIVE'],'1')
                self.assertEqual(d['NZ_STAGE'],route.stage);self.assertEqual(d['NZ_STYLE'],route.style)
                st=Path(t)/route.stage
                self.assertEqual(gw.digest((st/'brief.json').read_bytes()),r['sha256_brief_canonica'])
                self.assertEqual(gw.digest((st/'story.js').read_bytes()),r['sha256_fonte_adaptada'])
                self.assertFalse(r['render_executado']);self.assertFalse(r['publicacao'])
                with self.assertRaises(ValueError):uni.require_render(r)
                checked=uni.browser_checked(state_checked(r))
                self.assertEqual(checked['estado'],'checked');self.assertTrue(checked['check_nativo'])
                if op=='render':uni.require_render(checked)
                else:
                    with self.assertRaises(ValueError):uni.require_render(checked)
    def test_unsupported_motors_fail_closed(self):
        for m in ('toon-pov','reel-recorte-papel','low-poly-ps1','roblox-nativo','toonshorts-roundfolk','corpo-por-dentro','reel-skills-unknown'):
            x=env(0);x['pedido']['motor']=m
            for op in ('validar','check','render'):
                x['operacao']=op
                with self.subTest(m=m,op=op):
                    with self.assertRaises(ValueError):uni.admit(x)
    def test_unknown_operation_fails(self):
        for op in ('publish','piloto','check-regressao','render-and-publish'):
            x=env(0);x['operacao']=op
            with self.assertRaises(ValueError):uni.admit(x)
    def test_receipt_forged_unsupported_or_missing_fields(self):
        with tempfile.TemporaryDirectory() as t:
            r=stage(0,'render',t)
            for m in ('toon-pov','reel-recorte-papel','../evil'):
                with self.assertRaises(ValueError):uni.dispatch(dict(r,motor=m))
            for k in ('estado','frames','fps','audio','source_pin','publicacao'):
                bad=dict(r);del bad[k]
                with self.assertRaises(ValueError):uni.dispatch(bad)
    def test_wrong_state_rejected(self):
        with tempfile.TemporaryDirectory() as t:
            r=stage(1,'render',t)
            for state in ('validated','bar_ready','checked','failed'):
                with self.assertRaises(ValueError):uni.dispatch(dict(r,estado=state))
    def test_dispatch_never_uses_client_path_fields(self):
        with tempfile.TemporaryDirectory() as t:
            r=stage(4,'check',t)
            a=uni.dispatch(r)
            self.assertEqual(a,uni.dispatch(dict(r,style='../../evil',fixture='bad.py',stage='$(bad)')))
            self.assertEqual(set(a),{'NZ_NATIVE','NZ_MOTOR','NZ_OPERATION','NZ_STYLE','NZ_FIXTURE','NZ_STAGE'})
    def test_render_requires_native_evidence(self):
        with tempfile.TemporaryDirectory() as t:
            r=stage(2,'render',t)
            good=state_checked(r)
            for changes in ({'kit_checkout':False},{'kit_lock':'FAIL'},{'check_nativo_estados':{'samples':575}},{'check_nativo_estados':{'samples':True}},{'publicacao':True},{'render_executado':True}):
                with self.assertRaises(ValueError):uni.browser_checked(dict(good,**changes))
            with self.assertRaises(ValueError):uni.require_render(good)
            checked=uni.browser_checked(good)
            for key in ('check_nativo','kit_lock','kit_checkout','check_nativo_estados'):
                bad=dict(checked);del bad[key]
                with self.assertRaises(ValueError):uni.require_render(bad)
            uni.require_render(checked)
    def test_cross_motor_id_collision(self):
        a=decode(env(0,id='same-id'));b=decode(env(1,id='same-id'))
        with self.assertRaises(ValueError):gw.history_gate(b,[a])
    def test_cross_motor_slug_collision(self):
        a=decode(env(0,slug='same-slug'));b=decode(env(4,slug='same-slug'))
        with self.assertRaises(ValueError):gw.history_gate(b,[a])
    def test_cross_motor_distinct_allowed(self):
        a=decode(env(0));b=decode(env(3));self.assertEqual(gw.history_gate(b,[a]),b['origem_sha256'])
    def test_duplicate_content_replay_or_alias_blocked(self):
        a=decode(env(2))
        for b in (env(2,id='replay-new'),env(2,id='alias-new',slug='other-slug')):
            with self.assertRaises(ValueError):gw.history_gate(decode(b),[a])
    def test_progression_same_piece_only(self):
        va=decode(env(3,'validar'));ch=decode(env(3,'check'));re=decode(env(3,'render'))
        gw.history_gate(ch,[va]);gw.history_gate(re,[va,ch])
        with self.assertRaises(ValueError):gw.history_gate(va,[re])
    def test_changed_request_exactly_one_added_json(self):
        path='geo/gateway/inbox/a-request.json'
        self.assertEqual(gw.changed_request('A\t'+path+'\n'),path)
        for d in ('M\t'+path,'A\t'+path+'\nA\tgeo/gateway/inbox/second.json','A\tscripts/evil.py','R100\told\t'+path):
            with self.assertRaises(ValueError):gw.changed_request(d)
    def test_decode_rejects_extra_client_code_and_bad_hash(self):
        x=env(4);x['peca']['script']='print("untrusted")'
        x['origem_sha256']=gw.digest(gw.canonical(x['peca']))
        with self.assertRaises(ValueError):gw.decode(gw.canonical(x))
        bad=env(0);bad['origem_sha256']='0'*64
        with self.assertRaises(ValueError):gw.decode(gw.canonical(bad))
    def test_preflight_local_name_hash_and_history(self):
        with tempfile.TemporaryDirectory() as t:
            root=Path(t);inbox=root/'geo/gateway/inbox';inbox.mkdir(parents=True)
            a=env(0);(inbox/(a['pedido']['id']+'.json')).write_bytes(gw.canonical(a))
            b=env(1);f=root/(b['pedido']['id']+'.json');f.write_bytes(gw.canonical(b))
            result=uni.preflight(f,inbox)
            self.assertEqual(result['estado'],'preflight_local');self.assertEqual(result['history_entries'],1)
            self.assertEqual(result['sha256_peca_canonica'],b['origem_sha256']);self.assertFalse(result['publicacao'])
            f.write_bytes(gw.canonical(env(4,id=b['pedido']['id'],slug=a['pedido']['peca'])))
            with self.assertRaises(ValueError):uni.preflight(f,inbox)
            wrong=root/'wrong.json';wrong.write_bytes(gw.canonical(b))
            with self.assertRaises(ValueError):uni.preflight(wrong)
    def invoke_intake(self, root, x, history=(), attempt='1'):
        root=Path(root);inbox=root/'geo/gateway/inbox';inbox.mkdir(parents=True)
        for old in history:
            (inbox/(old['pedido']['id']+'.json')).write_bytes(gw.canonical(old))
        name=x['pedido']['id']+'.json';(inbox/name).write_bytes(gw.canonical(x))
        if x['pedido']['motor'] in uni.ROUTES:
            style=uni.ROUTES[x['pedido']['motor']].style.rsplit('/',1)[-1]
            rel=Path('engines/reel')/(style+'-gateway')/'scene-original.js'
            dest=root/rel;dest.parent.mkdir(parents=True);shutil.copyfile(ROOT/rel,dest)
        out=root/'gateway-out'
        def git(args,text=False):
            if args==['git','rev-parse','HEAD^']:return 'parent\n'
            if args==['git','diff','--name-status','--no-renames','parent','HEAD']:return 'A\tgeo/gateway/inbox/'+name+'\n'
            if args==['git','rev-parse','HEAD']:return 'head\n'
            raise AssertionError('Unexpected subprocess')
        with patch.object(gw,'ROOT',root),patch.object(gw.subprocess,'check_output',side_effect=git),patch.object(sys,'argv',['nz_geo_gateway.py','--before','parent','--out',str(out),'--unified']),patch.dict('os.environ',{'GITHUB_RUN_ATTEMPT':attempt}):
            try:gw.main();code=0
            except SystemExit as e:code=e.code
        r=json.loads((out/'receipt.json').read_text())
        return code,r
    def test_cli_unified_two_real_motors_shared_history(self):
        a=env(0,'validar');b=env(4,'render')
        with tempfile.TemporaryDirectory() as t:
            code,r=self.invoke_intake(t,b,[a])
            self.assertEqual(code,0);self.assertEqual(r['estado'],'code_live_ready')
            self.assertEqual(r['history_entries'],1);self.assertFalse(r['render_executado'])
            self.assertEqual(uni.dispatch(r)['NZ_MOTOR'],MOTORS[4])
        with tempfile.TemporaryDirectory() as t:
            code,r=self.invoke_intake(t,a)
            self.assertEqual(code,0);self.assertEqual(r['estado'],'validated')
            self.assertEqual(uni.dispatch(r)['NZ_NATIVE'],'0')
    def test_cli_unified_blocked_toon_valid_input(self):
        x={'schema':2,'destino':'github-public-review','operacao':'validar',
           'pedido':{'schema':1,'id':'unit-toon','peca':'unit-toon','motor':'toon-pov','modo':'prova'},
           'peca':{'motor':'toon-pov','tipo':'prova','titulo':'Teste genérico','tema':'Teste visual',
                   'planos':[{'id':str(i),'frames':30,'atores':[],'camera':{},'texto':'Teste'} for i in range(6)]}}
        self.assertEqual(gw.decode(gw.canonical(x))['pedido']['motor'],'toon-pov')
        with tempfile.TemporaryDirectory() as t:
            code,r=self.invoke_intake(t,x);self.assertEqual(code,1);self.assertEqual(r['estado'],'failed_validation')
            self.assertFalse(r['publicacao']);self.assertNotIn('peca',r)
    def test_history_keeps_legacy_nonunified_record(self):
        old={'schema':2,'destino':'github-public-review','operacao':'validar',
             'pedido':{'schema':1,'id':'legacy-toon','peca':'legacy-toon','motor':'toon-pov','modo':'prova'},
             'peca':{'motor':'toon-pov','tipo':'prova','titulo':'Teste antigo','tema':'Teste visual',
                     'planos':[{'id':str(i),'frames':30,'atores':[],'camera':{},'texto':'Teste'} for i in range(6)]}}
        prior,invalid=gw.parse_history([('legacy-toon',gw.canonical(old))])
        self.assertEqual(invalid,0);self.assertEqual(len(prior),1)
        with self.assertRaises(ValueError):uni.admit(prior[0])
        gw.history_gate(decode(env(4)),prior)
        with self.assertRaises(ValueError):gw.history_gate(decode(env(4,slug='legacy-toon')),prior)
    def test_cli_unified_cross_motor_slug_and_rerun_fail(self):
        a=env(0,slug='shared-slug');b=env(3,'render',slug='shared-slug')
        with tempfile.TemporaryDirectory() as t:
            code,r=self.invoke_intake(t,b,[a]);self.assertEqual(code,1);self.assertEqual(r['estado'],'failed_validation')
            self.assertNotIn('peca',r)
        with tempfile.TemporaryDirectory() as t:
            code,r=self.invoke_intake(t,env(1,'render'),attempt='2');self.assertEqual(code,1)
            self.assertEqual(r['estado'],'failed_validation')
    def test_schema_motor_and_mode_match(self):
        s=json.loads((ROOT/'geo/gateway/envelope.schema.json').read_text())
        self.assertEqual(set(s['properties']['pedido']['properties']['motor']['enum']),set(uni.ROUTES))
        self.assertEqual(s['properties']['pedido']['properties']['modo']['const'],'prova')
        self.assertEqual(set(s['properties']['operacao']['enum']),set(uni.OPS))
        self.assertEqual(set(s['required']),{'schema','destino','operacao','pedido','peca','origem_sha256'})
    def test_workflow_single_trigger_and_native_order(self):
        w=(ROOT/'.github/workflows/nz-geo-gateway-unified.yml').read_text()
        self.assertIn('branches: [test/nz-geo-gateway-kinetic-20270101]',w)
        self.assertIn('paths: [geo/gateway/inbox/*.json]',w)
        self.assertNotIn('workflow_dispatch',w);self.assertNotIn('playwright install',w)
        self.assertIn('--unified',w);self.assertIn('contents: read',w)
        self.assertLess(w.index('browser-checked --receipt'),w.index('require-render --receipt'))
        self.assertLess(w.index('require-render --receipt'),w.index('--out unified-work/candidate.mp4'))
        self.assertIn("env.NZ_NATIVE == '1' && env.NZ_OPERATION == 'render'",w)

if __name__=='__main__':unittest.main()
