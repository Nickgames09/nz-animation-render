"""Neutral fixtures only. No actual FFmpeg/FFprobe execution here."""
import copy, hashlib, importlib.util, json, os, subprocess, sys, tempfile, unittest
from pathlib import Path
HERE=Path(__file__).resolve().parent
WF=(HERE.parent/'.github/workflows/nz-geo-gateway.yml').read_text()
TOON=WF.split('      - name: Preparar exatamente a peça validada',1)[1].split('      - name: Preparar o intervalo real da peça integral',1)[0]
def impl():
    spec=importlib.util.find_spec('nz_toon_office_qa')
    if spec is None: raise AssertionError('strict office QA implementation not supplied')
    return __import__('nz_toon_office_qa')
def h(i): return hashlib.md5(str(i).encode()).hexdigest()
def frame_log(n,dup=False):
    return '#format: frame checksums\n#tb 0: 1/30\n#dimensions 0: 1080x1920\n'+'\n'.join(f'0, {i}, {i}, 1, 3110400, {h(i if not dup or i!=1 else 0)}' for i in range(n))+'\n'
def sample(n=1800):
    return {'streams':[{'codec_type':'video','width':1080,'height':1920,'r_frame_rate':'30/1','avg_frame_rate':'30/1','nb_frames':str(n),'color_space':'bt709','color_primaries':'bt709','color_transfer':'bt709','color_range':'tv'}],'format':{'duration':str(n/30)}}, {'frames':[{'best_effort_timestamp_time':f'{i/30:.6f}'} for i in range(n)]}
