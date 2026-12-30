"""Verificação local de tempo e integridade da escolha."""
from pathlib import Path
import copy
import runpy
import unittest
from nz_montagem import montar,legenda
from nz_originalidade import ler

D=Path(__file__).resolve().parents[2]/'engines/toon-pov/nz'
TORRE=ler(D/'torre.json')
VOTO=ler(D/'escolha.json')
VALIDAR=runpy.run_path(str(D/'preparar.py'))['validate']


class Montagem(unittest.TestCase):
    def test_quatro_falas(self):
        p,vozes,srt=montar([TORRE,VOTO])
        self.assertEqual(VALIDAR(p),600)
        self.assertEqual([(v['pessoa'],v['inicio']) for v in vozes],
                         [('mira',1.4),('nick',3),('mira',10),('mira',14.4)])
        self.assertIn('00:00:14,400 --> 00:00:15,533',srt)
        self.assertEqual(legenda(60), '00:01:00,000')

    def test_nao_duplicar_ou_trocar_ordem(self):
        for seq in [[],[TORRE,TORRE],[VOTO,TORRE]]:
            with self.assertRaises(ValueError): montar(seq)

    def test_voto_unico(self):
        for fields in [dict(nivel=[0]),dict(escolha=['CLASSE','OUTRA'])]:
            p=copy.deepcopy(VOTO)
            p['planos'][-1].update(fields)
            with self.assertRaises(ValueError): VALIDAR(p)

    def test_duracao_invalida(self):
        p=copy.deepcopy(VOTO)
        p['planos'][0]['frames']=0
        with self.assertRaises(ValueError): montar([TORRE,p])


if __name__=='__main__':
    unittest.main()
