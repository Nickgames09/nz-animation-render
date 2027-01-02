# Roteiro NZ — 2027-01-02 17h "Se você arrepiar, seu corpo está tentando te esquentar (e te deixar maior)"

Formato SE_VOCE corporal 25–35s, estilo corpo-por-dentro pixel-art
(talescavalcanti/reel-corpo-por-dentro, MIT, commit
02c6325cbee8c7df178236d42eb2fa599a69aa57 — motor original via GitHub
Actions Nickgames09/nz-animation-render, identidade NZ por cima: paleta
teal/âmbar, braço/folículos/músculo próprios, zero sangue, rótulos
grandes). Voz oficial avocado_v2:vdc_2561_pt_br speed 105, 32,57s;
render bruto 33s/1980 quadros a 60fps, 1080x1920.

Mecânicas aprovadas (grade 2027-01-02): número/prova no frame 1
("MILHÕES DE PELOS" + braço já arrepiado), "você" em ~0,4s, escalada em
2 etapas (frio esquenta/parece maior → música aperta o mesmo botão),
lista numerada no HUD (1 FRIO / 2 PUXA / 3 SOBE), checklist final
fotografável ("FRIO PUXA SOBE"), CTA de palavra única: ARREPIO.

## Beats (7 microcenas, progresso contável: contração 0,22 → 1 → 0,55 → 1)

| # | Tempo | Visual (tema.js) | Fala |
|---|-------|------------------|------|
| 1 | 0,0–4,5s | Frame 1: antebraço já arrepiado, vento frio + flocos, rótulo "MILHÕES DE PELOS" | "Se você arrepiar, milhões de pelinhos levantam juntos!" |
| 2 | 4,7–8,9s | Mergulho: corte de pele, 5 folículos + músculo eretor diagonal, rótulo "MÚSCULO NA PELE" | "Cada pelo tem um músculo minúsculo escondido na pele." |
| 3 | 9,0–12,6s | Músculo engrossa/contrai, pelo levanta, montinho sobe, HUD 1 FRIO→2 PUXA→3 SOBE, rótulos "PUXA O PELO"/"AR PRESO AQUI" | "No frio, ele puxa o pelo pra prender ar quentinho." |
| 4 | 12,8–17,0s | Pelos todos em pé, ar preso entre eles, rótulo "PARECE MAIOR" | "Nos bichos peludos, isso esquenta e ainda parece maior!" |
| 5 | 17,1–21,2s | Contração relaxa um pouco, câmera pan, rótulo "HERANÇA ANTIGA" | "Em você, quase não esquenta: é herança dos ancestrais." |
| 6 | 21,3–26,6s | Músculo acende âmbar e pulsa de novo, HUD "MÚSICA", rótulo "MESMO BOTÃO" | "Por isso música boa também arrepia: o cérebro aperta o mesmo botão!" |
| 7 | 26,8–32,6s | Volta ao mesmo braço arrepiado, notas subindo, checklist "FRIO PUXA SOBE", HUD "ARREPIO TOTAL", rótulo "COMENTA ARREPIO" | "Checklist: frio, puxa, sobe. Comenta ARREPIO se já sentiu!" |

Câmera em movimento o tempo todo (zoom/pan por microcena), parallax do
motor, cenário varia (fora frio → corte de pele → volta com música),
anatomia conectada (pelo preso no bulbo/superfície, músculo ligado à
derme e ao folículo, sombra de contato sob o braço). Sem promessa
médica, sem gore, zero sangue.

## Voz, legenda, finalização
- Voz: gen_voz.py (frase a frase, highpass 70Hz, 48kHz) em voz/l1–l7.wav;
  timings.json + captions.json (20 blocos 3–5 palavras) + legenda.ass
  limpa (branco bold, contorno fino, palavra-chave amarela, sem caixa,
  sem barra no topo).
- finalizar.py bruto.mp4 saida.mp4 capa.png: voz + música original
  sintetizada com ducking (~20dB abaixo) + loudnorm -14 LUFS/TP-1 +
  capa com gancho. Áudio chiptune do bruto é descartado.
- QA bloqueante pós-render: nz_qa.py + folhas densas + crops ampliados
  por microcena (anatomia conectada, rótulos, legenda, cenário repetido).
  REPROVADO = corrigir tema.js e re-renderizar, nunca agendar.
