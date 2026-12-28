#!/usr/bin/env python3
"""Testes leves do QA NZ (sem render): legenda travada, gate, severidade."""
import json, sys, tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
import nz_qa


def test_legenda_travada_bloqueia():
    F = nz_qa.Findings()
    blocks = [{"start": 0.1, "end": 4.5, "text": "bloco preso demais aqui"}]
    nz_qa.check_captions(blocks, 10.0, [], F)
    assert any(f["severity"] == "ALTO" and f["category"] == "legenda_travada"
               for f in F.items), F.items
    assert F.blocking()


def test_legenda_progressiva_eh_medio():
    F = nz_qa.Findings()
    blocks = [{"start": 0.1, "end": 3.8, "text": "frase longa revelada",
               "progressive": True},
              {"start": 3.9, "end": 4.9, "text": "ok agora"}]
    nz_qa.check_captions(blocks, 5.2, [], F)
    assert not F.blocking(), F.items


def test_load_captions_spec_mel():
    spec = Path.home() / "workspace/nz-engine/examples/mel.json"
    if spec.exists():
        blocks = nz_qa.load_captions(spec)
        assert len(blocks) >= 20
        assert all(b["end"] - b["start"] <= 2.6 for b in blocks)


def test_gate_exit_codes():
    with tempfile.TemporaryDirectory() as d:
        for verdict, code in (("APROVADO", 0), ("REPROVADO", 2),
                              ("PENDENTE-REVISAO-VISUAL", 3)):
            p = Path(d) / "r.json"
            p.write_text(json.dumps({"veredito": verdict, "exit_code": code,
                                     "agendamento": "X"}))
            assert nz_qa.main(["gate", str(p)]) == code


def test_shorts_completo_sem_bloqueio():
    import json as _j
    meta = _j.loads((Path(__file__).parent.parent /
                     "examples/shorts-exemplo.json").read_text())
    # datas do exemplo podem estar no passado no futuro: só MEDIO, sem ALTO
    F = nz_qa.Findings()
    nz_qa.check_shorts(meta, 30.0, 90.0, 60.0, F)
    assert not F.blocking(), F.items


def test_shorts_sem_divulgacao_e_sem_48h_bloqueia():
    meta = {"titulo": "Teste?", "comentario_uma_palavra": "SIM ou NÃO? UMA palavra",
            "divulgacao_ia": {"conteudo_ia": True, "divulgado": False},
            "programado_para": "2099-01-01T20:00:00-03:00"}
    F = nz_qa.Findings()
    nz_qa.check_shorts(meta, 30.0, 90.0, 60.0, F)
    cats = {f["category"] for f in F.blocking()}
    assert "shorts_divulgacao_ia" in cats and "shorts_analise_48h" in cats, F.items


def test_shorts_primeiro_frame_preto_bloqueia():
    F = nz_qa.Findings()
    nz_qa.check_shorts({}, 30.0, 5.0, 60.0, F)
    assert any(f["category"] == "shorts_primeiro_frame" and
               f["severity"] == "ALTO" for f in F.items)


def _pcm_com_pops(sr=16000, dur=10.0, starts=(1.92, 7.92)):
    import numpy as np
    pcm = np.zeros((int(sr * dur), 2), dtype=np.float32)
    t = np.arange(int(sr * 0.45)) / sr
    env = np.minimum(1.0, t / 0.08) ** 1.5 * \
        np.exp(-np.maximum(0.0, t - 0.08) * 14)
    burst = (0.4 * env * np.sin(2 * np.pi * 500 * t)).astype(np.float32)
    for s in starts:
        k = int(s * sr)
        pcm[k:k + len(burst), 0] += burst
        pcm[k:k + len(burst), 1] += burst
    return pcm, sr


def test_cues_sfx_presente_sem_bloqueio():
    cues = Path.home() / "workspace/nz-engine/sfx/examples/" \
        "cue-sheet-exemplo.json"
    pcm, sr = _pcm_com_pops()
    F = nz_qa.Findings()
    m = nz_qa.check_cues(cues, 10.0, pcm, sr, F)
    assert m["total"] == 2
    assert not [f for f in F.blocking()
                if f["category"].startswith("sfx")], F.items
    assert all(c["pico_erro_ms"] < 30 for c in m["cues"])


def test_cues_sfx_ausente_bloqueia():
    import numpy as np
    cues = Path.home() / "workspace/nz-engine/sfx/examples/" \
        "cue-sheet-exemplo.json"
    F = nz_qa.Findings()
    nz_qa.check_cues(cues, 10.0, np.zeros((160000, 2), dtype=np.float32),
                     16000, F)
    assert sum(1 for f in F.blocking()
               if f["category"] == "sfx_ausente") == 2, F.items


def test_cues_pico_declarado_errado_bloqueia():
    import tempfile as _tf
    sheet = {"version": 1, "duration_s": 10.0,
             "manifest": str(Path.home() /
                             "workspace/nz-engine/sfx/manifest.json"),
             "cues": [{"id": "x", "action_time_s": 2.0,
                       "peak_offset_s": 0.30, "gain_db": -8,
                       "source": {"manifest_id": "nz-pop-sintetico"}}]}
    with _tf.TemporaryDirectory() as d:
        p = Path(d) / "cues.json"
        p.write_text(json.dumps(sheet))
        pcm, sr = _pcm_com_pops(starts=(1.70,))
        F = nz_qa.Findings()
        nz_qa.check_cues(p, 10.0, pcm, sr, F)
    assert any(f["category"] == "sfx_pico_divergente" and
               f["severity"] == "ALTO" for f in F.items), F.items


def test_cues_sfx_deslocado_bloqueia():
    cues = Path.home() / "workspace/nz-engine/sfx/examples/" \
        "cue-sheet-exemplo.json"
    # pops 200 ms depois do lugar (picos em 2,20/8,20 em vez de 2,00/8,00)
    pcm, sr = _pcm_com_pops(starts=(2.12, 8.12))
    F = nz_qa.Findings()
    nz_qa.check_cues(cues, 10.0, pcm, sr, F)
    assert any(f["category"] == "sfx_desalinhado_final" and
               f["severity"] == "ALTO" for f in F.items), F.items


if __name__ == "__main__":
    test_legenda_travada_bloqueia()
    test_legenda_progressiva_eh_medio()
    test_load_captions_spec_mel()
    test_gate_exit_codes()
    test_shorts_completo_sem_bloqueio()
    test_shorts_sem_divulgacao_e_sem_48h_bloqueia()
    test_shorts_primeiro_frame_preto_bloqueia()
    test_cues_sfx_presente_sem_bloqueio()
    test_cues_sfx_ausente_bloqueia()
    test_cues_pico_declarado_errado_bloqueia()
    test_cues_sfx_deslocado_bloqueia()
    print("11/11 testes OK")
