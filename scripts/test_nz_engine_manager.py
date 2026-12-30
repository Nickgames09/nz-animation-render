import unittest
import runpy
from pathlib import Path
m=runpy.run_path(str(Path(__file__).with_name('nz-engine-manager.py')))
select=m['select']
class Manager(unittest.TestCase):
    def test_inventory(self):
        s=m['coverage']()
        self.assertEqual((s['ids'],s['estilos'],s['apoios']),(115,83,32))
        self.assertEqual(s['motores_historicos'],7)
        self.assertEqual(s['ids_com_fonte_documental'],83)
        self.assertEqual(s['ids_com_motor_explicito'],2)
        self.assertEqual(s['pins_e_licenca_codigo'],7)
        self.assertEqual(s['candidatos_para_revisao'],5)
    def test_manifests(self):
        rows=[m['origem'](r[0]) for r in m['inventory']()]
        self.assertEqual(len(rows),115)
        self.assertEqual(len({x['url'] for x in rows}),114)
        self.assertEqual([r['id'] for r in rows if r['uso_comercial']=='BLOQUEADO'],['effects'])
        self.assertEqual(sum(r['exemplo_git']!='-' for r in rows),66)
        for r in rows:
            self.assertRegex(r['sha256'],'^[a-f0-9]{64}$')
            self.assertIn(r['commit'],r['url'])

    def test_candidate(self):
        for id,fps in [('toonshorts-roundfolk',30),('corpo-por-dentro',60),('animate-cut-paper',24)]:
            r=select(motor=id,fps=fps)
            self.assertEqual(r['estado'],'CANDIDATO_REVISAO')
            self.assertFalse(r['executar'] or r['publicacao'])
    def test_block(self):
        for args in [dict(motor='sprite-stacking'),dict(motor='cartoon-3d-short'),dict(style='remotion-render'),dict(style='reel-skills-cut-paper',mode='producao'),
                     dict(motor='toonshorts-roundfolk',formato='horizontal'),dict(motor='toon-pov',fps=60),
                     dict(motor='toon-pov',mode='producao'),dict(motor='desconhecido'),dict(style='cartoon-3d-short')]:
            self.assertEqual(select(**args)['estado'],'BLOQUEADO',args)
    def test_fontes(self):
        sources=m['source_catalog']()
        self.assertEqual(len(sources),82)
        self.assertEqual(sum(x.startswith('reel-skills-') for x in sources),66)
        self.assertEqual(sources['zach-3d-films']['path'],sources['zach-d-films']['path'])
        r=select(style='reel-skills-cut-paper')
        self.assertEqual(r['fonte_documental']['path'],'styles/paper-and-print/cut-paper/SKILL.md')
        self.assertEqual(r['estado'],'CANDIDATO_REVISAO')
        self.assertEqual(r['registro']['amostra']['runs'],['52859054500'])
        self.assertEqual(r['registro']['commit'],r['manifesto']['commit'])
        self.assertFalse(r['executar'] or r['publicacao'])
    def test_somente_recorte_em_revisao(self):
        for style in m['source_catalog']():
            if style.startswith('reel-skills-') and style!='reel-skills-cut-paper':
                self.assertEqual(select(style=style)['estado'],'BLOQUEADO')
        for args in [dict(fps=60),dict(formato='horizontal'),dict(mode='producao')]:
            q=select(motor='reel-cut-paper',**args)
            self.assertEqual(q['estado'],'BLOQUEADO')
            self.assertFalse(q['publicacao'] or q['executar'])

    def test_origem_corrompida(self):
        from unittest.mock import patch
        bad=dict(m['origem']('reel-skills-cut-paper'),manifesto='styles/outro/SKILL.md')
        with patch.dict(m['registry'].__globals__,{'origem':lambda _:bad}):
            with self.assertRaises(ValueError):
                select(style='reel-skills-cut-paper')

    def test_determinismo(self):
        self.assertEqual(select(motor='toon-pov'),select(motor='toon-pov'))
if __name__=='__main__':unittest.main()
