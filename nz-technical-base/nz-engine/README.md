# NZ Engine v1

Motor de animação 2D **próprio e original** da NZ animações: cenas declarativas
em JSON, render determinístico `frame(t)`, câmera cinematográfica com parallax
multicamada, personagem articulado por juntas com expressões e lipsync,
partículas/atmosfera, luz e sombra, legenda limpa palavra a palavra, áudio
sintetizado com ducking e loudnorm −14 LUFS, e QA automático.

Zero custo: Python + Pillow + NumPy + ffmpeg (ferramentas livres já no ambiente).
Nenhum código, asset, personagem ou texto de terceiros — ver `docs/LICENCAS.md`.

## Uso rápido

```bash
cd ~/workspace/nz-engine
python3 -m nzengine.cli validate examples/mel.json
python3 -m nzengine.cli render examples/mel.json ~/workspace/your_files/nz-engine-prototipo-mel.mp4 --workers 4
python3 -m nzengine.cli contact-sheet examples/mel.json build/sheet.png --step 0.5
python3 -m nzengine.cli cover examples/mel.json build/capa.png --t 1.6
python3 -m nzengine.cli qa examples/mel.json ~/workspace/your_files/nz-engine-prototipo-mel.mp4
python3 -m nzengine.cli frame examples/mel.json 2.2 build/frame.png
python3 tests/test_engine.py
```

## Protótipo

`examples/mel.json` — "Mel de 3.000 anos?!" (7 cenas, 1080×1920, 60 fps,
~29 s): gancho na tumba → Egito antigo → gota microscópica sem água livre →
escudo ácido/antisséptico → selo de cera → prateleira de milênios → CTA.
Gerado por `examples/build_mel_spec.py` a partir das durações reais da
narração pt-BR (`build/narr/lineN_fast.mp3`).

## Estrutura

| Arquivo | Papel |
|---|---|
| `nzengine/spec.py` | spec JSON: validação (regras NZ), timeline, legendas, visemas |
| `nzengine/render.py` | `frame(t)` determinístico, câmera, parallax, partículas, legenda, grade, encode paralelo |
| `nzengine/elements.py` | pintores declarativos (céu, favo, pote, micróbio, tumba, prateleira…) |
| `nzengine/rig.py` | abelha articulada: juntas, poses, expressões, lipsync, follow-through |
| `nzengine/audio.py` | música/SFX sintetizados, ducking, envelope, loudnorm 2 passadas |
| `nzengine/qa.py` | QA automático (cena parada, texto, contato, loudness, fps duplicado…) |
| `nzengine/cli.py` | CLI render/contact-sheet/cover/qa/frame/validate |
| `docs/` | arquitetura, licenças e lições de design combinadas |

Detalhes em `docs/ARQUITETURA.md`.
