"""Testes dos scripts PROPRIOS (stdlib). Nao executa nenhuma ferramenta
de terceiro: so logica de alinhamento, ASS, registro CC0 e fallback."""
import sys
import tempfile
import unittest
import wave
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "scripts"))

from align_faster_whisper import alinhar, gerar_ass  # noqa: E402
from registrar_audio_cc0 import validar_entrada  # noqa: E402
from visemes import estatisticas, fallback_amplitude  # noqa: E402


class TestAlinhamento(unittest.TestCase):
    def test_palavra_faltante_interpola(self):
        ouvidas = [
            {"word": " Lumi", "start": 0.0, "end": 0.4, "probability": 0.9},
            {"word": " correu", "start": 0.8, "end": 1.2, "probability": 0.9},
        ]
        palavras, metricas = alinhar("Lumi nao correu", ouvidas)
        self.assertEqual([p["word"] for p in palavras],
                         ["Lumi", "nao", "correu"])
        self.assertTrue(palavras[1]["interpolado"])
        self.assertAlmostEqual(palavras[1]["start"], 0.4)
        self.assertAlmostEqual(metricas["cobertura"], 2 / 3, places=2)

    def test_ass_sem_caixa_e_keyword_amarela(self):
        palavras = [{"word": "Lumi", "start": 0.0, "end": 0.5},
                    {"word": "corre", "start": 0.5, "end": 1.0}]
        ass = gerar_ass(palavras, {"lumi"})
        self.assertIn(",1,2,0,2,", ass)  # BorderStyle=1, Shadow=0
        self.assertIn(r"{\c&H0000FFFF&}Lumi", ass)


class TestRegistroCC0(unittest.TestCase):
    def entrada(self, **kw):
        base = {"arquivo": "a.ogg", "fonte": "Kenney", "autor": "Kenney",
                "url_origem": "https://kenney.nl/assets/impact-sounds",
                "licenca": "CC0-1.0", "data_conferencia": "2026-12-19",
                "sha256": "a" * 64, "status": "aprovado"}
        return {**base, **kw}

    def test_entrada_valida(self):
        self.assertEqual(validar_entrada(self.entrada()), [])

    def test_pixabay_e_sonniss_rejeitados_como_cc0(self):
        for fonte in ("Pixabay", "Sonniss"):
            erros = validar_entrada(self.entrada(fonte=fonte))
            self.assertTrue(any("nao e CC0" in e for e in erros), fonte)

    def test_licenca_errada_rejeitada(self):
        erros = validar_entrada(self.entrada(licenca="CC-BY-4.0"))
        self.assertTrue(erros)


class TestFallbackVisema(unittest.TestCase):
    def test_silencio_vira_x(self):
        with tempfile.TemporaryDirectory() as tmp:
            caminho = Path(tmp) / "silencio.wav"
            with wave.open(str(caminho), "wb") as wav:
                wav.setnchannels(1)
                wav.setsampwidth(2)
                wav.setframerate(16000)
                wav.writeframes(b"\x00\x00" * 16000)
            cues = fallback_amplitude(str(caminho))
            self.assertEqual([c["forma"] for c in cues], ["X"])
            self.assertEqual(estatisticas(cues)["cues"], 1)


if __name__ == "__main__":
    unittest.main()
