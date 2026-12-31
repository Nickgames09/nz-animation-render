"""Testa o plano da encenação 3D sem importar o motor gráfico."""
import json
from pathlib import Path
import runpy
import unittest

HERE=Path(__file__).resolve().parent
API=runpy.run_path(str(HERE/'preparar.py'))


class Palco(unittest.TestCase):
    def setUp(self):
        self.plan=json.loads((HERE/'palco.json').read_text())
        self.cast=json.loads((HERE/'elenco.json').read_text())

    def test_ordem(self):
        self.assertEqual(API['validate'](self.plan,self.cast),([0,1,2,3,4,5],180))

    def test_integridade_da_base(self):
        with self.assertRaises(ValueError):
            API['compile_scene']('fonte desconhecida',self.plan,self.cast)

    def test_gesto_tardio(self):
        self.plan['planos'][1]['atores'][1]['atraso']=1.0
        with self.assertRaises(ValueError):
            API['validate'](self.plan,self.cast)

    def test_solo_vazio(self):
        self.plan['planos'][2]['camera']['x']=3
        with self.assertRaises(ValueError):
            API['validate'](self.plan,self.cast)

    def candidate(self):
        self.plan['qa_blocking']='candidate'
        for p in self.plan['planos']:
            required=[a['id'] for a in p['atores'] if p['camera']['plano']!='solo' or abs(a['x']-p['camera']['x'])<.2]
            p['blocking']={'required':required,'margin':.025,'minGap':.012,'maxBottom':.73,'contacts':[]}

    def test_blocking_candidate(self):
        self.candidate()
        self.assertEqual(API['validate'](self.plan,self.cast)[1],180)
        # Missing contract must fail instead of silently skipping a shot.
        self.plan['planos'][0].pop('blocking')
        with self.assertRaises(ValueError): API['validate'](self.plan,self.cast)

    def test_blocking_malformed(self):
        for edit in [lambda p:p.update(margin=float('nan')),lambda p:p.update(minGap=0),
                     lambda p:p.update(maxBottom=.9),lambda p:p.update(required=['lia']),
                     lambda p:p.update(contacts=[{'pair':['lia','beto'],'from':.5,'to':1.5,'reason':'aceno','maxOverlapFraction':.15}]),
                     lambda p:p.update(contacts=[{'pair':['lia','beto'],'from':.1,'to':.8,'reason':'aceno','maxOverlapFraction':.15},
                                                          {'pair':['beto','lia'],'from':.7,'to':.9,'reason':'aceno','maxOverlapFraction':.15}])]:
            self.setUp();self.candidate();edit(self.plan['planos'][0]['blocking'])
            with self.assertRaises(ValueError):API['validate'](self.plan,self.cast)

    def test_camera_enquadramento_opcional(self):
        self.plan['planos'][0]['camera'].update(y=.95,target_y=.53,target_z=0,travel=.13,pan=.13)
        self.assertEqual(API['validate'](self.plan,self.cast)[1],180)
        for key,value in [('y',float('nan')),('target_y',True),('target_z',10),('travel',-.01),('pan',.41)]:
            self.setUp();self.plan['planos'][0]['camera'][key]=value
            with self.assertRaises(ValueError):API['validate'](self.plan,self.cast)

    def test_encenacao(self):
        for fields in [dict(frames=0),dict(atores=[]),dict(id='final'),dict(destaque=8)]:
            self.setUp()
            self.plan['planos'][0].update(fields)
            with self.assertRaises(ValueError):
                API['validate'](self.plan,self.cast)


if __name__=='__main__':
    unittest.main()
