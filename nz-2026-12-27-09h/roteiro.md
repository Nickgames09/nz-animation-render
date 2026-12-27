# Roteiro NZ — 2026-12-27 9h "Estalar os dedos dá artrose?"

Formato SE_VOCE 25–35s, modelo corpo-por-dentro pixel-art
(talescavalcanti/reel-corpo-por-dentro, MIT, commit
02c6325cbee8c7df178236d42eb2fa599a69aa57 — motor/base, identidade NZ por cima:
paleta teal/âmbar, cenário e rótulos próprios, menos sangue = zero sangue,
rótulos curtos e grandes). Tema aprovado pelo Nicolas em 2026-12-26.
Duração: voz 28,37s (lead 0,12 + falas + gaps 0,28 + tail 0,8); render bruto
29s / 1740 quadros a 60fps (config dur=29 no workflow).

## Beats (7 microcenas, progresso contável: bolha + anos/estalos)

| # | Tempo | Visual (tema.js) | Fala (Voz C speed 110) |
|---|-------|------------------|------------------------|
| 1 | 0,0–3,6s | Frame 1: outra mão pinçando e dobrando o dedo, explosão âmbar do crec na junta, rótulo "ESTALOU!" | "Se você estala os dedos, vai ter artrose?" |
| 2 | 3,6–6,9s | Mergulho pra dentro: cápsula da junta, dois ossos com cartilagem teal, rótulo "NÃO É O OSSO" | "Calma: esse estalo não é o osso quebrando." |
| 3 | 6,9–11,6s | Líquido sinovial entre os ossos; bolha de gás nasce e cresce (quadros 420–700), rótulos "JUNTA DO DEDO" / "LÍQUIDO DA JUNTA" / "BOLHA DE GÁS" | "Dentro da junta, o líquido forma uma bolha de gás de repente." |
| 4 | 11,6–14,9s | Onda âmbar do som a partir da bolha (quadros 690–790), rótulo "CREC!" | "É essa bolha nascendo que faz o som: crec!" |
| 5 | 14,9–20,2s | Anos passando no HUD (ANO 1 → 10 → 25 → 50), bolha pulsando a cada estalo, rótulos "SÓ UMA MÃO" / "2X POR DIA" / "36.500 ESTALOS" | "Um médico estalou só uma mão por cinquenta anos, duas vezes ao dia." |
| 6 | 20,2–24,8s | Payoff (~71%): câmera abre, junta íntegra, rótulos "ZERO ARTROSE" / "MÃOS IGUAIS", HUD "50 ANOS DEPOIS" | "Zero artrose nas duas mãos. Estudos maiores não acharam ligação." |
| 7 | 24,8–28,4s | Volta pra fora: mão estalando de novo como no frame 1, rótulo "ESTALA OU NÃO?" | "E você: ESTALA ou NÃO? Comenta aí!" |

Gancho: mão já estalando no frame 1 + "você" em ~0,5s. Escalada em 2 etapas:
bolha de gás → estudo de 50 anos. Fecho conecta com a abertura (mesma mão,
mesmo crec) e pede uma palavra: ESTALA x NÃO.

Nota de precisão: o artigo do Unger (1998) documenta 50 anos e ≥36.500
estalos; "60 anos" é a versão popular posterior. O vídeo usa o número
documentado (50 anos / 36.500). Sem promessa médica exagerada: a fala diz
"não acharam ligação" / "não há evidência", nunca "é 100% inofensivo"
(ver fontes.md, ressalva de inchaço/força de pegada de 1990 — fora do vídeo
por espaço, registrada aqui).

## Voz e legenda

- Voz C: sistema pt-BR avocado_v2:vdc_2561, speed 110, frase a frase
  (gen_voz.py, método do espirro de 2026-12-26), highpass 70Hz, 48kHz mono,
  sem atempo/saturação. Arquivos em voz/l1–l7.wav (+ mp3 de origem).
- Legenda limpa: blocos de 3–5 palavras, branco bold, palavra-chave amarela,
  sem caixa, sem barra de progresso no topo. voz/captions.json (17 blocos,
  timestamps derivados das durações reais) + voz/legenda.ass + voz/timings.json.
- Palavras-chave: artrose / estalo / bolha / crec / cinquenta / Zero / ESTALA.

## Critérios de QA do bruto (antes de finalizar/agendar)

- Sem barra de progresso no topo (HUD é só texto: ANO 1/10/25/50).
- Zero sangue e nenhuma célula de defesa/ferida na tela (fases desativadas no
  tema.js — conferir nas folhas de contato; se o motor forçar algum visual de
  ferida, corrigir o tema e re-renderizar, não agendar).
- Anatomia conectada em crop: dedos da outra mão presos à manga, pinça em
  contato com o dedo, ossos/cartilagem/bolha sem vão nem flutuação.
- Rótulos legíveis e apontando pro elemento certo; bolha cresce de verdade;
  contador de anos muda; estado final ≠ inicial.
- Depois do QA do bruto: finalizar com voz+legenda (ver README-entrega.md),
  QA NZ completo no arquivo final, só então agendar nos 4 canais às 9h.
