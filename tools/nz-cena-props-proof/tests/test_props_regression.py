import unittest,tempfile,pathlib,json,copy,os
from nz_cena_props import validate,prepare
ROOT=pathlib.Path(__file__).resolve().parents[1]
SOURCE=pathlib.Path(os.environ.get('NZ_CENA_SOURCE',ROOT.parents[1]/'engines/claude-roblox-gallery'))
P={"versao":2,"motor":"roblox-nativo","cenario":"galeria-bairro","duracao_s":4,"fps":60,"atores":[{"personagem":"moletom-azul","lugar":"esquerda","gesto":"observar"},{"personagem":"bob-verde","lugar":"direita","gesto":"respirar"}],"props":[{"modelo":"mesa-globo","lugar":"fundo-centro"}]}
class Tests(unittest.TestCase):
 def test_good(self):self.assertEqual(validate(copy.deepcopy(P)),P)
 def test_unknown_prop(self):
  p=copy.deepcopy(P);p['props'][0]['modelo']='script';self.assertRaises(ValueError,validate,p)
 def test_unknown_location(self):
  p=copy.deepcopy(P);p['props'][0]['lugar']='20,0,0';self.assertRaises(ValueError,validate,p)
 def test_cafe_not_proven(self):
  p=copy.deepcopy(P);p['cenario']='cafe-bairro';self.assertRaises(ValueError,validate,p)
 def test_duplicate(self):
  p=copy.deepcopy(P);p['props']*=2;self.assertRaises(ValueError,validate,p)
 def test_injection(self):
  p=copy.deepcopy(P);p['props'][0]['script']='eval';self.assertRaises(ValueError,validate,p)
 def test_prepare(self):
  files=prepare(P,SOURCE,json.dumps(P).encode());s=files['scene.mjs'].decode()
  self.assertIn('PROPS.desk',s);self.assertIn('PROPS.globe',s);self.assertIn('propsGeometryGate',s);self.assertNotIn('const pivot=',s)
 def test_no_prop(self):
  p=copy.deepcopy(P);p['props']=[];f=prepare(p,SOURCE,json.dumps(p).encode());self.assertNotIn('PROPS.desk',f['scene.mjs'].decode())
