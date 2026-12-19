# Auditoria de licenças/CLI/modelos pt-BR — pipeline NZ (2026-12-19)

Conferido na web em 2026-12-19 a partir da pesquisa
`pesquisa-videos-ia-ferramentas-2026-12-19.md`. Não é parecer jurídico:
reconfira a licença na página oficial **no dia do download** e guarde o
hash/versão que o workflow registra nos artefatos. Regras NZ aplicadas:
zero custo, uso comercial permitido, nada de terceiro executado localmente
(só GitHub Actions na conta do Nicolas), nenhum asset sem licença conferida.

## Resumo executivo

| Ferramenta | Código | Pesos/voz | pt-BR | Comercial? | Onde roda |
|---|---|---|---|---|---|
| Kokoro-82M via kokoro-onnx | wrapper MIT | Apache-2.0 | `pf_dora`, `pm_alex`, `pm_santa` (nota D upstream) | Sim | Actions CPU |
| Piper (`piper-tts`) | **GPL-3.0** | voz `pt_BR-faber-medium`: dataset **CC0** | sim, voz masculina única no teste | Sim, com fronteira de subprocesso | Actions CPU |
| Qwen3-TTS 0.6B CustomVoice | Apache-2.0 | Apache-2.0 | "Portuguese" (pt-BR **não** garantido) | Sim | Actions CPU (lento) / notebook GPU |
| faster-whisper `small` int8 | MIT | pesos Whisper MIT | `language="pt"` | Sim | Actions CPU |
| Rhubarb Lip Sync 1.14.0 | MIT (+ deps BSD/MIT) | modelo inglês BSD | recognizer `phonetic` (básico p/ não-inglês) | Sim; cues geradas são do usuário | Actions CPU |
| FFmpeg (loudnorm) | LGPL/GPL conforme build | — | — | Sim como subprocesso; não redistribuir binário | Actions |
| espeak-ng (G2P Kokoro) | GPL-3.0 | dados GPL | voz `pt-br` | Sim como ferramenta/subprocesso; não embutir | Actions (apt) |

## Detalhe por ferramenta

### Kokoro-82M / kokoro-onnx 0.6.1
- Pesos Apache-2.0; wrapper `kokoro-onnx` MIT. Arquivos do teste:
  `kokoro-v1.0.onnx` (~310 MB) + `voices-v1.0.bin` (~27 MB) do release
  `model-files-v1.0` do wrapper — o workflow baixa e registra `sha256`.
- Vozes pt-BR são só 3 e com nota de qualidade **D** na tabela upstream:
  exatamente o que o teste precisa ouvir antes de adotar. `pf_dora` é a
  principal; `pm_alex` entra como extra no roteiro Lumi; `pm_santa` é opção
  do workflow.
- G2P pt-BR passa por espeak-ng (via misaki/phonemizer): o runner instala
  `espeak-ng` via apt. Erro de pronúncia pode vir do G2P, não do modelo —
  anotar no QA qual palavra saiu errada.
- API usada (script próprio): `Kokoro(model, voices).create(texto,
  voice=..., speed=..., lang="pt-br")` → WAV PCM16 24 kHz.
- Fontes: https://pypi.org/project/kokoro-onnx/ ·
  https://github.com/hexgrad/kokoro

### Piper / piper-tts 1.8.0 — atenção à fronteira GPL
- O projeto original (rhasspy/piper, MIT) foi arquivado; o atual
  OHF-Voice/piper1-gpl e o pacote `piper-tts` são **GPL-3.0**. Por isso o
  script próprio chama a CLI como **subprocesso** e nunca importa a
  biblioteca: o áudio gerado pode ir ao canal comercial, mas não devemos
  linkar/embutir o engine em código fechado nem redistribuir o binário sem
  cumprir a GPL.
- A licença da **voz** vem do dataset: `pt_BR-faber-medium` está na lista de
  uso comercial do projeto com dataset **CC0** (OHF Voice datasets).
  Ressalva: algumas fontes notam que a voz foi fine-tuned a partir de uma
  base inglesa (lessac/Hi-Fi TTS, CC BY 4.0). Antes de virar voz oficial do
  canal, salvar o `MODEL_CARD` da voz baixada e confirmar a cadeia inteira;
  se restar dúvida, Kokoro/Qwen (Apache) são o caminho limpo.
