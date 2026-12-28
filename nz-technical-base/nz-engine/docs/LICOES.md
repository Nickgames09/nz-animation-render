# Lições combinadas de design (mecânicas, sem copiar código)

A NZ Engine combina, de forma original, lições de mecânica observadas em
ferramentas/formatos de animação programática e vídeo curto
(HyperFrames, motlab, givemotion, shortcast, shotlist) e das lições duras da
própria rotina NZ. **Nada foi copiado**: são princípios de alto nível,
reimplementados do zero em Python/Pillow. Nenhum repositório de terceiros foi
executado localmente para construir esta engine.

## De HyperFrames (vídeo como documento declarativo)
- **Cena como dados**: o filme é uma spec legível (JSON), não código imperativo
  espalhado. Mudar tema = mudar dados + registrar pintores novos.
- **Seek determinístico**: qualquer instante `t` renderiza isolado e igual —
  QA, capa e contact sheet saem do mesmo `frame(t)`, sem renderizar o filme.
- **Composição por camadas com profundidade declarada**, não ordem de desenho
  improvisada.

## De motlab (biblioteca de movimento)
- **Presets de movimento nomeados** (câmera: push_in/pan/arc; poses;
  expressões; easings) reutilizáveis entre temas, com parâmetros
  (`amount`, `shake`, `at`) em vez de animação refeita à mão por vídeo.
- **Follow-through e vida constante** como padrão do rig (antenas, cachecol,
  respiração), não enfeite opcional.

## De givemotion (movimento generativo parametrizado)
- **Partículas/atmosfera por configuração** (tipo, contagem, cor, velocidade)
  com posição determinística por hash — variedade sem estado e sem custo de
  simulação.
- **Variação por seed**: nuvens, favos, flores e textura mudam por cena sem
  novo código.

## De shortcast (formato curto que retém)
- **Gancho nos 2 primeiros segundos** (título grande + pergunta), cortes
  sincronizados às frases, 1 ideia por cena, CTA com pergunta binária no fim.
- **Legenda palavra a palavra** limpa, palavra-chave amarela, blocos curtos —
  leitura sem som, sem caixa atrás do texto.
- **Capa como frame + título** gerada da mesma spec.

## De shotlist (planejamento de planos)
- **Shot list explícita na spec**: cada cena declara câmera, camadas,
  personagem, pose/expressão e legenda antes do render — o QA confere a
  lista (≥6 cenas, câmera em movimento, ≥3 camadas) em vez de confiar no olho.
- **Um movimento de câmera por plano**, legível; nada de câmera parada nem de
  dois movimentos competindo.

## Das lições duras da NZ (2026-12-14 a 2026-12-18)
- Cena única estática = reprovação (reclamação de 2026-12-17): QA mede
  movimento por cena e janela parada.
- Fundo/personagem repetidos fora da mini-série = reprovação (2026-12-16):
  cada curiosidade tem mundo próprio; aqui, tumba/Egito/gota/colmeia/prateleira.
- Contato físico sempre (axolote flutuando, 2026-12-16): `grounded` exige
  sombra de contato na validação da spec.
- Simples demais = reprovação (Explainer mel e piloto zumbi, 2026-12-18):
  foreground/midground/background, luz/sombra, atmosfera e personagem vivo em
  todo plano; comparar com planetas/bug v2 antes de entregar.
- Suavidade: câmera subpixel contínua, oscilações calmas, grão estático
  (nunca ciclar tiles), 60 fps nativos sem duplicar frames, julgar fluidez
  fora da prévia do chat.
- Áudio: voz banda larga sem walkie-talkie, ducking, imersão estéreo,
  −14 LUFS medido em 2 passadas.
- QA frame a frame antes de entregar: contact sheet densa + defeitos
  corrigidos e registrados (ver relatório do protótipo).