class QA(unittest.TestCase):
    def test_workflow_only_pinned_browser_and_native_gate(self):
        self.assertNotIn('playwright install chromium',TOON)
        self.assertIn('PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD',TOON)
        self.assertIn('patch-kit.mjs',TOON);self.assertIn('resource-patch.mjs',TOON)
        self.assertIn('office-clock.mjs',TOON);self.assertIn('--keep-frames',TOON)
        self.assertIn('nz_toon_office_qa.py export',TOON)
        self.assertIn('nz_editorial.py freeze',TOON)
        self.assertIn('text: PASS',TOON);self.assertIn('layout: PASS',TOON);self.assertIn('deterministic: true',TOON)
        self.assertNotIn("r.update(estado='rendered',qa_tecnico='PASS'",TOON)
    def test_real_decoder_evidence_parser_accepts_exact_grid(self):
        q=impl();meta,pts=sample()
        out=q.media_evidence(meta,pts,frame_log(1800),1800,1080,1920,True)
        self.assertEqual(out['decoded_unique'],1800);self.assertEqual(out['adjacent_equal'],0)
    def test_bad_frame_clock_hash_cadence_color_audio_and_count(self):
        q=impl();meta,pts=sample()
        with self.assertRaises(ValueError):q.media_evidence(meta,pts,frame_log(1800,True),1800,1080,1920,True)
        for mut in ['rate','audio','color','empty','size','duration','count','pts','first']:
            a,b=copy.deepcopy((meta,pts))
            if mut=='rate':a['streams'][0]['r_frame_rate']='60/1'
            elif mut=='audio':a['streams'].append({'codec_type':'audio'})
            elif mut=='color':a['streams'][0]['color_range']='pc'
            elif mut=='empty':a['streams']=[]
            elif mut=='size':a['streams'][0]['height']=1080
            elif mut=='duration':a['format']['duration']='60.034'
            elif mut=='count':a['streams'][0]['nb_frames']='1799'
            elif mut=='pts':b['frames'][10]['best_effort_timestamp_time']='0.333339'
            elif mut=='first':b['frames'][0]['best_effort_timestamp_time']='0.001'
            with self.subTest(m=mut),self.assertRaises(ValueError):q.media_evidence(a,b,frame_log(1800),1800,1080,1920,True)
    def test_source_frame_directory_exact_regular_unique_files(self):
        q=impl()
        with tempfile.TemporaryDirectory() as d:
            p=Path(d);(p/'f00000.jpg').write_bytes(b'first');(p/'f00001.jpg').write_bytes(b'second')
            self.assertEqual(q.source_file_evidence(p,2)['source_file_unique'],2)
            (p/'f00001.jpg').write_bytes(b'first')
            with self.assertRaises(ValueError):q.source_file_evidence(p,2)
            (p/'f00001.jpg').unlink();(p/'f00001.jpg').symlink_to(p/'f00000.jpg')
            with self.assertRaises(ValueError):q.source_file_evidence(p,2)
    def test_md5_rows_must_be_exact_native_sequence(self):
        q=impl();log=frame_log(2)
        self.assertEqual(q.decoded_evidence(log,2,1080,1920)['decoded_unique'],2)
        same_grid=log.replace('1/30','1/15360').replace('0, 0, 0, 1','0, 0, 0, 512').replace('0, 1, 1, 1','0, 512, 512, 512')
        self.assertEqual(q.decoded_evidence(same_grid,2,1080,1920)['decoded_unique'],2)
        for bad in [log.replace('1/30','1/60'),log.replace('1080x1920','720x1280'),log.replace('0, 1, 1','0, 1, 2'),log.replace('0, 1, 1','1, 1, 1'),log.replace('0, 1, 1, 1','0, 1, 1, 2'),log+'oops\n']:
            with self.assertRaises(ValueError):q.decoded_evidence(bad,2,1080,1920)
    def test_stage_contract_and_missing_private_voice_directory(self):
        q=impl();piece={'motor':'toon-pov','tipo':'episodio','planos':[{'id':'p1','frames':1924}]}
        clock={'duration':1924/30,'estimated':True,'lines':[{'id':'p1','t0':0,'t1':1924/30}]}
        receipt={'motor':'toon-pov','estado':'validated','operacao':'render','modo':'episodio','frames':1924,'fps':30,'sha256_peca_canonica':hashlib.sha256((json.dumps(piece,ensure_ascii=False,sort_keys=True,separators=(',',':'))+'\n').encode()).hexdigest()}
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)
            for name,obj in [('roteiro',piece),('piece',{'fps':30,'formats':['9:16'],'cutLead':0,'music':False}),('voice',clock)]:
                (p/(name+'.json')).write_text(json.dumps(obj))
            self.assertEqual(q.stage_evidence(p,receipt)['frames'],1924)
            rp=p/'receipt.json';rp.write_text(json.dumps(receipt))
            cli=subprocess.run([sys.executable,'-B',str(HERE/'nz_toon_office_qa.py'),'stage',str(p),str(rp)],capture_output=True,text=True)
            self.assertEqual(cli.returncode,0,cli.stderr);self.assertEqual(json.loads(cli.stdout)['frames'],1924)
            (p/'voice').mkdir()
            with self.assertRaises(ValueError):q.stage_evidence(p,receipt)
    def test_local_export_cli_fails_before_any_media_access(self):
        impl()
        env=os.environ.copy()
        for k in ('GITHUB_ACTIONS','RUNNER_ENVIRONMENT','RUNNER_OS','GITHUB_REPOSITORY'):env.pop(k,None)
        cli=subprocess.run([sys.executable,'-B',str(HERE/'nz_toon_office_qa.py'),'export','unavailable-stage','unavailable-source','unavailable-output'],capture_output=True,text=True,env=env)
        self.assertEqual(cli.returncode,2);self.assertIn('somente no runner',cli.stderr)
    def test_freezer_detector_strict_and_no_false_approval(self):
        q=impl()
        self.assertEqual(q.freeze_evidence('normal diagnostics'),{'freeze_starts':0,'black_starts':0})
        for event in ['freeze_start: 0','black_start:0','freeze_end: 0.8']:
            with self.assertRaises(ValueError):q.freeze_evidence(event)
if __name__=='__main__':unittest.main()
