import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import nz_acabamento as nz


class AcabamentoTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.srt = self.root / "teste.srt"
        self.srt.write_text("1\n00:00:00,000 --> 00:00:01,000\nA LUZ BRILHA\n", encoding="utf8")
        self.out = self.root / "teste.ass"
        self.keywords = self.root / "destaques.json"

    def destaque(self, word):
        self.keywords.write_text(json.dumps([word]), encoding="utf8")
        nz.ass(self.srt, 1, self.out, self.keywords)
        return self.out.read_text(encoding="utf8")

    def test_palavra_explicita_e_resto_branco(self):
        self.assertIn(r"A {\1c&H22DCFF&}LUZ{\1c&HFFFFFF&} BRILHA", self.destaque("luz"))

    def test_palavra_ausente_ou_parcial(self):
        for word in ("LU", "SOL", "{LUZ}"):
            with self.assertRaises(ValueError):
                self.destaque(word)

    def test_palavra_repetida(self):
        self.srt.write_text("1\n00:00:00,000 --> 00:00:01,000\nLUZ E LUZ\n", encoding="utf8")
        with self.assertRaises(ValueError):
            self.destaque("LUZ")

    def test_compatibilidade_srt_sem_destaques(self):
        nz.ass(self.srt, 1, self.out)
        self.assertIn(r"{\1c&H22DCFF&}BRILHA", self.out.read_text(encoding="utf8"))

    def test_cfr_com_b_frames_fora_da_ordem(self):
        packets = [{"pts_time": str(i/30), "flags": "K_" if i == 0 else "__"} for i in (0,2,1)]
        with patch.object(nz.subprocess, "check_output", return_value=json.dumps({"packets":packets})):
            self.assertEqual(nz.cadencia("teste.mp4",30), {"cfr":True,"gop_segundos":.1})

    def test_rejeita_cadencia_irregular(self):
        packets = [{"pts_time":str(t),"flags":"K_" if t==0 else "__"} for t in (0,.033333,.1)]
        with patch.object(nz.subprocess, "check_output", return_value=json.dumps({"packets":packets})):
            self.assertFalse(nz.cadencia("teste.mp4",30)["cfr"])

    def test_sar_e_rotacao(self):
        self.assertTrue(nz.orientacao_ok({"sample_aspect_ratio":"1:1"}))
        self.assertFalse(nz.orientacao_ok({"sample_aspect_ratio":"4:3"}))
        self.assertFalse(nz.orientacao_ok({"side_data_list":[{"rotation":90}]}))


    def test_silencio(self):
        from loudness import validar_medicao
        med=dict(input_i=-14,input_tp=-2,input_lra=6,input_thresh=-26,target_offset=0)
        validar_medicao(med)
        for valor in (float("-inf"),float("inf"),float("nan")):
            with self.assertRaisesRegex(ValueError,"mixagem"):
                validar_medicao(med | {"input_i":valor})

    def test_aac_apto(self):
        a=dict(codec_name="aac",sample_rate="48000",channels=2,start_time="0",duration="28")
        with patch.object(nz,"medir",return_value={"input_i":-14.47,"input_tp":-1.25}):
            self.assertTrue(nz.aac_apto("gato.mp4",a,28))
            for x in [{"channels":1},{"codec_name":"mp3"},{"sample_rate":"44100"},{"start_time":"0.2"},{"duration":"27"}]:
                self.assertFalse(nz.aac_apto("gato.mp4",a|x,28))
        for lu,tp in [(-14,-.99),(-15,-3),(-14,float("-inf"))]:
            with patch.object(nz,"medir",return_value={"input_i":lu,"input_tp":tp}):
                self.assertFalse(nz.aac_apto("gato.mp4",a,28))

    def test_srgb(self):
        v=dict(color_space="bt709",color_transfer="iec61966-2-1",color_primaries="bt709",color_range="tv")
        self.assertIn("zscale",nz.conversao_srgb(v))
        self.assertEqual(nz.conversao_srgb(v|{"color_transfer":"bt709"}),"")
        with self.assertRaises(ValueError):
            nz.conversao_srgb(v|{"color_range":None})

    def test_mudo_nao_aceita_mix(self):
        with patch.object(nz.sys,"argv",["nz","x.mp4","--prova-muda","--mix","x.wav","--estilo","x","--perfil","3d","--saida","x"]),patch.object(nz.sys,"stderr"):
            with self.assertRaises(SystemExit) as erro:
                nz.main()
            self.assertEqual(erro.exception.code,2)

    def test_dimensoes(self):
        self.assertEqual(nz.dimensoes("vertical"),(1080,1920))
        self.assertEqual(nz.dimensoes("horizontal"),(1920,1080))
        self.assertEqual(nz.dimensoes("horizontal",720),(1280,720))
        with self.assertRaises(ValueError):
            nz.dimensoes("quadrado")

    def test_legenda_horizontal(self):
        nz.ass(self.srt,1,self.out,formato="horizontal")
        ass=self.out.read_text(encoding="utf8")
        self.assertIn("PlayResX: 1920\nPlayResY: 1080",ass)
        self.assertIn(",78,78,108,1",ass)

    def test_sem_esticar(self):
        for formato,w,h in (("horizontal",1080,1920),("vertical",1920,1080)):
            with patch.object(nz,"probe",return_value=({"width":w,"height":h},None,1)):
                with self.assertRaisesRegex(ValueError,"composição"):
                    nz.finaliza("x",None,None,None,"geral",self.root,self.root,formato=formato)

    def test_proxy_horizontal(self):
        self.assertFalse(self.proxy(video={"width":1280,"height":720},formato="horizontal"))
        self.assertTrue(self.proxy(formato="horizontal"))

    def proxy(self, video=None, audio=None, formato="vertical"):
        v=dict(width=720,height=1280,codec_name="h264",profile="High",pix_fmt="yuv420p",
               sample_aspect_ratio="1:1",color_range="tv",color_space="bt709",color_transfer="bt709",
               color_primaries="bt709",avg_frame_rate="30/1",nb_frames="90",duration="3",start_time="0")
        a=dict(codec_name="aac",channels=2,sample_rate="48000",duration="3",start_time="0")
        with patch.object(nz,"probe",return_value=(v | (video or {}),a | (audio or {}),3)), \
             patch.object(nz,"cadencia",return_value={"cfr":True,"gop_segundos":2}):
            return nz.validar_proxy("celular.mp4",v,90,formato)["falhas"]

    def test_proxy_valido(self):
        self.assertEqual(self.proxy(),[])

    def test_proxy_quadro_perdido_e_fps(self):
        for change in ({"nb_frames":"89"},{"avg_frame_rate":"60/1"},{"duration":"2.96"}):
            self.assertTrue(self.proxy(video=change))

    def test_proxy_audio(self):
        for change in ({"channels":1},{"start_time":"0.1"},{"duration":"2.8"}):
            self.assertTrue(self.proxy(audio=change))

    def test_proxy_cor_e_geometria(self):
        for change in ({"color_range":"pc"},{"width":540},{"color_space":"bt470bg"},{"tags":{"rotate":"90"}}):
            self.assertTrue(self.proxy(video=change))


if __name__ == "__main__":
    unittest.main()
