# Checklist QA NZ pré-postagem

Marcar tudo no arquivo FINAL. Qualquer item ALTO/CRITICO = REPROVADO,
agendamento bloqueado até corrigir e reanalisar.

## Frame a frame / transições
- [ ] Folhas densas (4 fps) lidas inteiras, não só início/fim
- [ ] Folha de transições: sem frame fantasma, pop, flash ou corte seco errado
- [ ] Sem cena parada ≥1,4s; câmera/personagem/ambiente vivos em todo plano
- [ ] Sem frames pretos/brancos/duplicados (fps efetivo real, 60 nativos)
- [ ] Expressões/olhar sem saltos secos; piscadas e follow-through naturais

## Legenda (travamento/sincronia)
- [ ] Blocos de 2–5 palavras, ≤2,6s (ALTO se >3,2s preso)
- [ ] Troca no ritmo da voz: nenhum bloco atrasado, repetido ou adiantado
- [ ] Nenhum buraco sem legenda com voz ativa; CTA final legendado
- [ ] Limpa: branco bold, contorno fino, palavra-chave amarela, sem caixa/
      sombra pesada, terço inferior, mesma altura, sem cobrir personagem/ação
- [ ] Faixa de legenda (folha-legenda.png) conferida a cada 0,5s

## Roupa / corpo completo
- [ ] Roupa completa e opaca em todos os frames (nada faltando/transparente)
- [ ] Membros, pescoço, mãos presentes; mão segurando objeto de verdade
- [ ] Acessórios proporcionais e contínuos (lanterna, chave, mochila)

## Anatomia conectada (BLOQUEANTE — falha do polvo 2026-12-23 9h)
- [ ] **Teste do traço:** em pelo menos 1 frame ampliado (crop ≥540px de
      largura) por microcena, seguir CADA membro/tentáculo/asa/nadadeira/
      cauda/pescoço da ponta até o corpo: tem que encostar/sobrepor o corpo
      sem vão de fundo visível. Qualquer membro descolado, espalhado longe
      do corpo ou "flutuando ao lado" = **CRITICO, REPROVADO**, mesmo que o
      QA automático passe e mesmo em estilo estilizado
- [ ] Corpo não achatado/deformado a ponto de perder a silhueta da espécie;
      número de membros plausível e consistente entre cenas
- [ ] **Espécie confere com a narração/legenda** (golfinho não pode ser
      atum/tubarão; olho não pode virar bola solta no focinho) = ALTO
- [ ] Olhos/boca dentro da cabeça, sem duplicar (olho fechado + olho aberto
      solto no mesmo rosto = ALTO)
- [ ] Prop segurado encosta na mão/boca; prop flutuando sem seta/HUD que
      justifique = MEDIO/ALTO
- [ ] O revisor registra no relatório, por microcena: "anatomia conferida
      no crop t=Xs" — sem esse registro o veredito é PENDENTE, nunca APROVADO

## Contato físico
- [ ] Pés/corpo assentados na superfície, sombra de contato coerente
- [ ] Nada flutuando sobre água/chão; pegadas no chão, alternadas, em perspectiva
- [ ] Objetos não atravessam corpo/cenário; peso legível

## Sem barra de vídeo / ação legível (BLOQUEANTE)
- [ ] Nenhuma barra de progresso/reprodução no topo (nem discreta) —
      Nicolas mandou tirar em 2026-12-23; presença = REPROVADO
- [ ] Sujeito grande e ação clara em cada microcena; detalhe decorativo
      não compensa personagem/ação simples, pequeno ou faltando elemento
      do tema ("simples mas muito detalhado" = REPROVADO)

## Cenário / progresso visível
- [ ] Cenário/composição variam por microcena (curiosidade nunca repete fundo)
- [ ] Personagem muda de lugar/objetivo; não fica sempre no mesmo ponto
- [ ] Progresso contável muda de verdade (casas acesas x/3, inventário,
      carga, objetivo) e estado final ≠ inicial; próximo objetivo claro
- [ ] Cenário íntegro: casas/lua inteiras, nada cortado vazando na borda

## Áudio / música / loudness
- [ ] Loudness ~−14 LUFS, true peak ≤ −0,8 dB, sem clipping
- [ ] Música bem abaixo da voz (~19–21 dB; ducking audível nas pausas)
- [ ] Voz natural banda larga (sem walkie-talkie), estéreo imersivo real
- [ ] SFX do tema sem estourar nem cobrir a fala
- [ ] SFX pontual tem cue sheet (`../sfx/README.md`) e o QA rodou com
      `--cues`: schema ok, licença só original/CC0 via manifest (sha256
      confere), pico declarado = medido na fonte (erro ≤30 ms)
