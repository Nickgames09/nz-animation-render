# Roteiro NZ — 2026-12-29 9h "Se seu pé dorme, não é falta de sangue!"

Formato SE_VOCE 25–35s, modelo corpo-por-dentro pixel-art
(talescavalcanti/reel-corpo-por-dentro, MIT, commit
02c6325cbee8c7df178236d42eb2fa599a69aa57 — motor/base via GitHub Actions
Nickgames09/nz-animation-render, identidade NZ por cima: paleta teal/âmbar,
pé/nervo/rótulos próprios, zero sangue, rótulos curtos e grandes).
Duração: voz 26,95s (lead 0,12 + falas + gaps 0,28 + tail 0,8); render
bruto 28s / 1680 quadros a 60fps (config dur=28 no workflow).

## Beats (7 microcenas, progresso contável: sinais 0 → 10 → 50 → 100)

| # | Tempo | Visual (tema.js) | Fala (Voz C speed 110) |
|---|-------|------------------|------------------------|
| 1 | 0,0–3,3s | Frame 1: outra perna sentada sobre o pé, estrelinhas de formigamento já girando nos dedos, rótulo "PÉ DORMENTE" | "Se você senta no pé, ele dorme de verdade?" |
| 2 | 3,3–6,1s | Mergulho pra dentro: nervo horizontal em segmentos, rótulo "NÃO É O SANGUE" | "Calma: não é o sangue do pé que acabou." |
| 3 | 6,1–10,5s | Nervo estrangulado no meio; pulsos âmbar param antes do aperto, rótulo "NERVO APERTADO" | "Você apertou um nervo, e ele parou de mandar sinais." |
| 4 | 10,5–13,6s | Depois do aperto o nervo apaga (cinza, sem pulsos), rótulo "SEM SINAL" | "Sem sinal, seu cérebro acha que o pé sumiu." |
| 5 | 13,6–17,9s | Aperto solta (q860–1020), HUD SOLTOU → SINAIS 10/50, rótulo "NERVO ACORDANDO" | "Quando você levanta, o nervo acorda todo bagunçado." |
| 6 | 17,9–22,5s | Payoff (~70–80%): pulsos confusos por todo o nervo, HUD SINAIS 100, volta pra fora com a perna levantada e formigamento grande, rótulos "SINAIS CONFUSOS"/"FORMIGAMENTO", HUD "PÉ ACORDADO" | "Esses sinais confusos viram o formigamento. É o pé acordando!" |
| 7 | 22,5–26,2s | Mesmo pé do frame 1, agora acordado formigando, rótulo "FORMIGA OU DORME" | "E você: FORMIGA ou DORME? Comenta aí!" |

Gancho: pé já apertado/formigando no frame 1 + "você" em ~0,5s. Escalada em
2 etapas: nervo apertado sem sinal → solta e dispara bagunçado. Fecho
conecta com a abertura (mesmo pé/dedos) e pede uma palavra: FORMIGA x DORME.

Precisão: a fala diz "não é o sangue do pé que acabou" (não é a circulação
do pé cortada); a compressão também aperta os vasinhos que alimentam o
nervo — registrado em fontes.md, sem promessa médica nem diagnóstico.
Formigamento persistente/recorrente é outro assunto (fora do vídeo).

## Voz e legenda

- Voz C: sistema pt-BR avocado_v2:vdc_2561, speed 110, frase a frase
  (gen_voz.py, método dos slots recentes), highpass 70Hz, 48kHz mono.
  Arquivos em voz/l1–l7.wav (+ mp3 de origem).
- Legenda limpa: blocos de 3–5 palavras, branco bold, palavra-chave amarela,
  sem caixa, sem barra no topo. voz/captions.json (16 blocos) +
  voz/legenda.ass + voz/timings.json.
- Palavras-chave: pé / sangue / nervo / sumiu / acorda / formigamento /
  FORMIGA.

## Critérios de QA do bruto (antes de finalizar)

- Sem barra de progresso no topo (HUD é só texto: SOLTOU/SINAIS/PÉ ACORDADO).
- Zero sangue, zero ferida/curativo/cicatriz/célula de defesa (fases
  desativadas no tema.js, correções do QA fix2 de 2026-12-27).
- Anatomia conectada em crop por microcena: dedos presos ao pé, perna de
  cima em contato com o dorso, tornozelo ligado, sombra de contato, nervo
  contínuo sem vão (estrangulado ≠ cortado).
- Rótulos legíveis apontando pro elemento certo; aperto abre de verdade;
  pulsos mudam (parados → bagunçados); estado final ≠ inicial.
- Depois: finalizar com voz+legenda, QA NZ completo (nz_qa.py + folhas +
  crops + proxy 720p), só então entregar (agendamento é central).
