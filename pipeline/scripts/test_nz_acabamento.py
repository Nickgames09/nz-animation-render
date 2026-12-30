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


if __name__ == "__main__":
    unittest.main()