- CLI: `python -m piper_tts.download_voices pt_BR-faber-medium` (módulo
  antigo: `piper.download_voices`) e síntese
  `python -m piper_tts -m pt_BR-faber-medium -f saida.wav -- "texto"`.
  O script tenta os dois nomes de módulo. Saída WAV 22,05 kHz.
- Fontes: https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md ·
  https://raw.githubusercontent.com/OHF-Voice/piper1-gpl/main/docs/CLI.md

### Qwen3-TTS 0.6B CustomVoice / qwen-tts 0.1.1
- Código e pesos Apache-2.0. Suporta 10 idiomas incluindo **Portuguese**,
  mas nenhum dos 9 speakers preset é nativo pt-BR e o upstream recomenda o
  idioma nativo de cada speaker: sotaque (pt-PT ou estrangeiro) é o risco
  nº 1 e item explícito do QA auditivo.
- Usamos só o **CustomVoice** (speakers preset). O modelo **Base**
  (clonagem de voz a partir de áudio) fica fora do teste: clonar voz de
  pessoa real exige consentimento e não é necessário para a NZ.
- O 0.6B CustomVoice **não** aceita instrução de estilo (só o 1.7B); o
  script não passa `instruct`. API: `Qwen3TTSModel.from_pretrained(
  "Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice")` +
  `generate_custom_voice(text, language="Portuguese", speaker=...)`.
- Risco operacional: pacote parado desde fev/2026, fixa
  `transformers==4.57.3`; em CPU de runner (sem GPU) pode ser muito lento —
  job é `continue-on-error` com timeout de 90 min e pode ser desligado no
  input. Se a qualidade vencer, o lugar dele é o notebook RTX, não o Actions.
- Fontes: https://github.com/QwenLM/Qwen3-TTS · https://pypi.org/project/qwen-tts/

### faster-whisper 1.2.1 (word timestamps)
- MIT (código e CTranslate2); pesos Whisper MIT (um card no HF cita
  Apache-2.0 — divergência inofensiva, ambas permissivas; registrar a
  versão usada). Sem CLI oficial: API Python própria no script.
- Uso NZ: **alinhar o roteiro conhecido**, não transcrever do zero.
  `transcribe(language="pt", word_timestamps=True, vad_filter=False,
  condition_on_previous_text=False)` com modelo `small` int8 em CPU.
  Timestamps de palavra são aproximados (±50–150 ms típico): o QA mede
  cobertura/WER contra o roteiro e marca palavras interpoladas.
- O modelo baixa do Hugging Face na primeira execução e fica em cache do
  Actions. `medium` é opção se `small` dessincronizar.
- Fonte: https://github.com/SYSTRAN/faster-whisper?ref=hackernoon.com

### Rhubarb Lip Sync 1.14.0 (visemas)
- MIT; dependências permissivas (BSD/MIT/Boost); o próprio LICENSE diz que
  os dados de lip-sync gerados pertencem a quem gerou.
- PocketSphinx (default) é só inglês: para pt-BR usar `-r phonetic`
  (reconhece sons/sílabas, menos preciso) + `--dialogFile roteiro.txt` +
  `--extendedShapes GHX` → cues A–H/X em JSON. A pasta `res/` precisa
  ficar ao lado do binário (o workflow não move o binário sozinho).
- Se o Rhubarb falhar, `scripts/visemes.py` gera fallback próprio por
  amplitude (X/A/B/C/D) e marca `fonte: fallback-amplitude` — nunca
  silencioso, e o QA sinaliza. Fallback não tem fonema: serve só para não
  travar o teste.
- Fontes: https://github.com/DanielSWolf/rhubarb-lip-sync ·
  https://github.com/DanielSWolf/rhubarb-lip-sync/blob/master/LICENSE.md

### Excluídos de propósito (não usar)
- XTTS-v2 e F5-TTS: pesos não-comerciais. Wav2Lip: não-comercial.
  MusicGen/AudioGen: CC-BY-NC. Qualquer voz Piper fora da lista de uso
  comercial (ex.: lessac) sem auditar a cadeia do dataset.
