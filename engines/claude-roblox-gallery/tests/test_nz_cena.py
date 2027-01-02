import pathlib, tempfile, hashlib, json, unittest, subprocess, sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
CLI=ROOT/'nz_cena.py'
SOURCE=ROOT/'source' if (ROOT/'source').is_dir() else ROOT
EXAMPLE={"versao":1,"motor":"roblox-nativo","cenario":"galeria-bairro","duracao_s":8,"fps":60,"atores":[{"personagem":"moletom-azul","lugar":"esquerda","gesto":"observar"},{"personagem":"bob-verde","lugar":"direita","gesto":"apontar"}]}
class Cena(unittest.TestCase):
 def run_cli(self, data, cmd='validar', alter=False):
  with tempfile.TemporaryDirectory() as d:
   p=pathlib.Path(d); req=p/'request.json'; req.write_text(json.dumps(data),encoding='utf8'); out=p/'out'
   source=SOURCE
   if alter:
    source=p/'source'; source.mkdir()
    for f in SOURCE.glob('*.mjs'): (source/f.name).write_bytes(f.read_bytes())
    if (SOURCE/'cafe-library.json').exists(): (source/'cafe-library.json').write_bytes((SOURCE/'cafe-library.json').read_bytes())
    target=source/('cafe-library.json' if alter=='cafe' else 'scene.mjs');target.write_bytes(target.read_bytes()+b' ')
   args=[sys.executable,str(CLI),cmd,str(req),'--origem',str(source)]
   if cmd=='preparar': args+=['--saida',str(out)]
   r=subprocess.run(args,capture_output=True,text=True)
   files={f.name:f.read_bytes() for f in out.glob('*')} if out.exists() else {}
   return r,files
 def test_prepare_two_rigs_and_native_gallery(self):
  r,f=self.run_cli(EXAMPLE,'preparar'); self.assertEqual(r.returncode,0,r.stderr)
  scene=f['scene.mjs'].decode()
  self.assertIn("makeKid({skin:'#e2a879'",scene); self.assertIn("makeKid({skin:'#b97e58'",scene)
  self.assertIn("block(34,.26,36",scene); self.assertIn("POSES.stand",scene); self.assertIn('boxes:cast.map',scene); self.assertIn('fitLayout()',scene); self.assertIn('overlapRatio',scene)
  self.assertNotIn("AO CONTRÁRIO!",scene); self.assertNotIn("seekGallery",scene)
  self.assertIn('const DURATION=8;',f['prepare.mjs'].decode())
  rec=json.loads(f['recibo.json']); self.assertFalse(rec['renderizado']); self.assertFalse(rec['publicacao']); self.assertEqual(rec['quadros_planejados'],480)
  self.assertEqual(rec['sha256_arquivos']['scene.mjs'],hashlib.sha256(f['scene.mjs']).hexdigest())
  self.assertEqual(f['timeline.mjs'],(SOURCE/'timeline.mjs').read_bytes())
 def test_cafe_existing_stage_and_two_more_variants(self):
  req=dict(EXAMPLE,cenario="cafe-bairro",atores=[{"personagem":"cacheado-ciano","lugar":"esquerda","gesto":"observar"},{"personagem":"coques-rosa","lugar":"direita","gesto":"reacao"}])
  r,f=self.run_cli(req,"preparar");self.assertEqual(r.returncode,0,r.stderr)
  scene=f["scene.mjs"].decode(); self.assertIn("block(18,.26,17",scene);self.assertIn("makeKid({skin:'#f3b986'",scene);self.assertIn("makeKid({skin:'#c98e62'",scene)
  self.assertNotIn("LIMÃO?!",scene); self.assertNotIn("const table=group",scene)
  rec=json.loads(f["recibo.json"]);self.assertIn("cafe-library.json",rec["sha256_fontes"])
 def test_cafe_asset_tampering_blocked(self):
  req=dict(EXAMPLE,cenario="cafe-bairro",atores=[{"personagem":"cacheado-ciano","lugar":"esquerda","gesto":"observar"}])
  r,f=self.run_cli(req,"preparar",alter="cafe");self.assertNotEqual(r.returncode,0);self.assertEqual(f,{})
 def test_gallery_unchanged_when_cafe_added(self):
  r,f=self.run_cli(EXAMPLE,"preparar");self.assertEqual(r.returncode,0,r.stderr);self.assertIn("block(34,.26,36",f["scene.mjs"].decode());self.assertNotIn("block(18,.26,17",f["scene.mjs"].decode())
 def test_deterministic(self):
  a,x=self.run_cli(EXAMPLE,'preparar'); b,y=self.run_cli(EXAMPLE,'preparar')
  self.assertEqual(a.returncode,0,a.stderr); self.assertEqual(b.returncode,0,b.stderr); self.assertEqual(x,y)
 def test_different_choice_changes_composition(self):
  x=json.loads(json.dumps(EXAMPLE)); x['atores'].reverse(); x['atores'][0]['gesto']='reacao'; x['atores'][1]['gesto']='respirar'
  r,a=self.run_cli(EXAMPLE,'preparar'); t,b=self.run_cli(x,'preparar')
  self.assertEqual(r.returncode,0,r.stderr); self.assertEqual(t.returncode,0,t.stderr); self.assertNotEqual(a['scene.mjs'],b['scene.mjs'])
 def test_invalid_values_fail_closed(self):
  for updates in ({'motor':'novo'},{'cenario':'../abc'},{'fps':30},{'duracao_s':True},{'duracao_s':13},{'versao':True},{'arquivo':'https://x'},{'atores':[]},{'atores':[{'personagem':'x','lugar':'esquerda','gesto':'observar'}]},{'atores':[EXAMPLE['atores'][0],EXAMPLE['atores'][0]]},{'atores':[dict(EXAMPLE['atores'][0],script='alert(1)')]}):
   with self.subTest(updates=updates):
    r,f=self.run_cli(dict(EXAMPLE,**updates),'preparar'); self.assertNotEqual(r.returncode,0); self.assertEqual(f,{})
 def test_pinned_source_tamper_blocked(self):
  r,f=self.run_cli(EXAMPLE,'preparar',alter=True); self.assertNotEqual(r.returncode,0); self.assertEqual(f,{})
if __name__=='__main__':unittest.main()
