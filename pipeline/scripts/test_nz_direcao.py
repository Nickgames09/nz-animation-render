"""Testes de contrato local. Nada de executar motores de terceiros fora de Actions."""
from copy import deepcopy
import json
from pathlib import Path
import runpy
import tempfile
import unittest

ROOT=Path(__file__).resolve().parents[2]
DIR=ROOT/'engines/toon-pov/nz'
STAGE=runpy.run_path(str(DIR/'preparar.py'))
VOICE=runpy.run_path(str(ROOT/'pipeline/scripts/nz_falas.py'))
QA=runpy.run_path(str(ROOT/'pipeline/scripts/nz_originalidade.py'))
TORRE=STAGE['read'](DIR/'torre.json')
MAR=STAGE['read'](DIR/'mare.json')


def modificado():
    script=deepcopy(TORRE)
    script['tema']='O repórter'
    for i,p in enumerate(script['planos']):
        p.update(id='cena'+str(i),texto='Outro texto',destaque=0,acao='evento '+str(i))
    return script


class Direcao(unittest.TestCase):
    def test_historico_todas_as_pecas_publicas(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder=Path(tmp)
            current=folder/'atual.json'; current.write_text(json.dumps(TORRE))
            (folder/'geo-outra.json').write_text(json.dumps(MAR))
            (folder/'elenco.json').write_text('{}')
            (folder/'atual-areas.json').write_text('{}')
            self.assertEqual(STAGE['historico'](current),[MAR])

    def test_escolha_falada_em_episodio(self):
        plan=deepcopy(TORRE);plan['tipo']='episodio';plan['planos'][0]['frames']+=1350
        last=plan['planos'][-1];last['frames']+=90
        last.pop('nivel',None);last['escolha']=['USAR','GUARDAR'];last['escolha_entrada']=3
        self.assertEqual(STAGE['validate'](plan),1800)
        last['escolha_entrada']=.1
        with self.assertRaises(ValueError):STAGE['validate'](plan)
    def test_objetos_e_ponte(self):
        plan=deepcopy(TORRE);plan['planos'][0]['fundo']='ponte'
        plan['planos'][0]['atores'][0]['objeto']='chave_roxa'
        self.assertEqual(STAGE['validate'](plan),360)

    def test_episodio_mesmo_contrato(self):
        plan=deepcopy(TORRE)
        plan['tipo']='episodio'
        plan['planos'][0]['frames']+=1440
        self.assertEqual(STAGE['validate'](plan),1800)
        plan['planos'][0]['frames']-=1
        with self.assertRaises(ValueError):STAGE['validate'](plan)
        plan['tipo']='prova'
        with self.assertRaises(ValueError):STAGE['validate'](plan)

    def test_duas_pecas_mesmo_motor(self):
        with tempfile.TemporaryDirectory() as tmp:
            a,b=Path(tmp)/'a',Path(tmp)/'b'
            for source,path,n in [(TORRE,a,360),(MAR,b,270)]:
                STAGE['prepare'](source,path)
                data=STAGE['read'](path/'voice.json')
                self.assertEqual(len(data['lines']),len(source['planos']))
                self.assertEqual(data['duration']*30,n)
                self.assertEqual(data['lines'][-1]['t1'],data['duration'])
                self.assertTrue(data['estimated'])
                self.assertFalse(STAGE['read'](path/'piece.json')['music'])
            for name in ('elenco.json','story.js','arte.js','nz-motion.mjs'):
                self.assertEqual((a/name).read_bytes(),(b/name).read_bytes())
            self.assertNotEqual((a/'roteiro.json').read_bytes(),(b/'roteiro.json').read_bytes())

    def test_diferentes(self):
        r=QA['comparar'](TORRE,QA['bases']()+[MAR])
        self.assertEqual(r['alertas'],[])
        self.assertFalse(r['publicar'])

    def test_mudar_texto_e_rotulos_nao_basta(self):
        other=modificado()
        reasons=QA['comparar'](other,[TORRE])['alertas'][0]['motivos']
        self.assertIn('coreografia',reasons)
        with self.assertRaises(ValueError):
            STAGE['compare'](other,[TORRE])

    def test_repetir_gestos_com_plano_extra(self):
        other=modificado()
        other['planos'].insert(1,deepcopy(MAR['planos'][0]))
        self.assertEqual(QA['comparar'](other,[TORRE])['estado'],'REVISAR')

    def test_modelo_rejeitado(self):
        other=modificado()
        for p,acao in zip(other['planos'],QA['bases']()[1]['acoes']):
            p['acao']=acao.upper().replace(' ','_')
        self.assertEqual(QA['comparar'](other,QA['bases']())['estado'],'REVISAR')

    def test_rejeita_tempo_e_elenco(self):
        for change in [dict(frames=0),dict(id='pedido'),dict(id='../x'),dict(destaque=11),
                       dict(fala='fantasma',boca=[[0,1]]),dict(fala='nick',boca=[[0,2]])]:
            plan=deepcopy(TORRE)
            plan['planos'][0].update(change)
            with self.assertRaises(ValueError):
                STAGE['validate'](plan)

    def test_copia_preserva_declaracao(self):
        self.assertEqual([g['pessoa'] for g in VOICE['guia'](TORRE)],['mira','nick','mira'])
        samples=[0]*192000
        for n in [1.5,2.4,3.1,10.3]:
            start=round(n*16000)
            samples[start:start+4800]=[2000,-2000]*2400
        out=VOICE['sincronizar'](TORRE,samples)
        self.assertEqual(out['planos'][1]['boca'],[[.1,.4],[1,1.3]])
        self.assertEqual(out['planos'][2]['boca'],[[.1,.4]])
        self.assertEqual(TORRE['planos'][1]['boca'][0],[.08,.52])
        self.assertEqual(STAGE['validate'](out),360)

    def test_pista_invalida(self):
        for samples in ([0]*192000,[0]*256,[500]*200000,[900]*192000):
            with self.assertRaises(ValueError):
                VOICE['sincronizar'](TORRE,samples)

    def test_sinais_e_origem(self):
        self.assertEqual(QA['chave']('CORRER_AGÓRA!'),'correr agora')
        with self.assertRaises(ValueError):
            QA['comparar'](MAR,[])


if __name__=='__main__':
    unittest.main()
