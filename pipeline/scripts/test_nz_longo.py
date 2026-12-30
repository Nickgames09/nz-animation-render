import unittest
from nz_longo import validar
class Longo(unittest.TestCase):
    def setUp(self):
        self.d=dict(fontes=[dict(item='teste',autor='NZ',licenca='interna',comprovante='teste',origem='teste',conferido=True)],
          capitulos=[dict(inicio=x,titulo='Teste') for x in range(0,480,120)],
          cortes=[dict(inicio=x,duracao=35,foco=.5) for x in [0,120,240]])
    def test_ok(self):
        validar(self.d,480)
    def test_fonte(self):
        self.d['fontes'][0]['conferido']=False
        with self.assertRaises(ValueError): validar(self.d,480)
    def test_capitulo(self):
        self.d['capitulos'][1]['inicio']=70
        with self.assertRaises(ValueError): validar(self.d,480)
    def test_recorte(self):
        for x in [dict(foco=2),dict(duracao=56),dict(inicio=470)]:
            with self.subTest(x=x),self.assertRaises(ValueError):
                validar(dict(self.d,cortes=[*self.d['cortes'][:2],self.d['cortes'][2]|x]),480)