- [ ] No áudio FINAL: onset/energia do SFX na ação (start = ação − pico),
      audível sem mascarar a voz; MEDIO de mascaramento conferido ouvindo

## Bugs visuais / capa / formato
- [ ] Sem artefatos (ovais pretos, pontinhos, serrilhado grosseiro, glow estourado)
- [ ] Título/texto/selo inteiros, sem corte, sem esconder atrás da legenda
- [ ] Capa chamativa, sem duplicar legenda, personagem visível
- [ ] 1080×1920 (episódio zumbi 1920×1080, **≥5:00/300 s**, alvo
      5:20–6:00; corte zumbi vertical centralizado), arquivo final certo
- [ ] Qualidade ≥ referências aprovadas (não simples/chapado/cena única)

## QA Shorts (YouTube) — publicação
Rodar com `--shorts shorts.json` (modelo: `examples/shorts-exemplo.json`);
item ALTO aqui também bloqueia o agendamento.
- [ ] **Primeiro frame = capa do feed**: legível em miniatura
      (`folha-primeiro-frame-capa-feed.png`), gancho visual + texto grande,
      brilho cheio, sem depender de thumbnail
- [ ] **Título-gancho** curto (≤70 caracteres), pergunta/número/conflito no
      começo, sem caixa-alta de spam
- [ ] **Capa** chamativa gerada quando a plataforma permitir (arquivo existe)
- [ ] **Comentário de UMA palavra** pronto p/ fixar (votação/resposta,
      fricção mínima: "ENTRA ou TRANCA? Responde com UMA palavra")
- [ ] **Vídeo relacionado** apontando episódio anterior/seguinte quando
      houver (ou justificativa registrada)
- [ ] **Regras IA/divulgação**: declarado se há conteúdo IA e divulgação
      marcada quando a plataforma exigir; originalidade, sem spam/repetição;
      só mecânicas gratuitas, nada comprado
- [ ] **Programado** no horário da rotina (ISO com fuso), canal NZ conferido
- [ ] **Análise 48h registrada**: quando (+48h) e onde ficam views/retenção/
      comentários p/ ajustar gancho/título/tema

## Veredito
- [ ] Relatório com TODOS os erros: timestamp, severidade, correção
- [ ] APROVADO só com automático limpo (sem CRITICO/ALTO) + revisão visual
      completa das folhas desta versão (hash confere)
- [ ] REPROVADO/PENDENTE = não agendar; corrigir e rodar o QA de novo

## P0 gancho/som (2026-12-22)
- [ ] Frame 1 é payoff parcial (ação/transformação/perigo/número já acontecendo), legível em miniatura, texto-gancho 2–5 palavras
- [ ] Primeira palavra da voz audível em ≤0,2s; frase-gancho curta e concreta
- [ ] Entrega parcial a cada 4–7s; payoff principal entre 70–90%; fecho em loop/ponte; nenhuma tela morta >2s; CTA só após payoff
- [ ] Zona segura: rostos/texto essencial x≈65–890, y≈290–1250 (1080×1920); legenda fora da interface e sem cobrir ação
- [ ] Legenda em blocos de 3–5 palavras, sincronizada, limpa, palavra-chave amarela
- [ ] Master −14 LUFS ±0,5 e true peak ≤−1 dBTP; stem de voz medido ≈−16 a −15 LUFS; música 12–18 dB abaixo + ducking; mono/celular conferidos

## Instagram — compressão e ordem de agendamento (2026-12-23, "vídeos do insta saem bugados")
Investigação ig-bugs-2026-12-23.md: IG recomprime 1080×1920→720×1280 (~1–1,7 Mbps, áudio 60–70 kbps); bugs de anatomia/legenda já vêm do arquivo e o IG fica com a versão ruim quando a correção é pós-agendamento (conector não cancela agendado).
- [ ] Proxy 720×1280 ~1,2 Mbps conferido: legenda, HUD e título legíveis; nada essencial nos cantos superiores/coluna direita (UI Reels) nem fora de x 65–890, y 290–1250
- [ ] Instagram agendado por ÚLTIMO, só com arquivo final QA-aprovado
- [ ] Thumbnail/capa dentro da zona segura do feed
