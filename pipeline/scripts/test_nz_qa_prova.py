import tempfile
import subprocess
import unittest
from pathlib import Path
from unittest.mock import patch
import nz_qa_prova as qa

class Gate(unittest.TestCase):
    def test_resultados_e_falhas(self):
        v=dict(width=720,height=1280,avg_frame_rate="30/1",color_range="tv",
               color_primaries="bt709",color_space="bt709",color_transfer="bt709",
               codec_name="h264",pix_fmt="yuv420p")
        with tempfile.TemporaryDirectory() as t:
            path=Path(t)/"prova.mp4";path.write_bytes(b"fixture")
            with patch.object(qa,"probe",return_value=(v,None,9)), patch.object(qa,"cadencia",return_value={"cfr":True}):
                with patch.object(qa,"examinar_quadros",return_value=(270,[],[])):
                    r=qa.revisar_prova(path,270,720)
                    self.assertEqual(r["prova_tecnica"],"SEM_ALERTA_DETECTADO")
                    self.assertFalse(r["publicacao"])
                    self.assertEqual(r["arte"],"PENDENTE")
                    self.assertFalse(r["tem_audio"])
                with patch.object(qa,"examinar_quadros",return_value=(270,list(range(90,270)),[[90,269]])):
                    r=qa.revisar_prova(path,270,720)
                    self.assertEqual(r["prova_tecnica"],"REVISAR")
                    self.assertEqual(r["uniformes_total"],180)
                    self.assertEqual(r["uniformes_intervalos"],[[90,269]])
                    self.assertIn("pausa a revisar (>=750 ms)",r["falhas"])
                with patch.object(qa,"examinar_quadros",return_value=(269,[],[])):
                    r=qa.revisar_prova(path,270,720)
                    self.assertIn("total de quadros decodificados",r["falhas"])
                v["color_transfer"]="unknown"
                with patch.object(qa,"examinar_quadros",return_value=(270,[],[])):
                    self.assertIn("BT.709 limitado",qa.revisar_prova(path,270,720)["falhas"])
    def test_decodificacao_real_com_cor_uniforme_no_final(self):
        with tempfile.TemporaryDirectory() as t:
            path=Path(t)/"fixture.mkv"
            subprocess.run(["ffmpeg","-v","error","-nostdin","-f","lavfi","-i",
                "testsrc2=size=90x160:rate=30:duration=1","-f","lavfi","-i",
                "color=c=sienna:size=90x160:rate=30:duration=1",
                "-filter_complex","[0:v][1:v]concat=n=2:v=1:a=0[v]","-map","[v]","-c:v","ffv1",str(path)],check=True)
            n,u,p=qa.examinar_quadros(path,30)
            self.assertEqual(n,60)
            self.assertEqual(u,list(range(30,60)))
            self.assertEqual(p[-1],[30,59])
    def test_pares(self):
        for pattern in ([0,2],[2,.03]):
            self.assertEqual(qa.pares_suspeitos((pattern*60)[:-1]),[[0,119]])
        for pattern in ([0,0],[1,2],[.1,.2]):
            self.assertEqual(qa.pares_suspeitos(pattern*60),[])
    def test_60fps_duplicado_real(self):
        with tempfile.TemporaryDirectory() as t:
            for source in (30,60):
                path=Path(t)/f"{source}.mkv"
                subprocess.run(["ffmpeg","-v","error","-nostdin","-f","lavfi","-i",
                    f"testsrc2=size=90x160:rate={source}:duration=2","-vf","fps=60","-c:v","ffv1",str(path)],check=True)
                d=[]
                n,_,_=qa.examinar_quadros(path,60,deltas=d)
                self.assertEqual(n,120)
                self.assertEqual(bool(qa.pares_suspeitos(d)),source == 30)
    def test_ranges(self):
        self.assertEqual(qa.ranges([0,1,3,6,7,8]),[[0,1],[3,3],[6,8]])
    def test_argumentos(self):
        for n,w,f in ((0,720,30),(270,480,30),(270,720,24)):
            with self.assertRaises(ValueError):
                qa.revisar_prova("inexistente.mp4",n,w,f)

if __name__=="__main__": unittest.main()
