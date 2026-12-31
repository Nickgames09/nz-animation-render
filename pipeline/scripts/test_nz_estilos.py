import subprocess
import numpy as np
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import nz_acabamento as nz

class Estilos(unittest.TestCase):
    def test_catalogo(self):
        path=Path(__file__).resolve().parents[2]/"docs/NZ-STYLE-TEMPLATES.json"
        ids=[x["id"] for x in json.loads(path.read_text())["estilos"]]
        self.assertEqual(len(ids),83)
        self.assertEqual(set(ids),set(nz.PERFIL_ESTILO))
        for key in ids:
            with self.subTest(estilo=key):
                self.assertIn(nz.perfil_catalogo(key),nz.PERFIS)
        self.assertEqual(nz.perfil_catalogo("reel-skills-pixel-16bit"),"pixel")
        self.assertEqual(nz.perfil_catalogo("reel-skills-claymation"),"massinha")
        with self.assertRaises(ValueError):
            nz.perfil_catalogo("fora-do-catalogo")

    def test_deriva(self):
        pts=[i/60+min(i,12)*.0005 for i in range(13)]
        packets=[{"pts_time":p,"flags":"K" if i==0 else ""} for i,p in enumerate(pts)]
        with patch.object(nz.subprocess,"check_output",return_value=json.dumps({"packets":packets})):
            self.assertFalse(nz.cadencia("x",60)["cfr"])

    def render(self,line,a="00:00:00,000",b="00:00:01,000",word=None):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)
            (path/"in.srt").write_text(f"1\n{a} --> {b}\n{line}\n")
            if word:
                (path/"keys").write_text(json.dumps([word]))
            nz.ass(path/"in.srt",9,path/"out.ass",path/"keys" if word else None,fps=60)
            return (path/"out.ass").read_text().split("Dialogue: ")[1]

    def test_quebra(self):
        line=self.render("O BONDINHO CHEGOU AO MIRANTE",word="chegou")
        self.assertEqual(line.count(r"\N"),1)
        self.assertIn(r"{\1c&H22DCFF&}CHEGOU",line)
        self.assertNotIn(r"\N",self.render("NO COPO"))

    def test_tempo(self):
        self.assertIn("0:00:06.86,",self.render("CAIU","00:00:06,867","00:00:07,000"))
        with self.assertRaises(ValueError):
            self.render("INVISÍVEL","00:00:00,001","00:00:00,002")
    def test_preservar_limites(self):
        for line in ["W"*28,"A\nB\nC","{teste}","A\\N"]:
            with self.assertRaises(ValueError):
                self.render(line)

    def test_quadros_com_libass(self):
        for fmt in ('vertical','horizontal'):
         for fps in (30,60):
          with tempfile.TemporaryDirectory() as folder:
           d=Path(folder)
           (d/'in.srt').write_text('1\n00:00:00,067 --> 00:00:00,167\nO BONDINHO CHEGOU AO MIRANTE\n')
           nz.ass(d/'in.srt',1,d/'legenda.ass',formato=fmt,fps=fps)
           w,h=nz.dimensoes(fmt)
           out=subprocess.check_output(['ffmpeg','-v','error','-f','lavfi','-i',f'color=black:s={w}x{h}:r={fps}:d=0.22','-vf','ass=legenda.ass,format=gray','-f','rawvideo','-'],cwd=d)
           arr=np.frombuffer(out,np.uint8).reshape(-1,h,w)
           t,y,x=np.where(arr>100)

           self.assertEqual((t.min(),t.max()),(fps//15,fps//6-1))
           self.assertTrue(x.min()>65 and x.max()<w-65)
           self.assertTrue(y.min()>70 and y.max()<h-75)
