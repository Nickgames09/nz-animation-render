# NZ_STATE — estado compacto (2026-12-30)

- Branch atual feat/nz-reel-paper sobre feat/nz-origens (#18). Sem alterações na principal.
- Referência operacional: brief Geo de 30/12. Motores originais, identidade NZ, todos os 115 itens a mapear, sem clone de estilos, sem gasto, QA bloqueante. Nick RPG em recorte 2D, >=60 s, não voxel. Geo produz; Codex infraestrutura.
- Economia: AGENTS.md e scripts/nz-compact.sh mantidos. Histórico: compacto 230015 -> 5077 bytes em teste sintético (não mede créditos/tokens); não repetir.
- Base operacional: nz-motion.mjs e testes, nz-skills.py e testes, nz_acabamento.py, loudness.py e docs/NZ-INTEGRACAO-GEO.md; ainda sem integração/QA de cada motor.
- Nesta branch: finalizador vertical com --destaques (JSON lista de palavras, uma por legenda na ordem do SRT), contorno fino, mínimo 56 px; saída High/TV/GOP <=2, CFR por PTS, SAR/rotação, AAC 48 kHz estéreo, origem.json e QA schema_version=3. Preserva stream copy quando o vídeo satisfaz gates; não certifica poses nativas nem cor artística. Sem mudança nos motores ou assets.
- Testes locais com arquivos da branch: movimento 540 amostras OK; skills 5/5; acabamento 16/16. FFmpeg 7.1.6, NumPy 2.3.5, Node 24.24.0. Provas sintéticas: 3 s/90 quadros a 30fps, 2 s/120 quadros a 60fps, ambos 1080x1920, High, TV, CFR, GOP 2s, LUFS -13,84/-13,85, técnica OK, arte PENDENTE. Reuso sem recodificar imagem OK. Inspecionado quadro sintético: TESTE amarelo, CURTO branco. Não são provas de estilos. Sem render externo ou publicação.
- QA v3 valida celular.mp4 720×1280 contra master (contagem, cadência, duração, cor, geometria, áudio e GOP). Cópia truncada e muda rejeitada. Commits 318de8c e 0e9192b.
- Reprocessamento local de originais históricos do Actions, sem novo render de motor. Run 51376811516 toon-pov 1890, 1083 quadros/30 fps, −13,96 LUFS. Run 51364732733 (falha geral, artefato 17680780420 íntegro) toonshorts borboleta UV, 465/30, −14,06. Run 52448923784 corpo-por-dentro, 1680/60, −13,87. Todos passaram em master e proxy, GOP máximo 2 s, AAC idêntico por par. Arte pendente, cor de origem incompleta em 1890 e UV. Não equivalem a homologação dos motores.
- --formato horizontal exige fonte 16:9, master 1920×1080, celular 1280×720. Vertical padrão preservado. Sintético 3 s 30 fps com SRT e destaque OK, regressão vertical OK. Ensaio sintético 480s OK, 14.400 quadros em master e proxy, −13,84 LUFS.
- Cartoon-3d-short, runs 51361503996 e 52278524561, artefatos 17685995682 e 18049117451. AAC com todas as amostras zero. Revisão visual local após conversão de faixa e matriz, 981 e 890 quadros, QA REVISAR por silêncio. loudness.py bloqueia antes do segundo passe. Geo precisa fornecer mixagens reais (--mix). Arte pendente.
- PRs irmãos sobre #8, ainda separados. #9 REPROVADO por Nicolas. Usar Roundfolk original via #14; run 52763506109 concluído, 180 quadros/6s sem som; arte pendente. #10 longo, 4 capítulos e 3 cortes de 35s, 4 testes OK. #11 slot, controle de tempo e nova revisão de artifact, testes locais OK, Actions não executado.
- Inventário scripts/nz-inventario.py, 115 IDs únicos (classificação sugerida 83 estilos e 32 apoios). Pendente presença no ambiente da Geo, QA individual inédito, mixagens cartoon, arte e som do modelo, teste real da grade, episódio longo com direitos e integração após revisão.
- Sem instalação, merge, publicação ou agendamento. Revisão Geo + ok Nicolas obrigatórios.

- Pesquisa Geo 30/12 integrada: 11 skills de projeto .agents/skills/nz-* (sem instalação pessoal), docs/NZ-EDITORIAL.md, docs/NZ-MISTERIO.json. Dez tratamentos mapeados a candidatos existentes, sem novos IDs. CLI pipeline/scripts/nz_editorial.py: preflight textual (histórico/tema/licenças declarados/grade), transcrição existente, métricas 48h/7d, mapa e detector FFmpeg freeze/black. Sem rede, render ou publicação. Módulo nz-motion ampliado com overlap, bounce amortecido, idle e follow.
- Validação local direcionada: 12 testes editoriais OK, teste novo de movimento OK, regressão do módulo (540 amostras) OK. FFmpeg sintético 1,2s preto estático: REVISAR, freeze_start e black_start, exit 2. Nenhuma prova visual de estilo ou voz; nenhum motor externo executado. Próxima etapa: A/B do motor original pela Geo, corrigir #14 e integrar #10/#11/#13 após revisão; preencher histórico real, fontes e métricas e validar arte/áudio. QA técnico nunca libera postagem.

- Seletor scripts/nz-engine-manager.py e docs/NZ-MOTORES.json: 115 IDs originais (83 estilos, 32 apoios), seis motores históricos separados; seis commits e licenças MIT de código conferidos, quatro candidatos a revisão, cartoon e sprite bloqueados por dependência/proveniência. Somente um vínculo direto skill→motor confirmado nesta fase. Nenhuma homologação nova, sem execução automática. Quatro testes OK. #14 segunda prova 52810139866 concluída, Full HD nativo 180 quadros/6s sem áudio; QA REVISAR, arte pendente. Sem merge ou publicação.
- 83/83 IDs de estilo com fonte documental (66 packs Reel conferidos contra TSV; 16 comandos Animation Skills, um alias; cartoon histórico). Cinco testes OK. Referências upstream fixadas por commit, código MIT; 82 sem motor homologado, nenhum com arte aprovada. Não implica licença de assets, instalação, teste individual ou autorização.
- feat/nz-origens • Actions 52815348446, docs/NZ-ORIGENS.tsv. 115 IDs encontrados em 114 manifestos, 66 packs com ID, família e blob registrados, sete origens fixadas. effects bloqueada para finalidade comercial. 12 testes do seletor e registro passaram. Próximo passo conferir direitos, ambiente Geo e provas individuais, sem homologação automática, merge ou publicação.
- Correio da Lua, um pack Reel em prova no kit original. Actions 52859054500, revisão de espaçamento em 14184fc, 252 quadros nativos 1080×1920 a 30 fps, 303 s de render. Quatro testes de contrato passaram. Controle de vídeo sem alerta de congelamento, som ausente, QA REVISAR. Pendente arte e aprovação. Guia em docs/NZ-REEL-PAPEL.md.
- Registro integrado às provas de #19, #21 e #22. No catálogo de 115 IDs (83 estilos e 32 apoios), dois estilos com vínculo explícito. Sete motores no registro, cinco candidatos para revisão, zero aprovações de arte registradas. O pack de papel aceita consulta vertical a 30 fps. Outros 65 packs Reel bloqueados. Oito testes do registro passaram. Sem execução pelo seletor.

- test/reel-paper-jardim-20261231: peça inédita jardim (270 quadros), 108 amostras locais finitas nas duas direções. Novo fluxo teste com originalidade contra correio, master/proxy BT.709 e recibo. Render e QA visual ainda pendentes. Sem merge/publicação.

- Jardim V1 Actions 52976211035: 210s de render, 9s/270 quadros, master/proxy BT.709, recibo e integridade conferidos. Visual revelou objeto pequeno e composição repetitiva; V2 adiciona câmera opt-in por plano com enquadramento limitado, 108 amostras e teste de cobertura. Novo render/arte pendentes.

- Jardim V2, run 52977108738 Success: 376s de render (V1 210s), master/proxy 270f/9s BT.709, íntegros/mudos; freeze e preto sem alerta. Macro mais legível, fundo repetitivo e legenda tangencia semente: revisão artística pendente. Sem merge/publicação.

- Jardim V3 em revisão do ritmo: 399f/13,3s, câmera casada, transições suaves, continuidade semente–raízes–flor, 15 poses/s e legenda em faixa segura. Quatro fundos em cache nativo do kit; teste local 108 amostras e contratos de transição/câmera PASS. Render/QA real pendentes. Sem merge/publicação.

- Jardim V3, run 52979123244 Success: 160s de render (-57,4% vs V2, uma execução cada), 399f/13,3s, BT.709, master/proxy íntegros e mudos; 27 quadros revisados, legenda segura e fecho pausado. Alerta baixa atividade 2,1–2,833s, hashes distintos; QA artístico pendente. Sem merge/publicação.

- A/B cadência V3 em `test/dot-reel-paper-cadence-20261231`: somente step Jardim 15→30 poses/s, preserva arte/roteiro e histórico. Teste local confirma 399 instantes distintos + regressão Correio 12; Actions/medição de luma e QA visual pendentes. Sem merge/publicação.

- A/B Reel 30 poses, run 52981264377 Success, 157s (V3 160s). PTS/399, hashes e decode íntegros. Near-still luma 43,97→9,30%, isolados 156→2; visual comparado preservado. Mesma peça, sem audio/merge/publicação. Pausa planejada baixa atividade preservada.

- Farol de encaixe, pack Reel de brinquedo blocado genérico, branch test/dot-reel-brick-farol-20261231: 6 planos/336f/11,2s, 30 poses nativas, 28 peças, encaixes e câmera contínua. Pin/MIT e extração de helpers verificados; 336 instantes/28 assentamentos local PASS. Render e QA visual pendentes. Papel 30 poses preservado; sem merge/publicação.

- Farol/brinquedo blocado run 52983433503 SUCCESS: 457s render, 336f/11,2s/30 CFR BT.709 mudo, PTS/decode master+proxy PASS. Proxy 336 hashes únicos e 0/335 near-still, sem congelamento/preto. Visual 23 quadros; barco pequeno no fecho, cenário simples; QA artístico pendente. Sem merge/publicação.

- Estação do Vale, branch test/dot-reel-blocos-estacao-20261231: nova peça 405f/13,5s/30 poses, 47 encaixes, miniatura com estação, trilhos/sinal e trem civil de duas carruagens. Teste local contato/folgas/AABB e câmera PASS, adapter original pinado preserva Farol/Papel. Única prévia 720 nativa, até 5MB, retenção 1 dia, Actions público padrão. Render/arte pendentes. Sem merge/publicação.

- Estação do Vale, run 52985996624 Success: 477s render, 405f/13,5s 720p nativo BT.709/30 CFR, prévia 3,12MB mudo, PTS sem gap, 405 hashes únicos, near-still 3/404 (0,74%), sem freeze/preto. 27+3 quadros verificados: encaixes, estação e chegada civil legíveis; placa parcialmente oculta e cenário simples. QA artístico pendente; sem merge/publicação.

- Lanterna do bosque pixel16bit, branch test/dot-reel-pixel16-lanterna-20261231: 6 planos/330f/11s, 144×256 grade e 16 cores, 30 instantes/reais, personagem/passo, 476 contatos de pé e 106 encaixes da lanterna na mão verificados localmente. Seis blobs allowlist/MIT verificados. Workflow rascunho fora de .github/workflows sem on; aguardando aval para render único. Farol/Estação/Papel preservados; sem publicação/merge.

- Lanterna pixel16bit run 52989128465 Success após aval: 28s render, 330f/11s/720p/30 CFR BT.709 mudo, grade 144×256 5x. MP4 2,61MB, PTS/hashes/decode íntegros, 35/329 near-still (10,64%, maior corrida 5), sem freeze/preto. 22+3 quadros revisados, personagem e lanterna legíveis; fundo homogêneo/brilho discreto, QA artístico pendente. Sem rerun/merge/publicação.

- Gelo/editorial, branch test/dot-reel-editorial-gelo-20261231: 270f/9s, 33 recortes, ciência mesma massa/estrutura cristalina aberta/maior volume/menor densidade/ice submerso; testes nominais PASS e bounds no init. Seis blobs exatos MIT, sem mídia. Workflow rascunho fora da pasta ativa; ativar único run conforme fila autorizada. Sem publicação/merge/áudio.

- Gelo/editorial run 52990539090 Success: 55s render, 270f/9s 720p/30fps BT.709 mudo, prévia 3,20MB, PTS/270 hashes e decode íntegros, 0/269 near-still, sem freeze/preto. 33 peças, ciência e 8 bases sem alerta; folha 18 quadros legíveis, sobreposição breve da entrada do tanque. QA artístico pendente. Sem rerun/merge/publicação.

- Próxima técnica probability-physics Quedas: 570f/9,5s/60fps fonte, QA local 20 bolas conservadas sem colisão; draft sem gatilho e execução aguardando autorização. Arte pendente. Ver docs/NZ-REEL-PROBABILITY-QUEDAS.md.

- Quedas probability physics: run 52992777147 Success, 570f/60fps, 9,5s, 45s render, 0,466MB, 20 bolas no final confirmadas via pixels; global near-still alto por fundo fixo, mas máscara das bolas movimenta 429/429 pares durante queda, 5 duplicados só últimos 0,17s. Revisão artística pendente; ver docs.

- Quedas V2 substitui V1 bloqueada: run 52993609497, strict gate zero freeze/black, 570/570 únicos, 60fps, near-still 269→31/569, 56s, proxy 1,38MB, mesma contagem 20. Arte pendente. Ver docs/NZ-REEL-PROBABILITY-QUEDAS-V2.md.

- City night glow Bondinho: run 52995439517 Success, 600/600 quadros únicos 10s 60fps nativo, 12/599 near-still, strict gate zero freeze/black, 104s, 2,89MB, técnica OK arte pendente. Ver docs/NZ-REEL-CITY-BONDINHO.md.

- Shape morph V1 bloqueada: run 52996478248 Failure strict freeze 2,217–3,083s, 576f únicos 9,6s 60fps, 84s render, near-still 188/575. Não entregar/retentar automaticamente. Ver docs/NZ-REEL-SHAPE-METAMORFOSE.md.

- Shape Morph V2: run 52997256947 Success, strict gate zero freeze/black, 576/576 únicos, 60fps nativo, near-still 188→43/575, 113s, 2,447MB, mesma peça. V1 bloqueada; V2 arte pendente. Ver docs/NZ-REEL-SHAPE-METAMORFOSE-V2.md.

- fix/codex-ponte-enquadramento | Ponte de formas. Corrige saída brusca, margem lateral, legenda de chegada e leitura no celular. Teste local de 576 poses em test_ponteformas.cjs. Workflow verifica PTS e quadros distintos no MP4, apenas no runner gratuito. Revisão artística pendente.
