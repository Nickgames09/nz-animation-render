# NZ_STATE — estado compacto (2026-12-30)

- Branch candidata: integration/nz-studio-consolidado, base main b4d0a46. 18 PRs compatíveis (#4–8, #10–22) consolidados localmente; #1 experimental e #9 reprovado ficaram fora. Main e branches de origem preservadas.
- Entrada Geo: docs/NZ-GEO-OPERACAO.md; plano docs/NZ_STUDIO_INTEGRACAO.md; fontes Toon-POV, Roundfolk, Reel, Obby e Mel; documentação por motor mantida. O estado das provas e evidências históricas permanece nas branches/PRs de origem.
- Inventário: 115 IDs (83 estilos, 32 apoios), 114 manifestos, 7 motores históricos, 5 candidatos, 2 associações explícitas, zero aprovações artísticas registradas. Bloqueio comercial de effects; cartoon/ply2d pendentes. Não confundir catálogo com homologação.
- Integração preserva finalizador v3 com master/proxy, AAC e bloqueio de silêncio; motion com overlap/bounce/idle/follow; preflight e QA, seletor, fonte original e rotas manuais. O verificador de originalidade é único. PR #20 mantido sem alterações.
- Nick 2D: torre + escolha, 600 frames/20 s/13 planos, efeitos em revisão; quatro falas e episódio ≥60 s pendentes. Hoje o adaptador só admite provas. Roundfolk e Reel têm provas inéditas mudas e revisão artística pendente.
- Verificação nesta integração: 79 testes Python enumerados, 2 suítes Node de movimento (540 amostras + controles editoriais), sem falhas; preparo de três peças Toon-POV gera 7 arquivos de fonte cada, 870 frames previstos (nenhum render novo). Seis workflows novos validados como manuais; PR #20 e registro comercial mantidos byte a byte. Sem execução externa, instalação, publicação ou agendamento.
- Pendências: validar reprodução ponta a ponta com peça escrita pela Geo, liberar rota Actions somente após autorização de Nicolas, benchmark 1/3 runners e metas 60 s ≤15 min / 30 s ≤8 min, dublagem/QA artístico, inventário de assets/licenças e homologação individual. Sem merge na principal.
- Economia: AGENTS.md e compactador preservados; testes restritos aos artefatos de integração. Não instalar RTK/Distill nem repetir renders já realizados.

- fix/codex-cadencia-dot-20261231 sobre e43efab. QA visual: valida PTS finitos, desvio acumulado máximo 1,1 ms relativo à origem e ausência de vídeo/PTS. FFmpeg em modo estrito. 10 testes locais PASS. Café, entrega PS2, gráfico e Jardim A/B com PTS constantes. Arte pendente. Sem merge.

- fix/codex-acabamento-83-estilos | nz_acabamento.py e test_nz_estilos.py. 35 testes locais passaram. 83 IDs mapeados, quebra de linhas, grade ASS e deriva temporal. Revisar perfis sugeridos com a Geo. Sem homologação automática.
