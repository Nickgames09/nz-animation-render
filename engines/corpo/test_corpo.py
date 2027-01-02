"""Ponte declarativa de diagnóstico: contrato fechado, sem executar código Geo."""
import copy
import json
import tempfile
import unittest
from pathlib import Path
from preparar import validate, validate_request, load_json, compile_theme, CAMERA_KEYS, LABELS

PLAN={'schema':1,'motor':'corpo-por-dentro','tipo':'prova','perfil':'farpa','janela':[0,360]}
REQUEST={'schema':1,'id':'geo-corpo-regressao','motor':'corpo-por-dentro','peca':'farpa-regressao','modo':'prova'}

class TesteCorpo(unittest.TestCase):
    def test_defaults(self):
        p=validate(copy.deepcopy(PLAN))
        self.assertEqual(p['janela'],[0,360])
        self.assertEqual(p['perfil'],'farpa')
        self.assertEqual(validate_request(copy.deepcopy(REQUEST)),REQUEST)
    def test_janelas_e_cam(self):
        p={**PLAN,'janela':[175,300],'camera':[[175,1.1,135,190],[215,1.2,140,195]],'rotulos':['FARPA ENTROU']}
        self.assertEqual(validate(p),p)
        self.assertIn(175,CAMERA_KEYS)
        self.assertIn('FARPA ENTROU',LABELS)
        js=compile_theme('const TEMA = {camera: [], rotulos: []};',p)
        self.assertIn('"FARPA ENTROU"',js)
        self.assertIn('[[175,1.1,135,190],[215,1.2,140,195]]',js)
        self.assertIn('TEMA.camera',js)
    def test_rejeitar_campos_e_codigo(self):
        bad=[{**PLAN,'tipo':'episodio'},{**PLAN,'perfil':'outro'},
          {**PLAN,'janela':[0,361]},{**PLAN,'janela':[0,59]},
          {**PLAN,'janela':[1680,1741]},{**PLAN,'janela':[True,360]},
          {**PLAN,'camera':[[175,9,135,190]]},{**PLAN,'camera':[[172,1.1,135,190]]},
          {**PLAN,'camera':[[175,1.1,500,190]]},
          {**PLAN,'camera':[[215,1.2,135,190],[175,1.1,135,190]]},
          {**PLAN,'camera':[[175,float('nan'),135,190]]},
          {**PLAN,'camera':[[175,1.1,135,190,'eval(...)']]},
          {**PLAN,'rotulos':['CURA GARANTIDA']},
          {**PLAN,'rotulos':['FARPA ENTROU','FARPA ENTROU']},
          {**PLAN,'agressor':{'corte':'function(){}'}},{**PLAN,'audio':'privado.wav'},
          {**PLAN,'url':'https://example.invalid'}]
        for p in bad:
            with self.subTest(p=p):
                with self.assertRaises(ValueError):validate(p)
    def test_pedido_sem_caminho_externo(self):
        for v in ['../farpa','farpa.js','/tmp/q','farpa;echo','Farpa']:
            with self.subTest(v=v):
                with self.assertRaises(ValueError):validate_request({**REQUEST,'peca':v})
        with self.assertRaises(ValueError):validate_request({**REQUEST,'modo':'episodio'})
        with self.assertRaises(ValueError):validate_request({**REQUEST,'arquivo':'anything'})
    def test_json_duplicado_invalido(self):
        with tempfile.TemporaryDirectory() as d:
            f=Path(d)/'p.json';f.write_text('{"schema":1,"schema":2}')
            with self.assertRaises(ValueError):load_json(f)
            target=Path(d)/'target.json';target.write_text('{}')
            link=Path(d)/'link.json';link.symlink_to(target)
            with self.assertRaises(ValueError):load_json(link)

    def test_soluco_existing_profile(self):
        p={'schema':1,'motor':'corpo-por-dentro','tipo':'prova','perfil':'soluco','janela':[1790,2040],'camera':[[1980,1.12,135,262]],'rotulos':['SOLUÇO','PODE AJUDAR']}
        self.assertEqual(validate(p),p)
        with self.assertRaises(ValueError):validate({**p,'janela':[1800,2041]})
        with self.assertRaises(ValueError):validate({**p,'rotulos':['CURA GARANTIDA']})
if __name__=='__main__':unittest.main()
