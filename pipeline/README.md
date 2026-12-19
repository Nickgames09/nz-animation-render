# NZ pipeline — teste de voz/legenda/visema (2026-12-19)

Compara **Kokoro x Piper x Qwen3-TTS** falando os **mesmos dois roteiros**
(Lumi suspense + curiosidade do polvo), e já entrega o resto da cadeia:
**faster-whisper** (word timestamps alinhados ao roteiro + legenda `.ass`
limpa NZ), **Rhubarb** (visemas A–H/X) e **loudness -14 LUFS**, com
relatório QA comparativo. Tudo roda **só no GitHub Actions** da conta do
Nicolas — nenhum código de terceiro é executado localmente, nenhum asset
de áudio é baixado (ver `AUDIO-CC0.md`) e licenças estão auditadas em
`AUDITORIA-LICENCAS.md`.

## Como rodar (Actions)

1. Copiar a pasta `pipeline/` para o repo `nz-animation-render`.
2. Mover `pipeline/.github/workflows/nz-pipeline-tts-test.yml` para
   `.github/workflows/` na raiz do repo (o GitHub só enxerga workflow lá).
3. Actions → **NZ pipeline TTS test** → *Run workflow*. Inputs:
   `package_path` (default `pipeline`; use `.` se o conteúdo for para a
   raiz), `include_qwen` (default ligado), `kokoro_voice` (`pf_dora`),
   `qwen_speaker` (`Serena`), `whisper_model` (`small`).
4. Baixar o artefato **`nz-pipeline-amostras-<run>`** (expira em 14 dias;
   artefatos por engine expiram em 7). O resumo do run também mostra a
   tabela QA.

Jobs: `kokoro`, `piper` e `qwen` rodam em paralelo e isolados (deps e
licenças diferentes); `analise` baixa as amostras e roda
loudness → alinhamento → visemas → QA. O job Qwen é `continue-on-error`:
CPU de runner pode ser lenta demais para o 0.6B e isso não derruba o teste
— se ele falhar/estourar, a decisão sobre Qwen vai para o notebook RTX.

## O que sai no artefato

```
out/
  tts/nz-tts-kokoro/  lumi__kokoro-pf_dora.wav, lumi__kokoro-pm_alex.wav,
                      curiosidade__kokoro-pf_dora.wav (+ .manifest.json)
  tts/nz-tts-piper/   lumi__piper-pt_BR-faber-medium.wav, curiosidade__...
  tts/nz-tts-qwen/    lumi__qwen3-serena.wav, curiosidade__... (se rodar)
  analise/            <amostra>_norm.wav (-14 LUFS), <amostra>_16k.wav,
                      <amostra>.words.json, <amostra>.ass,
                      <amostra>.visemes.json, <amostra>.loudness.json
  qa-report.md/json   tabela comparativa + folha de nota manual
```

Cada `.manifest.json` registra engine, voz, licença, hash do roteiro,
tempo de síntese, duração e `sha256` do WAV — dá para reproduzir e auditar
qualquer amostra depois.

## Comandos (dentro do runner / referência)

```bash
# Síntese (um script próprio por engine; Piper sempre via CLI subprocesso)
python scripts/synth_kokoro.py --model .cache-models/kokoro/kokoro-v1.0.onnx \
  --voices .cache-models/kokoro/voices-v1.0.bin --out out/kokoro \
  --voz pf_dora --roteiros roteiros/lumi.txt roteiros/curiosidade.txt
python scripts/synth_piper.py --voz pt_BR-faber-medium \
  --data-dir .cache-models/piper --out out/piper \
  --roteiros roteiros/lumi.txt roteiros/curiosidade.txt
python scripts/synth_qwen.py --speaker Serena --out out/qwen \
  --roteiros roteiros/lumi.txt roteiros/curiosidade.txt

# Análise completa + QA
python scripts/analisar_todos.py --entrada out/tts --roteiros roteiros \
  --out out/analise --rhubarb "$RHUBARB_BIN" --whisper-modelo small
python scripts/qa_report.py --entrada out/tts --analise out/analise --out out

# Validação do pacote e registro CC0 (stdlib, pode rodar em qualquer lugar)
python scripts/validar_pacote.py
python scripts/registrar_audio_cc0.py --check audio-cc0/registro.json
python -m unittest discover -s tests -v
```

## QA — como decidir o vencedor

Automático (`qa-report.md`): duração, tempo de síntese, cobertura de
palavras e WER aproximado contra o roteiro (proxy de pronúncia), LUFS
antes→depois, fonte/contagem de visemas. Alertas: cobertura < 0,85,
WER > 0,25, loudness fora de -14 ±0,5, visema em fallback.

Manual (ouvir cada WAV, nota 1–5 na folha do relatório): sotaque pt-BR de
verdade (não pt-PT/estrangeiro), prosódia e pausas nas vírgulas/pergunta,
nomes e números ("Lumi", "três corações", "ABRE ou TRANCA?"), artefatos
(metálico, cliques, respiração estranha) e a pergunta final: **usaria essa
voz no canal amanhã?** Critério NZ: voz que soa simples/robótica reprova
mesmo se for a mais rápida. Comparar também a legenda `.ass` sobre um
frame 1080×1920 (limpa, sem caixa, terço inferior) e os visemas numa cena
da Lumi (boca fecha no "m/b/p"? abre demais nas vogais?).

## Riscos e limites conhecidos

- **Kokoro pt-BR nota D upstream**: pode soar pior que o esperado; G2P via
  espeak-ng pode errar nomes — anotar a palavra, não só a nota.
- **Piper GPL-3.0**: só CLI/subprocesso, nunca importar/linkar; voz faber
  é dataset CC0, mas confirmar o `MODEL_CARD` (cadeia de fine-tune) antes
  de virar voz oficial.
- **Qwen sem pt-BR garantido** e pesado em CPU: sotaque e tempo são os
  riscos; pacote `qwen-tts` parado e com pins antigos de transformers.
- **faster-whisper**: timestamps aproximados; palavra interpolada vem
  marcada no JSON. Se `small` falhar, testar `medium` (mais lento).
- **Rhubarb `phonetic`** é básico para não-inglês: visema pode atrasar ou
  trocar forma; fallback por amplitude é só rede de segurança.
- **Actions**: repo público tem minutos generosos, privado consome cota;
  modelos baixam na 1ª vez e ficam em cache (Kokoro ~340 MB, Piper ~63 MB,
  Whisper `small` ~500 MB, Qwen ~2–3 GB). Artefatos expiram — baixar e
  guardar o vencedor fora do Actions.
- **Áudio CC0**: nenhum arquivo neste pacote. Fontes/registro em
  `AUDIO-CC0.md`; Pixabay e Sonniss **não** são CC0.

## Estrutura

```
pipeline/
  .github/workflows/nz-pipeline-tts-test.yml
  roteiros/        lumi.txt, curiosidade.txt (originais, ~30s cada)
  scripts/         síntese, alinhamento, visemas, loudness, QA, registro
  requirements/    um arquivo por job (versões fixadas)
  audio-cc0/       registro.json (vazio) + exemplo rejeitado pelo validador
  tests/           testes stdlib dos scripts próprios
  README.md, AUDITORIA-LICENCAS.md, AUDIO-CC0.md
```
