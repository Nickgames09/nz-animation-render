"""Geometria, cobertura e vínculo com a montagem. Não carrega motores."""
import copy
import unittest
from pathlib import Path
from nz_detalhes import campos
from nz_originalidade import ler

DIR=Path(__file__).resolve().parents[2]/'engines/toon-pov/nz'


class Detalhes(unittest.TestCase):
    def setUp(self):
        self.plan=ler(DIR/'torre.json')
        self.areas=ler(DIR/'torre-areas.json')

    def test_cobertura(self):
        for name in ['torre','mare','escolha']:
            items=list(campos(ler(DIR/(name+'.json')),ler(DIR/(name+'-areas.json')),1080,1920))
            for s in items:
                q=s['quadros']
                self.assertEqual([q[0],q[-1]],[s['primeiro'],s['ultimo']])
                self.assertIn(s['meio'],q)
                self.assertTrue(all(0<b-a<=7 for a,b in zip(q,q[1:])))

    def test_guardas(self):
        for box in [[1,0,128,128],[-2,0,64,64],[0,0,1082,480],[0,1600,800,400],
                    [0,0,128,0],[0,0,False,128],[0,0,128,'n']]:
            areas=copy.deepcopy(self.areas)
            areas['chave'][1]=box
            with self.assertRaises(ValueError):
                list(campos(self.plan,areas,1080,1920))

    def test_falta_area(self):
        del self.areas['alarme']
        with self.assertRaises(ValueError):
            list(campos(self.plan,self.areas,1080,1920))

    def test_duplicado(self):
        self.plan['planos'].append(self.plan['planos'][0])
        with self.assertRaises(ValueError):
            list(campos(self.plan,self.areas,1080,1920))


if __name__=='__main__':
    unittest.main()
