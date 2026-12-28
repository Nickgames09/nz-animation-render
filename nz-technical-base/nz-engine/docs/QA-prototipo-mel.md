# QA do protótipo mel — NZ Engine v1 (2026-12-19)

Arquivo: `~/workspace/your_files/nz-engine-prototipo-mel.mp4` — **não postado**
(protótipo técnico; o mel do Explainer continua proibido como referência/post).

## Resultado final medido
- 1080×1920, 60 fps nativos, 28,90 s, 1.734 frames, H.264 High + AAC 48 kHz
  estéreo, 33,0 MB (~9,15 Mbps), faststart.
- Loudness **−14,07 LUFS**, TP −1,45 dB, LRA 1,4; correlação estéreo 0,968,
  side/mid −17,9 dB (voz centrada + música/SFX espacializados).
- QA automático (`nzengine.cli qa`): **10/10 OK** — formato, duração,
  cena parada (0 janelas), fps duplicado (0,0%), frames pretos (0%),
  movimento por cena [5.01, 2.76, 2.78, 5.24, 3.80, 3.13, 6.72],
  legenda máx. 962 px, contato físico (9 grounded c/ sombra), estrutura
  (7 cenas; câmera/camadas: push_in/6, pan_right/10, push_in/7, arc/6,
  pan_left/9, tilt_up/5, pull_out/9), loudness.
- Render: 379 s com 3 workers neste ambiente compartilhado (CPU 1,5 núcleo,
  outros renders em paralelo). Testes: 7/7 (`tests/test_engine.py`).

## QA frame a frame (contact sheets 1 fps e 2 fps + frames-chave)
Defeitos encontrados e corrigidos antes do render final:
1. Folhas de primeiro plano viraram ovais pretos enormes → folhas pontudas
   pequenas só nas bordas, alfa moderado.
2. Título "3.000 ANOS?!" cortado na direita → auto-ajuste de largura.
3. Gota de mel era uma bola laranja sem ponta → forma teardrop paramétrica.
4. Asas triangulares ("avião de papel") → asas ovais com nervura.
5. Selo NZ escondido atrás de flores/legenda → reposicionado e menor.
6. Rótulo "PROVA?" mais largo que o rótulo → auto-ajuste de fonte.
7. Sobrancelha de "surpreso" lia como raiva → sinal do tilt corrigido.
8. Capa duplicava a legenda → capa renderiza sem legenda, faixa suave.
9. Estéreo estreito (correlação 0,986) → mid-side na música + ducking menor
   (0,968 / −17,9 dB), remux sem re-renderizar vídeo.
10. **Cache de glow sem limite** (raio contínuo) estourou RAM dos workers
    (1,2 GB/worker, swap, render travado) → raio/alfa quantizados, teto de
    entradas, teste de regressão. Workers saudáveis ~200 MB depois.

## Comparativo vs referências aprovadas
- **Planetas flat-space-explainer** ("Ficou perfeito"): infográfico limpo,
  muito espaço negativo, personagem pequeno, tipografia precisa. O protótipo
  mel é mais denso e cinematográfico (7 mundos distintos, personagem grande
  articulado, atmosfera/partículas, luz/sombra) e legenda maior; perde em
  limpeza infográfica — não é o mesmo gênero de cena.
- **Bug pixel v2** ("ficou muito boa"): fundo detalhado porém repetido, cortes
  de escala. O mel varia cenário/paleta/composição a cada cena e tem parallax
  de 5–10 profundidades por plano — acima da barra de variedade/profundidade.
- **Explainer mel** ("Muito simples", rejeitado): mesmo elemento central
  repetido. Este protótipo é o oposto: 7 cenas/mundos, elemento herói muda
  (pote→pirâmides→gota→escudo→colmeia/selo→prateleira→CTA).

## Ressalvas honestas
- Bordas vetoriais Pillow sem AA total (diagonais levemente serrilhadas).
- Lipsync amplitude+visema simples; narração TTS gratuita acelerada 1,2× —
  conferir naturalidade ouvindo; fluidez julgar no arquivo baixado/galeria,
  nunca na prévia do chat.
- Fato: roteiro trata "comestível após 3.000 anos" como lenda explicada pela
  química (ver `docs/LICENCAS.md`), não como fato provado.
